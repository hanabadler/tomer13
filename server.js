import express from "express";
import path from "node:path";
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
  editorPasswordConfigured,
  editorUsername,
} from "./lib/hostAuth.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(__dirname, "public");
const app = express();
const PORT = Number(process.env.PORT) || 3000;

const rsvpLimiter = createRateLimiter({ windowMs: 10 * 60 * 1000, max: 8 });
const tokenLimiter = createRateLimiter({ windowMs: 10 * 60 * 1000, max: 30 });
const loginLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 20 });

app.disable("x-powered-by");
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

function clientKey(req) {
  return String(req.socket.remoteAddress || "unknown").slice(0, 64);
}

function isSameOrigin(req) {
  const host = req.headers.host || "";
  if (!host) return false;

  const allowed = new Set([`https://${host}`, `http://${host}`]);
  const origin = req.headers.origin || "";
  const referer = req.headers.referer || "";

  if (origin) {
    try {
      return allowed.has(new URL(origin).origin);
    } catch {
      return false;
    }
  }
  if (referer) {
    try {
      return allowed.has(new URL(referer).origin);
    } catch {
      return false;
    }
  }
  return false;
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

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    storage: rsvpStorageMode(),
    editorAuth: editorPasswordConfigured() ? "configured" : "local-default",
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

app.post("/api/login", (req, res) => {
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

  const body = req.body && typeof req.body === "object" ? req.body : {};
  const username = String(body.username || "");
  const password = String(body.password || "");

  if (!verifyCredentials(username, password)) {
    res.status(401).json({ ok: false, error: "שם משתמש או סיסמה שגויים" });
    return;
  }

  const token = createSessionToken(editorUsername());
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

app.listen(PORT, "0.0.0.0", () => {
  console.log(
    `Event invitation on http://127.0.0.1:${PORT} storage=${rsvpStorageMode()} editorAuth=${editorPasswordConfigured() ? "configured" : "local-default"}`,
  );
});
