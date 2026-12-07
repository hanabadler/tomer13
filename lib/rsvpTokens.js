import { randomBytes, timingSafeEqual } from "node:crypto";

/** Short-lived opaque tokens required on POST /api/rsvp (anti-CSRF / bot friction). */

const tokens = new Map();
const TTL_MS = 30 * 60 * 1000;
const MAX_TOKENS = 5000;

function prune(now) {
  for (const [token, exp] of tokens) {
    if (exp <= now) tokens.delete(token);
  }
}

export function issueRsvpToken() {
  const now = Date.now();
  if (tokens.size > MAX_TOKENS) prune(now);
  const token = randomBytes(24).toString("base64url");
  tokens.set(token, now + TTL_MS);
  return { token, expiresInSec: Math.floor(TTL_MS / 1000) };
}

export function consumeRsvpToken(token) {
  if (!token || typeof token !== "string") return false;
  const now = Date.now();
  prune(now);
  const exp = tokens.get(token);
  if (!exp || exp <= now) {
    tokens.delete(token);
    return false;
  }
  tokens.delete(token);
  return true;
}

export function safeEqualString(a, b) {
  const aa = Buffer.from(String(a || ""));
  const bb = Buffer.from(String(b || ""));
  if (aa.length !== bb.length) return false;
  try {
    return timingSafeEqual(aa, bb);
  } catch {
    return false;
  }
}
