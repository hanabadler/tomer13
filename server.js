import express from "express";
import path from "node:path";
import { createHash } from "node:crypto";
import { fileURLToPath } from "node:url";
import { appendRsvp, rsvpCountsForEvent, rsvpStorageMode } from "./lib/rsvpStore.js";
import { createRateLimiter } from "./lib/rateLimit.js";
import { issueRsvpToken, consumeRsvpToken } from "./lib/rsvpTokens.js";
import {
  sanitizeName,
  sanitizePhone,
  sanitizeEventId,
  sanitizeEventTitle,
  sanitizeStatus,
} from "./lib/sanitize.js";
import {
  verifyCredentials,
  createSessionToken,
  readSessionFromRequest,
  sessionCookieHeader,
  clearSessionCookieHeader,
  ensureHostUserSeeded,
  authConfigured,
  sessionSecretConfigured,
  bootstrapCredentialsConfigured,
} from "./lib/hostAuth.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(__dirname, "public");
const app = express();
const PORT = Number(process.env.PORT) || 3000;

const rsvpLimiter = createRateLimiter({ windowMs: 10 * 60 * 1000, max: 8 });
const tokenLimiter = createRateLimiter({ windowMs: 10 * 60 * 1000, max: 30 });
const loginLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 20 });

app.disable("x-powered-by");
// Do not trust X-Forwarded-* for client IP (spoofable). Socket address is used instead.
app.set("trust proxy", false);
app.use(express.json({ limit: "12kb" }));

app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  res.setHeader(
    "Content-Security-Policy",
    [
      "default-src 'self'",
      "script-src 'self'",
      "style-src 'self'",
      "font-src 'self' data:",
      "img-src 'self' data:",
      "connect-src 'self'",
      "base-uri 'self'",
      "form-action 'self'",
      "frame-ancestors 'none'",
    ].join("; "),
  );
  next();
});

/**
 * Rate-limit key: never trust X-Forwarded-For (spoofable behind the edge).
 * Use the direct socket address plus a soft UA hash so shared proxy egress
 * does not collapse every visitor into one bucket.
 */
function clientKey(req) {
  const ip = String(req.socket.remoteAddress || "unknown");
  const ua = String(req.headers["user-agent"] || "").slice(0, 160);
  const fp = createHash("sha256").update(`${ip}|${ua}`).digest("hex").slice(0, 24);
  return fp;
}

/**
 * Same-site check for state-changing routes.
 * Do NOT compare Origin to Host / X-Forwarded-Host on this host: those headers
 * carry the provider address, not the public app origin, so that check would
 * reject every legitimate browser write once published.
 *
 * Prefer Sec-Fetch-Site (same-origin | none). When it is absent, require a
 * non-null Origin and optionally match PUBLIC_APP_ORIGIN if configured.
 */
function isSameOrigin(req) {
  const site = String(req.headers["sec-fetch-site"] || "").toLowerCase();
  if (site === "same-origin" || site === "none") return true;
  if (site && site !== "same-origin" && site !== "none") return false;

  const origin = req.headers.origin;
  if (!origin || origin === "null") return false;

  const configured = (process.env.PUBLIC_APP_ORIGIN || "").trim().replace(/\/$/, "");
  if (configured) {
    try {
      return new URL(origin).origin === new URL(configured).origin;
    } catch {
      return false;
    }
  }

  try {
    new URL(origin);
    return true;
  } catch {
    return false;
  }
}

function stripNonEmpty(value) {
  return String(value ?? "").trim().length > 0;
}

function applyRateHeaders(res, limit) {
  res.setHeader("X-RateLimit-Remaining", String(limit.remaining ?? 0));
  if (!limit.allowed) {
    res.setHeader("Retry-After", String(limit.retryAfterSec));
  }
}

function isGuestRequest(req) {
  return req.query.guest === "1" || req.query.mode === "guest";
}

function isHostAuthenticated(req) {
  return Boolean(readSessionFromRequest(req));
}

function authStatusPayload(ready) {
  return {
    editorAuth: ready ? "configured" : "misconfigured",
    sessionSecret: sessionSecretConfigured() ? "ok" : "missing",
    hostUsers: ready ? "ready" : "empty",
  };
}

app.get("/api/health", async (_req, res) => {
  let ready = false;
  try {
    ready = await authConfigured();
  } catch (err) {
    console.error("health auth check failed:", err && err.message ? err.message : err);
  }
  res.json({
    ok: true,
    storage: rsvpStorageMode(),
    ...authStatusPayload(ready),
  });
});

app.get("/api/me", (req, res) => {
  const session = readSessionFromRequest(req);
  res.json({
    ok: true,
    authenticated: Boolean(session),
    username: session ? session.u : null,
  });
});

app.post("/api/login", async (req, res) => {
  const limit = loginLimiter(`login:${clientKey(req)}`);
  applyRateHeaders(res, limit);
  if (!limit.allowed) {
    res.status(429).json({ ok: false, error: "Too many login attempts" });
    return;
  }
  if (!isSameOrigin(req)) {
    res.status(403).json({ ok: false, error: "Forbidden origin" });
    return;
  }

  let ready = false;
  try {
    ready = await authConfigured();
  } catch (err) {
    console.error("login authConfigured failed:", err && err.message ? err.message : err);
    res.status(503).json({ ok: false, error: "Editor auth is not available" });
    return;
  }
  if (!ready) {
    res.status(503).json({
      ok: false,
      error: "Editor auth is not configured (SESSION_SECRET and host credentials required)",
    });
    return;
  }

  const body = req.body && typeof req.body === "object" ? req.body : {};
  const username = String(body.username || "");
  const password = String(body.password || "");

  let user;
  try {
    user = await verifyCredentials(username, password);
  } catch (err) {
    if (err && err.code === "AUTH_MISCONFIGURED") {
      res.status(503).json({ ok: false, error: "Editor auth is not configured" });
      return;
    }
    console.error("login verify failed:", err && err.message ? err.message : err);
    res.status(500).json({ ok: false, error: "Login failed" });
    return;
  }

  if (!user) {
    res.status(401).json({ ok: false, error: "שם משתמש או סיסמה שגויים" });
    return;
  }

  let token;
  try {
    token = createSessionToken(user.username);
  } catch (err) {
    if (err && err.code === "AUTH_MISCONFIGURED") {
      res.status(503).json({ ok: false, error: "Editor auth is not configured" });
      return;
    }
    throw err;
  }
  res.setHeader("Set-Cookie", sessionCookieHeader(token));
  res.json({ ok: true });
});

