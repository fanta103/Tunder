import { NextRequest, NextResponse } from 'next/server';

// Stock app password — used if ADMIN_SECRET env var is not set
const STOCK_PASSWORD = process.env.ADMIN_SECRET || 'Thunder3D2024!';

// POST /api/auth/stock — Login: verify password and set stock_token cookie
// This route is OUTSIDE /api/stock/ so it won't be blocked by the middleware
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { password } = body;

    if (password !== STOCK_PASSWORD) {
      return NextResponse.json({ error: 'Mot de passe incorrect' }, { status: 401 });
    }

    // Set a cookie that expires in 7 days
    const response = NextResponse.json({ success: true });
    response.cookies.set('stock_token', STOCK_PASSWORD, {
      httpOnly: false,
      secure: true,
      sameSite: 'lax',
      path: '/',
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    return response;
  } catch {
    return NextResponse.json({ error: 'Requête invalide' }, { status: 400 });
  }
}

// DELETE /api/auth/stock — Logout: clear the cookie
export async function DELETE() {
  const response = NextResponse.json({ success: true });
  response.cookies.set('stock_token', '', {
    path: '/',
    maxAge: 0,
  });
  return response;
}
