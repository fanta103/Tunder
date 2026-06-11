import { NextRequest, NextResponse } from 'next/server';

// POST /api/stock/auth — Login: verify password and set stock_token cookie
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { password } = body;

    const adminSecret = process.env.ADMIN_SECRET;
    if (!adminSecret) {
      return NextResponse.json({ error: 'Server configuration error' }, { status: 500 });
    }

    if (password !== adminSecret) {
      return NextResponse.json({ error: 'Mot de passe incorrect' }, { status: 401 });
    }

    // Set a cookie that expires in 7 days
    const response = NextResponse.json({ success: true });
    response.cookies.set('stock_token', adminSecret, {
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
    path: '/',
    maxAge: 0,
  });
  return response;
}
