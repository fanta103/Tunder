import { NextRequest, NextResponse } from 'next/server';

export function middleware(request: NextRequest) {
  // Only protect write operations on API routes
  if (request.nextUrl.pathname.startsWith('/api/')) {
    const method = request.method;

    // Allow GET requests (public read)
    if (method === 'GET') {
      return NextResponse.next();
    }

    // Allow POST to /api/orders (customers placing orders)
    if (method === 'POST' && request.nextUrl.pathname === '/api/orders') {
      return NextResponse.next();
    }

    // Allow POST to /api/send-order-email (email ordering)
    if (method === 'POST' && request.nextUrl.pathname === '/api/send-order-email') {
      return NextResponse.next();
    }

    // Allow POST to /api/auth/verify (admin login verification)
    if (method === 'POST' && request.nextUrl.pathname === '/api/auth/verify') {
      return NextResponse.next();
    }

    // Allow POST to /api/upload (admin upload - auth checked in route handler)
    if (method === 'POST' && request.nextUrl.pathname === '/api/upload') {
      return NextResponse.next();
    }

    // Allow POST to /api/chat (chatbot for customers)
    if (method === 'POST' && request.nextUrl.pathname === '/api/chat') {
      return NextResponse.next();
    }

    // Allow POST to /api/reviews (customers posting reviews)
    if (method === 'POST' && request.nextUrl.pathname === '/api/reviews') {
      return NextResponse.next();
    }

    // Allow POST to /api/abandoned-carts (customers saving cart email)
    if (method === 'POST' && request.nextUrl.pathname === '/api/abandoned-carts') {
      return NextResponse.next();
    }

    // Allow GET to /api/reviews (public read)
    if (method === 'GET' && request.nextUrl.pathname === '/api/reviews') {
      return NextResponse.next();
    }

    // All other write operations require admin auth
    const adminSecret = process.env.ADMIN_SECRET;
    const authHeader = request.headers.get('Authorization');
    const token = authHeader?.replace('Bearer ', '');

    // Also check for admin query param (for admin dashboard)
    const urlToken = request.nextUrl.searchParams.get('admin_token');

    if (!adminSecret) {
      // If no ADMIN_SECRET is set, allow all (dev mode)
      return NextResponse.next();
    }

    if (token === adminSecret || urlToken === adminSecret) {
      return NextResponse.next();
    }

    return NextResponse.json(
      { error: 'Unauthorized. Provide Authorization: Bearer <ADMIN_SECRET>' },
      { status: 401 }
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/api/:path*'],
};
