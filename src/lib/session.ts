import { createHmac, timingSafeEqual } from 'crypto';

/**
 * Session token utilities for admin authentication.
 *
 * Problem: Previously, the raw ADMIN_SECRET was stored directly in the
 * `stock_token` cookie. If any XSS existed, `document.cookie` would leak
 * the actual admin password, enabling full account takeover.
 *
 * Solution: On login, we generate a HMAC-signed session token that contains
 * a timestamp (for expiry) and is signed with ADMIN_SECRET. The cookie never
 * contains the raw secret. Verification is done server-side only.
 *
 * Token format: `timestamp.hmac-sha256`
 * - timestamp: Unix seconds when the token was issued
 * - hmac: HMAC-SHA256(timestamp, ADMIN_SECRET)
 *
 * This is stateless (no DB needed), secure (token can't be forged without
 * ADMIN_SECRET), and the raw secret is never exposed in cookies.
 */

const SESSION_MAX_AGE = 7 * 24 * 60 * 60; // 7 days in seconds

/**
 * Create a signed session token.
 * Returns a string like "1709568000.a1b2c3d4e5f6..."
 */
export function createSessionToken(adminSecret: string): string {
  const timestamp = Math.floor(Date.now() / 1000).toString();
  const hmac = createHmac('sha256', adminSecret).update(timestamp).digest('hex');
  return `${timestamp}.${hmac}`;
}

/**
 * Verify a session token.
 * Returns true if the token is valid and not expired.
 * Uses timing-safe comparison to prevent timing attacks.
 */
export function verifySessionToken(token: string, adminSecret: string): boolean {
  if (!token || !adminSecret) return false;

  const parts = token.split('.');
  if (parts.length !== 2) return false;

  const [timestampStr, providedHmac] = parts;

  // Check timestamp is a valid number
  const timestamp = parseInt(timestampStr, 10);
  if (isNaN(timestamp)) return false;

  // Check token hasn't expired
  const now = Math.floor(Date.now() / 1000);
  if (now - timestamp > SESSION_MAX_AGE) return false;

  // Recompute expected HMAC
  const expectedHmac = createHmac('sha256', adminSecret).update(timestampStr).digest('hex');

  // Timing-safe comparison
  try {
    const provided = Buffer.from(providedHmac, 'hex');
    const expected = Buffer.from(expectedHmac, 'hex');
    if (provided.length !== expected.length) return false;
    return timingSafeEqual(provided, expected);
  } catch {
    return false;
  }
}

/**
 * Check if a request is authenticated as admin.
 * Accepts either:
 * - Authorization: Bearer <session-token-or-admin-secret>
 * - stock_token cookie (session token)
 *
 * This function is used by middleware and route handlers.
 */
export function isAdminAuthenticated(
  authHeader: string | null,
  cookieToken: string | undefined,
  adminSecret: string
): boolean {
  if (!adminSecret) return false;

  // Try Authorization header first
  const bearerToken = authHeader?.startsWith('Bearer ')
    ? authHeader.slice(7)
    : authHeader;

  const token = bearerToken || cookieToken;
  if (!token) return false;

  // Accept the raw ADMIN_SECRET for backward compat (programmatic API access)
  // But prefer session tokens for browser-based access
  if (token === adminSecret) return true;

  // Verify as session token
  return verifySessionToken(token, adminSecret);
}