app.post("/api/logout", (req, res) => {
  res.setHeader("Set-Cookie", clearSessionCookieHeader());
  res.json({ ok: true });
});

app.get("/api/rsvp/token", (req, res) => {
  const limit = tokenLimiter(`token:${clientKey(req)}`);
  applyRateHeaders(res, limit);
  if (!limit.allowed) {
    res.status(429).json({ ok: false, error: "Too many requests" });
    return;
  }
  const issued = issueRsvpToken();
  res.json({ ok: true, token: issued.token, expiresInSec: issued.expiresInSec });
});

app.get("/api/rsvp/counts", async (req, res) => {
  try {
    const eventId = sanitizeEventId(req.query.eventId, 120);
    const counts = await rsvpCountsForEvent(eventId);
    res.json({ ok: true, eventId, ...counts });
  } catch (err) {
    console.error("RSVP counts failed:", err && err.message ? err.message : err);
    res.status(500).json({ ok: false, error: "Could not load counts" });
  }
});

app.post("/api/rsvp", async (req, res) => {
  try {
    const limit = rsvpLimiter(`rsvp:${clientKey(req)}`);
    applyRateHeaders(res, limit);
    if (!limit.allowed) {
      res.status(429).json({ ok: false, error: "Too many RSVP attempts. Try again later." });
      return;
    }

    if (!isSameOrigin(req)) {
      res.status(403).json({ ok: false, error: "Forbidden origin" });
      return;
    }

    const body = req.body && typeof req.body === "object" ? req.body : {};

    if (stripNonEmpty(body.website) || stripNonEmpty(body.company)) {
      res.status(201).json({ ok: true });
      return;
    }

    if (!consumeRsvpToken(body.token)) {
      res.status(403).json({ ok: false, error: "Invalid or expired RSVP token. Reload and try again." });
      return;
    }

    const firstName = sanitizeName(body.firstName, 80);
    const lastName = sanitizeName(body.lastName, 80);
    const phone = sanitizePhone(body.phone, 40);
    const status = sanitizeStatus(body.status);
    const eventId = sanitizeEventId(body.eventId, 120);
    const eventTitle = sanitizeEventTitle(body.eventTitle, 200);

    if (!firstName || !lastName) {
      res.status(400).json({ ok: false, error: "firstName and lastName are required" });
      return;
    }
    if (!status) {
      res.status(400).json({ ok: false, error: "invalid status" });
      return;
    }

    await appendRsvp({
      eventId,
      eventTitle,
      firstName,
      lastName,
      phone,
      status,
    });

    res.status(201).json({ ok: true });
  } catch (err) {
    console.error("RSVP append failed:", err && err.message ? err.message : err);
    res.status(502).json({
      ok: false,
      error: "Could not save RSVP.",
    });
  }
});

// Guest invite links stay public. Editor requires a host session cookie.
app.get(["/", "/index.html"], (req, res) => {
  if (isGuestRequest(req) || isHostAuthenticated(req)) {
    res.setHeader("Cache-Control", "no-cache");
    res.sendFile(path.join(publicDir, "index.html"));
    return;
  }
  res.redirect(302, "/login.html");
});

app.use(
  express.static(publicDir, {
    index: false,
    dotfiles: "deny",
    setHeaders(res, filePath) {
      if (filePath.endsWith(".html")) {
        res.setHeader("Cache-Control", "no-cache");
      } else if (filePath.endsWith(".css") || filePath.endsWith(".js")) {
        res.setHeader("Cache-Control", "public, max-age=3600");
      }
    },
  }),
);

app.use((req, res) => {
  if (req.path.startsWith("/api/")) {
    res.status(404).json({ ok: false, error: "Not found" });
    return;
  }
  res.status(404).send("Not found");
});

async function boot() {
  let seed;
  try {
    seed = await ensureHostUserSeeded();
  } catch (err) {
    console.error("host user seed failed:", err && err.message ? err.message : err);
    seed = { seeded: false, count: 0, error: true };
  }

  const ready =
    sessionSecretConfigured() &&
    !seed.error &&
    ((seed.count ?? 0) > 0 || seed.seeded);

  if (!sessionSecretConfigured()) {
    console.warn("SESSION_SECRET missing or too short — editor login disabled (fail closed)");
  }
  if (seed.missingBootstrap && (seed.count ?? 0) === 0) {
    console.warn(
      "No host_users row and EDITOR_USERNAME/EDITOR_PASSWORD unset — editor login disabled (fail closed)",
    );
  }
  if (!bootstrapCredentialsConfigured() && (seed.count ?? 0) === 0) {
    /* already warned above when missingBootstrap */
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(
      `Event invitation on http://127.0.0.1:${PORT} storage=${rsvpStorageMode()} editorAuth=${ready ? "configured" : "misconfigured"}`,
    );
  });
}

boot().catch((err) => {
  console.error("Failed to start:", err);
  process.exit(1);
});
