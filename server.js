import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { appendRsvp, sheetsConfigured, sheetsMode, allowMockRsvp } from "./lib/sheets.js";
import { createRateLimiter } from "./lib/rateLimit.js";
import { issueRsvpToken, consumeRsvpToken } from "./lib/rsvpTokens.js";
import {
  sanitizeName,
  sanitizePhone,
  sanitizeEventId,
  sanitizeEventTitle,
  sanitizeStatus,
} from "./lib/sanitize.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.join(__dirname, "public");
const app = express();
const PORT = Number(process.env.PORT) || 3000;

/** Public RSVP: max 8 submits / 10 minutes per client key */
const rsvpLimiter = createRateLimiter({ windowMs: 10 * 60 * 1000, max: 8 });
/** Token minting: max 30 / 10 minutes per client key */
const tokenLimiter = createRateLimiter({ windowMs: 10 * 60 * 1000, max: 30 });

app.disable("x-powered-by");
// Do not enable trust proxy / left-most XFF — visitors can spoof that header.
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
 * Rate-limit identity from the TCP peer only.
 * Do not read X-Forwarded-For / X-Real-IP — browsers can set those and bypass buckets.
 */
function clientKey(req) {
  return String(req.socket.remoteAddress || "unknown").slice(0, 64);
}

/** Compare Origin/Referer to the connection Host header only (not X-Forwarded-Host). */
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

app.get("/api/health", (_req, res) => {
  res.json({
    ok: true,
    storage: sheetsConfigured() ? "sheets" : allowMockRsvp() ? "mock" : "unconfigured",
  });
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

    if (!sheetsConfigured() && !allowMockRsvp()) {
      res.status(503).json({
        ok: false,
        error: "RSVP storage is not connected. Set GOOGLE_SHEETS_WEBAPP_URL.",
      });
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
      submittedAt: new Date().toISOString(),
    });

    res.status(201).json({ ok: true });
  } catch (err) {
    if (err && err.code === "STORAGE_UNCONFIGURED") {
      res.status(503).json({
        ok: false,
        error: "RSVP storage is not connected. Set GOOGLE_SHEETS_WEBAPP_URL.",
      });
      return;
    }
    console.error("RSVP append failed:", err && err.message ? err.message : err);
    res.status(502).json({
      ok: false,
      error: "Could not save RSVP to Google Sheets.",
    });
  }
});

app.use(
  express.static(publicDir, {
    index: "index.html",
    dotfiles: "deny",
    extensions: ["html"],
    setHeaders(res, filePath) {
      if (filePath.endsWith(".html")) {
        res.setHeader("Cache-Control", "no-cache");
      } else if (filePath.endsWith(".css") || filePath.endsWith(".js")) {
        res.setHeader("Cache-Control", "public, max-age=3600");
      }
    },
  }),
);

app.get("/", (_req, res) => {
  res.sendFile(path.join(publicDir, "index.html"));
});

app.use((req, res) => {
  if (req.path.startsWith("/api/")) {
    res.status(404).json({ ok: false, error: "Not found" });
    return;
  }
  res.status(404).send("Not found");
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Event invitation on http://127.0.0.1:${PORT} storage=${sheetsMode()}`);
});
