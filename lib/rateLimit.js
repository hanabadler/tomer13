/**
 * In-memory sliding-window rate limiter (per key).
 * Used on public RSVP token + submit endpoints.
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
    if (hits.size > 8000) prune(now);
    const times = (hits.get(key) || []).filter((t) => now - t < windowMs);
    if (times.length >= max) {
      hits.set(key, times);
      const retryAfterMs = windowMs - (now - times[0]);
      return {
        allowed: false,
        remaining: 0,
        retryAfterSec: Math.max(1, Math.ceil(retryAfterMs / 1000)),
      };
    }
    times.push(now);
    hits.set(key, times);
    return {
      allowed: true,
      remaining: Math.max(0, max - times.length),
      retryAfterSec: 0,
    };
  };
}
