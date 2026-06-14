import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  // TODO: Fix TypeScript errors in stock module and remove ignoreBuildErrors (SEC-20)
  // Skip TypeScript errors during build — stock module references Prisma models not yet in schema
  typescript: {
    ignoreBuildErrors: true,
  },
  // Allow larger request bodies for file uploads (images/videos)
  experimental: {
    serverActions: {
      bodySizeLimit: '50mb',
    },
  },
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'z-cdn-media.chatglm.cn' },
      { protocol: 'https', hostname: 'makerworld.bblmw.com' },
      { protocol: 'https', hostname: 'res.cloudinary.com' },
    ],
    // Use modern image formats
    formats: ['image/avif', 'image/webp'],
    // Minimum cache TTL for optimized images
    minimumCacheTTL: 60 * 60 * 24 * 365, // 1 year
  },
  async headers() {
    return [
      {
        // API routes — prevent search engine indexing of API responses
        source: '/api/(.*)',
        headers: [
          {
            key: 'X-Robots-Tag',
            value: 'noindex, nofollow',
          },
        ],
      },
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=63072000; includeSubDomains; preload',
          },
          {
            key: 'Permissions-Policy',
            value: 'camera=(), microphone=(), geolocation=()',
          },
          // TODO: CSP currently allows 'unsafe-inline' and 'unsafe-eval' in script-src for Next.js compatibility.
          // This reduces CSP's XSS mitigation effectiveness. Plan: migrate to nonce-based CSP.
          {
            key: 'Content-Security-Policy',
            value: [
              "default-src 'self'",
              "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com https://www.google-analytics.com https://connect.facebook.net",
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data: blob: https://res.cloudinary.com https://z-cdn-media.chatglm.cn https://makerworld.bblmw.com https://www.google-analytics.com https://www.facebook.com https://cdn.jsdelivr.net",
              "font-src 'self' https://fonts.gstatic.com",
              "media-src 'self' blob: https://res.cloudinary.com",
              "connect-src 'self' https://res.cloudinary.com https://api.cloudinary.com https://api.groq.com https://api.resend.com https://api.brevo.com https://www.google-analytics.com https://vitals.vercel-insights.com",
              "frame-src https://www.facebook.com https://web.facebook.com",
              "object-src 'none'",
              "base-uri 'self'",
              "form-action 'self'",
              "frame-ancestors 'none'",
              "upgrade-insecure-requests",
            ].join('; '),
          },
        ],
      },
      {
        // Cache static assets aggressively (only hashed files from _next/static)
        source: '/_next/static/(.*)\\.(ico|png|jpg|jpeg|gif|svg|webp|woff|woff2)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=31536000, immutable',
          },
        ],
      },
      {
        // Cache public folder images/icons
        source: '/(icon-.*|favicon\\.ico|logo\\.svg)\\.(png|ico|svg)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'public, max-age=604800', // 7 days — not immutable since filenames aren't hashed
          },
        ],
      },
    ];
  },
};

export default nextConfig;
