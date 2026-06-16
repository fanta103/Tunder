import { NextRequest, NextResponse } from 'next/server';
import { checkRateLimit, RATE_LIMITS } from '@/lib/rate-limit';
import { isAdminAuthenticated } from '@/lib/session';

// Admin secret for auth verification
const ADMIN_SECRET = process.env.ADMIN_SECRET || '';

// Map of ?cat= values to their SEO-friendly /categories/[slug] URLs
const catRedirectMap: Record<string, string> = {
  keychain: '/categories/porte-cles-flexible',
  homedecor: '/categories/decoration-3d',
  gadgets: '/categories/gadgets-fidgets',
  custom3d: '/categories/piece-personnalisee',
  speciale: '/categories/editions-speciales',
  anime: '/categories/figurines-anime-manga',
  cupholder: '/categories/supports-tasses',
  mobile: '/categories/supports-smartphone',
};

function getClientIp(request: NextRequest): string {
  // On Vercel, x-vercel-forwarded-for is set by infrastructure and not spoofable
  // x-forwarded-for can be spoofed by clients, so prefer Vercel's header
  return request.headers.get('x-vercel-forwarded-for')?.split(',')[0]?.trim()
    || request.headers.get('x-real-ip')
    || request.headers.get('x-forwarded-for')?.split(',')[0]?.trim()
    || 'unknown';
}

function rateLimitResponse(message: string, resetAt: number): NextResponse {
  const retryAfter = Math.ceil((resetAt - Date.now()) / 1000);
  const response = NextResponse.json(
    { error: message },
    { status: 429 }
  );
  response.headers.set('Retry-After', String(Math.max(1, retryAfter)));
  return response;
}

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
    const pathname = request.nextUrl.pathname;
    const ip = getClientIp(request);

    // Stock auth route — allow without auth (login/logout)
    // But apply rate limiting to prevent brute-force attacks
    if (pathname === '/api/auth/stock' || pathname === '/api/stock/auth') {
      if (method === 'POST') {
        const loginConfig = { limit: 5, windowMs: 60_000 }; // 5 attempts per minute
        const rl = checkRateLimit(ip, pathname, loginConfig.limit, loginConfig.windowMs);
        if (rl.limited) {
          return rateLimitResponse('Trop de tentatives. Réessayez plus tard.', rl.resetAt);
        }
      }
      return NextResponse.next();
    }

    // Stock management API routes — require admin auth for ALL methods (GET included)
    // Must be checked BEFORE the public GET bypass to protect sensitive business data
    // Accepts session tokens (from cookie) or raw ADMIN_SECRET (from Bearer header)
    if (pathname.startsWith('/api/stock/')) {
      const authHeader = request.headers.get('Authorization');
      const cookieToken = request.cookies.get('stock_token')?.value;
      if (!isAdminAuthenticated(authHeader, cookieToken, ADMIN_SECRET)) {
        return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
      }
      return NextResponse.next();
    }

    // Admin-only GET routes — contain sensitive data (PII, DB structure, marketing strategy)
    const adminOnlyGetPaths = ['/api/orders', '/api/db-migrate', '/api/social/captions'];

    // Rate-limited public GET endpoints (prevent scraping/abuse)
    const rateLimitedGetPaths: Record<string, string> = {
      '/api/settings': 'Trop de requêtes. Veuillez réessayer plus tard.',
      '/api/products': 'Trop de requêtes. Veuillez réessayer plus tard.',
      '/api/categories': 'Trop de requêtes. Veuillez réessayer plus tard.',
      '/api/delivery-zones': 'Trop de requêtes. Veuillez réessayer plus tard.',
      '/api/reels': 'Trop de requêtes. Veuillez réessayer plus tard.',
    };

    // Allow GET requests (public read) — except admin-only GET routes
    if (method === 'GET') {
      if (adminOnlyGetPaths.some(p => pathname === p || pathname.startsWith(p + '/'))) {
        const authHeader = request.headers.get('Authorization');
        const cookieToken = request.cookies.get('stock_token')?.value;
        if (!isAdminAuthenticated(authHeader, cookieToken, ADMIN_SECRET)) {
          return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
        }
      }

      // Rate limit public GET endpoints
      const getRlMessage = rateLimitedGetPaths[pathname];
      if (getRlMessage) {
        const config = RATE_LIMITS[pathname];
        if (config) {
          const rl = checkRateLimit(ip, pathname, config.limit, config.windowMs);
          if (rl.limited) {
            return rateLimitResponse(getRlMessage, rl.resetAt);
          }
        }
      }

      return NextResponse.next();
    }

    // Rate-limited public POST endpoints
    const rateLimitedPaths: Record<string, string> = {
      '/api/orders': 'Trop de requêtes. Veuillez réessayer plus tard.',
      '/api/send-order-email': 'Trop de requêtes. Veuillez réessayer plus tard.',
      '/api/auth/verify': 'Trop de tentatives. Veuillez réessayer plus tard.',
      '/api/chat': 'Trop de messages. Veuillez patienter avant de réessayer.',
      '/api/reviews': 'Trop d\'avis. Veuillez patienter avant de réessayer.',
      '/api/abandoned-carts': 'Trop de requêtes. Veuillez réessayer plus tard.',
      '/api/custom-orders': 'Trop de demandes. Veuillez patienter avant de réessayer.',
    };

    if (method === 'POST' && rateLimitedPaths[pathname]) {
      const config = RATE_LIMITS[pathname];
      if (config) {
        const rl = checkRateLimit(ip, pathname, config.limit, config.windowMs);
        if (rl.limited) {
          return rateLimitResponse(rateLimitedPaths[pathname], rl.resetAt);
        }
      }
      return NextResponse.next();
    }

    // All other write operations require admin auth
    const authHeader = request.headers.get('Authorization');
    const cookieToken = request.cookies.get('stock_token')?.value;

    if (isAdminAuthenticated(authHeader, cookieToken, ADMIN_SECRET)) {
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
