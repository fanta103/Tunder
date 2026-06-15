/**
 * Simple in-memory rate limiter for API routes.
 * Tracks requests by IP + path combination.
 * Resets automatically after the window expires.
 */

// NOTE: This rate limiter uses in-memory storage. In serverless environments (Vercel),
// each function invocation may have its own memory, making limits per-instance.
// For production, consider upgrading to Upstash Redis or Vercel KV.

interface RateLimitEntry {
  count: number;
  resetAt: number;
}

const store = new Map<string, RateLimitEntry>();

// Clean up expired entries every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of store) {
    if (now > entry.resetAt) {
      store.delete(key);
    }
  }
}, 5 * 60 * 1000);

/**
 * Check if a request should be rate-limited.
 * @param ip - The client IP address
 * @param path - The API path (e.g., '/api/chat')
 * @param limit - Max requests per window
 * @param windowMs - Time window in milliseconds
 * @returns { limited: boolean, remaining: number, resetAt: number }
 */
export function checkRateLimit(
  ip: string,
  path: string,
  limit: number = 10,
  windowMs: number = 60_000
): { limited: boolean; remaining: number; resetAt: number } {
  const key = `${ip}:${path}`;
  const now = Date.now();

  const entry = store.get(key);

  if (!entry || now > entry.resetAt) {
    // New window
    const resetAt = now + windowMs;
    store.set(key, { count: 1, resetAt });
    return { limited: false, remaining: limit - 1, resetAt };
  }

  entry.count++;

  if (entry.count > limit) {
    return { limited: true, remaining: 0, resetAt: entry.resetAt };
  }

  return { limited: false, remaining: limit - entry.count, resetAt: entry.resetAt };
}

/**
 * Pre-configured rate limits per endpoint
 */
export const RATE_LIMITS: Record<string, { limit: number; windowMs: number }> = {
  '/api/chat': { limit: 10, windowMs: 60_000 },             // 10 messages/min
  '/api/orders': { limit: 5, windowMs: 60_000 },            // 5 orders/min
  '/api/send-order-email': { limit: 3, windowMs: 60_000 },  // 3 emails/min
  '/api/reviews': { limit: 5, windowMs: 60_000 },           // 5 reviews/min
  '/api/abandoned-carts': { limit: 10, windowMs: 60_000 },  // 10 carts/min
  '/api/auth/verify': { limit: 5, windowMs: 60_000 },       // 5 attempts/min
  '/api/settings': { limit: 30, windowMs: 60_000 },         // 30 reads/min (public settings)
  '/api/products': { limit: 60, windowMs: 60_000 },         // 60 reads/min (catalog)
  '/api/categories': { limit: 60, windowMs: 60_000 },       // 60 reads/min
  '/api/delivery-zones': { limit: 30, windowMs: 60_000 },   // 30 reads/min
  '/api/reels': { limit: 30, windowMs: 60_000 },            // 30 reads/min
  '/api/auth/stock': { limit: 5, windowMs: 60_000 },        // 5 login attempts/min (brute-force protection)
  '/api/stock/auth': { limit: 5, windowMs: 60_000 },        // 5 login attempts/min (brute-force protection)
};
