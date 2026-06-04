import { NextRequest, NextResponse } from 'next/server';

// Map of ?cat= values to their SEO-friendly /categories/[slug] URLs
const catRedirectMap: Record<string, string> = {
  keychain: '/categories/porte-cles-flexible',
  homedecor: '/categories/decoration-3d',
  gadgets: '/categories/gadgets-fidgets',
  custom3d: '/categories/piece-personnalisee',
  Speciale: '/categories/editions-speciales',
  Anime: '/categories/figurines-anime-manga',
};

export function middleware(request: NextRequest) {
  // SEO: Redirect /?cat= to /categories/[slug] (301 permanent redirect)
  const catParam = request.nextUrl.searchParams.get('cat');
  if (catParam && request.nextUrl.pathname === '/') {
    const redirectPath = catRedirectMap[catParam];
    if (redirectPath) {
      return NextResponse.redirect(new URL(redirectPath, request.url), 301);
    }
  }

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

    if (!adminSecret) {
      // In production, deny all write operations if ADMIN_SECRET is not set
      if (process.env.NODE_ENV === 'production') {
        return NextResponse.json({ error: 'Server configuration error' }, { status: 500 });
      }
      // In development, allow all
      return NextResponse.next();
    }

    if (token === adminSecret) {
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
  matcher: ['/api/:path*', '/'],
};
