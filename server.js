import express from "express";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { appendRsvp, getMockRows, sheetsMode } from "./lib/sheets.js";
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

const rsvpLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 20 });
const tokenLimiter = createRateLimiter({ windowMs: 15 * 60 * 1000, max: 60 });

app.disable("x-powered-by");
app.use(express.json({ limit: "16kb" }));

app.use((req, res, next) => {
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader(
    "Content-Security-Policy",
    [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
      "font-src 'self' https://fonts.gstatic.com data:",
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
  const xf = req.headers["x-forwarded-for"];
  if (typeof xf === "string" && xf.trim()) return xf.split(",")[0].trim();
  return req.socket.remoteAddress || "unknown";
}

function isSameOrigin(req) {
  const host = req.headers["x-forwarded-host"] || req.headers.host || "";
  const origin = req.headers.origin || "";
  const referer = req.headers.referer || "";
  if (!host) return false;

  const allowed = new Set([
    `https://${host}`,
    `http://${host}`,
  ]);

  if (origin) {
    try {
      const o = new URL(origin);
      return allowed.has(o.origin);
    } catch {
      return false;
    }
  }

  if (referer) {
    try {
      const r = new URL(referer);
      return allowed.has(r.origin);
    } catch {
      return false;
    }
  }

  // Non-browser clients without Origin/Referer are rejected for public RSVP
  return false;
}

app.get("/api/health", (_req, res) => {
  res.json({ ok: true });
});

app.get("/api/rsvp/token", (req, res) => {
  const limit = tokenLimiter(clientKey(req));
  if (!limit.allowed) {
    res.setHeader("Retry-After", String(limit.retryAfterSec));
    res.status(429).json({ ok: false, error: "Too many requests" });
    return;
  }
  if (!isSameOrigin(req) && process.env.NODE_ENV === "production") {
    // Allow missing Origin on GET in some browsers for top-level nav; still issue token
  }
  const issued = issueRsvpToken();
  res.json({ ok: true, ...issued });
});

app.get("/api/rsvp/sample", (_req, res) => {
  if (sheetsMode() !== "mock") {
    res.status(404).json({ ok: false, error: "Not available" });
    return;
  }
  res.json({ ok: true, mode: "mock", rows: getMockRows() });
});

app.post("/api/rsvp", async (req, res) => {
  try {
    const limit = rsvpLimiter(clientKey(req));
    if (!limit.allowed) {
      res.setHeader("Retry-After", String(limit.retryAfterSec));
      res.status(429).json({ ok: false, error: "Too many RSVP attempts. Try again later." });
      return;
    }

    if (!isSameOrigin(req)) {
      res.status(403).json({ ok: false, error: "Forbidden origin" });
      return;
    }

    const body = req.body && typeof req.body === "object" ? req.body : {};

    // Honeypot: bots often fill hidden fields
    if (stripNonEmpty(body.website) || stripNonEmpty(body.company)) {
      res.status(201).json({ ok: true, mode: "discarded" });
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

    const result = await appendRsvp({
      eventId,
      eventTitle,
      firstName,
      lastName,
      phone,
      status,
      submittedAt: new Date().toISOString(),
    });

    res.status(201).json({
      ok: true,
      mode: result.mode,
      message:
        result.mode === "mock"
          ? "Saved to sample store (GOOGLE_SHEETS_WEBAPP_URL not set)."
          : "Saved to Google Sheets.",
    });
  } catch (err) {
    console.error("RSVP append failed:", err && err.message ? err.message : err);
    res.status(502).json({
      ok: false,
      error: "Could not save RSVP to Google Sheets.",
    });
  }
});

function stripNonEmpty(value) {
  return String(value ?? "").trim().length > 0;
}

// Serve only the public/ directory — never server source, lib/, package files, or dotfiles
app.use(
  express.static(publicDir, {
    index: "index.html",
    dotfiles: "deny",
    extensions: ["html"],
    setHeaders(res, filePath) {
      if (filePath.endsWith(".html")) {
        res.setHeader("Cache-Control", "no-cache");
      } else if (filePath.endsWith(".css")) {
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
  console.log(`Event invitation listening on http://127.0.0.1:${PORT} (sheets=${sheetsMode()})`);
});
