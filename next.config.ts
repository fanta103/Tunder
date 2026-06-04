import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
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
