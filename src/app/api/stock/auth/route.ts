import { NextRequest, NextResponse } from 'next/server';
import { createSessionToken } from '@/lib/session';
import {
  getClientIP,
  checkAuthLockout,
  recordAuthFailure,
  clearAuthFailures,
} from '@/lib/rate-limit';

// Stock app password — used if ADMIN_SECRET env var is not set
const STOCK_PASSWORD = process.env.ADMIN_SECRET || '';

// POST /api/stock/auth — Login: verify password and set signed session cookie
export async function POST(request: NextRequest) {
  try {
    // --- Rate limiting / brute-force protection ---
    const clientIP = getClientIP(request);

    // 1. Check if IP is currently locked out
    const lockout = checkAuthLockout(clientIP);
    if (lockout.locked) {
      return NextResponse.json(
        { error: `Trop de tentatives. Réessayez dans ${lockout.retryAfterSeconds}s.` },
        {
          status: 429,
          headers: { 'Retry-After': String(lockout.retryAfterSeconds) },
        }
      );
    }

    const body = await request.json();
    const { password } = body;

    if (password !== STOCK_PASSWORD) {
      // 2. Record the failure — may trigger a lockout
      const result = recordAuthFailure(clientIP);
      if (result.locked) {
        return NextResponse.json(
          { error: `Trop de tentatives. Compte verrouillé ${result.retryAfterSeconds}s.` },
          {
            status: 429,
            headers: { 'Retry-After': String(result.retryAfterSeconds) },
          }
        );
      }
      return NextResponse.json(
        {
          error: 'Mot de passe incorrect',
          attemptsRemaining: result.attemptsRemaining,
        },
        { status: 401 }
      );
    }

    // 3. Successful login — clear failures for this IP
    clearAuthFailures(clientIP);

    // Generate a signed session token instead of storing the raw password
    const sessionToken = createSessionToken(STOCK_PASSWORD);

    // Set the httpOnly session cookie (contains signed token, NOT the raw password)
    const response = NextResponse.json({ success: true });
    response.cookies.set('stock_token', sessionToken, {
      httpOnly: true,
      secure: true,
      sameSite: 'strict',
      path: '/',
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    // Set a non-httpOnly indicator cookie so client JS can detect auth state
    response.cookies.set('stock_auth', '1', {
      httpOnly: false,
      secure: true,
      sameSite: 'strict',
      path: '/',
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    return response;
  } catch {
    return NextResponse.json({ error: 'Requête invalide' }, { status: 400 });
  }
}

// DELETE /api/stock/auth — Logout: clear the cookie
export async function DELETE() {
  const response = NextResponse.json({ success: true });
  response.cookies.set('stock_token', '', {
    httpOnly: true,
    secure: true,
    sameSite: 'strict',
    path: '/',
    maxAge: 0,
  });
  response.cookies.set('stock_auth', '', {
    httpOnly: false,
    secure: true,
    sameSite: 'strict',
    path: '/',
    maxAge: 0,
  });
  return response;
}
