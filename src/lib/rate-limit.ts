/**
 * In-memory rate limiter for API routes.
 * Tracks requests by IP + path combination.
 * Resets automatically after the window expires.
 *
 * NOTE: This rate limiter uses in-memory storage. In serverless
 * environments (Vercel), each function invocation may have its own
 * memory, making limits per-instance. The effective limit is therefore
 * `limit * N` where N is the number of warm instances. For endpoints
 * that need a hard distributed limit (e.g. auth), pair this with a
 * stricter lockout window — see `checkAuthLockout` below.
 *
 * For production-grade distributed rate limiting, consider upgrading
 * to Upstash Redis or Vercel KV.
 */

import type { NextRequest } from 'next/server';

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
 * Extract the client IP from a NextRequest, handling proxies.
 * Order: x-forwarded-for (first IP) → cf-connecting-ip → x-real-ip → 'unknown'
 */
export function getClientIP(request: NextRequest | Request): string {
  const headers = request.headers;
  const xff = headers.get('x-forwarded-for');
  if (xff) {
    return xff.split(',')[0].trim();
  }
  const cf = headers.get('cf-connecting-ip');
  if (cf) return cf.trim();
  const real = headers.get('x-real-ip');
  if (real) return real.trim();
  return 'unknown';
}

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
  '/api/custom-orders': { limit: 3, windowMs: 60_000 },     // 3 custom order requests/min (anti-spam)
};

/**
 * AUTH-LOCKOUT: stricter, longer window for login attempts.
 *
 * After 5 FAILED attempts within 15 minutes, the IP is locked out for
 * the remainder of the 15-minute window. The lockout is per-instance
 * (in-memory), so a determined attacker distributing requests across
 * many warm instances could theoretically bypass it — but it raises
 * the cost of brute-forcing ADMIN_SECRET by ~100x.
 *
 * For a hard distributed lockout, upgrade to Upstash Redis.
 */
interface AuthLockoutEntry {
  failedAttempts: number;
  firstAttemptAt: number;
  lockedUntil: number;
}

const authStore = new Map<string, AuthLockoutEntry>();

const AUTH_MAX_ATTEMPTS = 5;
const AUTH_WINDOW_MS = 15 * 60 * 1000;       // 15 min sliding window
const AUTH_LOCKOUT_MS = 15 * 60 * 1000;      // 15 min lockout

setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of authStore) {
    if (now > entry.lockedUntil && now - entry.firstAttemptAt > AUTH_WINDOW_MS) {
      authStore.delete(key);
    }
  }
}, 5 * 60 * 1000);

/**
 * Check if an IP is currently locked out of auth endpoints.
 * Call this BEFORE validating credentials.
 *
 * Returns:
 *   - locked: true if the IP should be rejected
 *   - retryAfterSeconds: seconds until the lockout expires
 */
export function checkAuthLockout(ip: string): {
  locked: boolean;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  const entry = authStore.get(ip);

  if (entry && now < entry.lockedUntil) {
    const retryAfterSeconds = Math.ceil((entry.lockedUntil - now) / 1000);
    return { locked: true, retryAfterSeconds };
  }

  return { locked: false, retryAfterSeconds: 0 };
}

/**
 * Record a failed auth attempt for an IP. When the count reaches
 * AUTH_MAX_ATTEMPTS within the window, the IP is locked out.
 *
 * Call this AFTER a credential check fails.
 */
export function recordAuthFailure(ip: string): {
  attemptsRemaining: number;
  locked: boolean;
  retryAfterSeconds: number;
} {
  const now = Date.now();
  let entry = authStore.get(ip);

  // Reset entry if outside window
  if (!entry || now - entry.firstAttemptAt > AUTH_WINDOW_MS) {
    entry = {
      failedAttempts: 0,
      firstAttemptAt: now,
      lockedUntil: 0,
    };
    authStore.set(ip, entry);
  }

  entry.failedAttempts += 1;

  if (entry.failedAttempts >= AUTH_MAX_ATTEMPTS) {
    entry.lockedUntil = now + AUTH_LOCKOUT_MS;
    return {
      attemptsRemaining: 0,
      locked: true,
      retryAfterSeconds: Math.ceil(AUTH_LOCKOUT_MS / 1000),
    };
  }

  return {
    attemptsRemaining: AUTH_MAX_ATTEMPTS - entry.failedAttempts,
    locked: false,
    retryAfterSeconds: 0,
  };
}

/**
 * Clear auth failures for an IP after a successful login.
 * Call this AFTER a credential check succeeds.
 */
export function clearAuthFailures(ip: string): void {
  authStore.delete(ip);
}
