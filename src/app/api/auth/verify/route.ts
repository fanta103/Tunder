import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/session';

export async function POST(request: NextRequest) {
  const adminSecret = process.env.ADMIN_SECRET || '';
  const authHeader = request.headers.get('Authorization');
  const cookieToken = request.cookies.get('stock_token')?.value;

  if (!isAdminAuthenticated(authHeader, cookieToken, adminSecret)) {
    return NextResponse.json({ valid: false, error: 'Invalid key' }, { status: 401 });
  }

  return NextResponse.json({ valid: true });
}
