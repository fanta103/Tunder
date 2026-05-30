import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  const adminSecret = process.env.ADMIN_SECRET;

  if (!adminSecret) {
    // No ADMIN_SECRET configured - deny access
    return NextResponse.json({ valid: false, error: 'Admin not configured' }, { status: 401 });
  }

  const authHeader = request.headers.get('Authorization');
  const token = authHeader?.replace('Bearer ', '');

  if (!token || token !== adminSecret) {
    return NextResponse.json({ valid: false, error: 'Invalid key' }, { status: 401 });
  }

  return NextResponse.json({ valid: true });
}
