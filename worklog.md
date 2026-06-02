---
Task ID: 1
Agent: Main Agent
Task: Implement SEO, Facebook Pixel + GA, Abandoned Cart, Multilingual FR/AR

Work Log:
- Explored full codebase to understand architecture (Next.js 16, Prisma, single-page app)
- Created src/app/sitemap.ts — Dynamic sitemap with products and categories
- Created src/components/thunder/json-ld.tsx — JSON-LD structured data (Organization, WebSite, Product, Breadcrumb)
- Updated src/app/layout.tsx — Enhanced metadata, Open Graph, Twitter Cards, canonical URL, geo tags, hreflang
- Updated public/robots.txt — Added Disallow /api/, /admin, Sitemap reference
- Created src/components/thunder/tracking-scripts.tsx — FB Pixel + GA server component
- Created src/lib/tracking.ts — Client-side tracking utilities (ViewContent, AddToCart, InitiateCheckout, Purchase)
- Updated src/components/thunder/product-modal.tsx — Integrated tracking events
- Updated src/components/thunder/cart-drawer.tsx — Integrated tracking events
- Created src/app/api/abandoned-carts/route.ts — POST save cart, GET list carts
- Created src/app/api/abandoned-carts/recover/route.ts — Send recovery email with THUNDER10 discount code
- Created src/components/thunder/abandoned-cart-popup.tsx — Popup after 30s with email capture
- Updated prisma/schema.prisma — Added AbandonedCart model
- Updated prisma/schema.prod.prisma — Added AbandonedCart model (critical for Vercel build)
- Created src/lib/i18n.tsx — I18nProvider with FR/AR translations, RTL support
- Created src/components/thunder/language-toggle.tsx — Globe icon toggle
- Updated src/components/providers.tsx — Wrapped with I18nProvider
- Updated src/components/thunder/navbar.tsx — Added LanguageToggle
- Updated src/app/page.tsx — Added AbandonedCartPopup
- Updated src/middleware.ts — Allowed POST /api/abandoned-carts
- Updated vercel.json — Added prisma db push to build command
- Added NEXT_PUBLIC_FB_PIXEL_ID and NEXT_PUBLIC_GA_MEASUREMENT_ID to Vercel env vars

Stage Summary:
- All 4 features implemented and pushed to GitHub
- Vercel will auto-deploy with prisma db push in build command
- Tracking scripts are conditional (only render if IDs are provided)
- i18n supports FR/AR with RTL, persistent locale in localStorage and URL params
- Abandoned cart system: popup after 30s, email capture, recovery emails with discount code
