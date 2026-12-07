/**
 * Simple in-memory sliding-window rate limiter (per key).
 * Enough for a single-instance public RSVP endpoint.
 */

export function createRateLimiter({ windowMs, max }) {
  const hits = new Map();

  function prune(now) {
    for (const [key, times] of hits) {
      const next = times.filter((t) => now - t < windowMs);
      if (next.length === 0) hits.delete(key);
      else hits.set(key, next);
    }
  }

  return function check(key) {
    const now = Date.now();
    if (hits.size > 5000) prune(now);
    const times = (hits.get(key) || []).filter((t) => now - t < windowMs);
    if (times.length >= max) {
      hits.set(key, times);
      const retryAfterMs = windowMs - (now - times[0]);
      return { allowed: false, retryAfterSec: Math.max(1, Math.ceil(retryAfterMs / 1000)) };
    }
    times.push(now);
    hits.set(key, times);
    return { allowed: true, retryAfterSec: 0 };
  };
}
