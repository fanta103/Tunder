import { NextRequest, NextResponse } from 'next/server';
import { createSessionToken } from '@/lib/session';

// Stock app password — used if ADMIN_SECRET env var is not set
const STOCK_PASSWORD = process.env.ADMIN_SECRET || '';

// POST /api/stock/auth — Login: verify password and set signed session cookie
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { password } = body;

    if (password !== STOCK_PASSWORD) {
      return NextResponse.json({ error: 'Mot de passe incorrect' }, { status: 401 });
    }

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
