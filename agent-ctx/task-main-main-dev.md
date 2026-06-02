# Task: Implement SEO, Tracking, Abandoned Cart, and i18n for Thunder 3D

## Agent: main-dev
## Task ID: task-main

## Summary
Implemented 4 major features for the Thunder 3D e-commerce Next.js project:

### Feature 1: SEO Complet
- Created `src/app/sitemap.ts` — Dynamic sitemap using Prisma for products/categories
- Created `src/components/thunder/json-ld.tsx` — OrganizationJsonLd, WebSiteJsonLd, ProductJsonLd, BreadcrumbJsonLd
- Updated `public/robots.txt` — Added Sitemap reference, disallow /api/ and /admin
- Updated `src/app/layout.tsx` — Enhanced metadata (OG, Twitter, canonical, geo, hreflang), added JSON-LD and tracking scripts in <head>

### Feature 2: Facebook Pixel + Google Analytics
- Created `src/components/thunder/tracking-scripts.tsx` — Server component for FB Pixel & GA scripts in <head>
- Created `src/lib/tracking.ts` — Client-side tracking utilities (trackViewContent, trackAddToCart, trackInitiateCheckout, trackPurchase)
- Integrated tracking into `src/components/thunder/product-modal.tsx` — ViewContent on modal open, AddToCart on add, InitiateCheckout on order, Purchase on email sent
- Integrated tracking into `src/components/thunder/cart-drawer.tsx` — InitiateCheckout on WhatsApp/email order, Purchase on email order success

### Feature 3: Abandoned Cart System
- Added `AbandonedCart` model to `prisma/schema.prisma`
- Created `src/app/api/abandoned-carts/route.ts` — POST (save cart) and GET (list carts)
- Created `src/app/api/abandoned-carts/recover/route.ts` — POST (send recovery email with discount code via Brevo)
- Created `src/components/thunder/abandoned-cart-popup.tsx` — Popup after 30s with cart items, email capture, -10% offer
- Added AbandonedCartPopup to `src/app/page.tsx`

### Feature 4: Multilingual FR/AR
- Created `src/lib/i18n.tsx` — I18nProvider with FR/AR translations, locale persistence, URL param sync
- Created `src/components/thunder/language-toggle.tsx` — Globe icon toggle button
- Updated `src/components/providers.tsx` — Wrapped children with I18nProvider
- Added LanguageToggle to `src/components/thunder/navbar.tsx` (before ThemeToggle)

## Build Status
- TypeScript: ✓ No errors (tsc --noEmit passes)
- ESLint: 1 pre-existing error in product-grid.tsx (not introduced by changes)
- Prisma generate: ✓ Success
- Prisma db push: Cannot run locally (SQLite env vs PostgreSQL schema) — will work on Vercel with Neon

## Files Created
1. `src/app/sitemap.ts`
2. `src/components/thunder/json-ld.tsx`
3. `src/components/thunder/tracking-scripts.tsx`
4. `src/lib/tracking.ts`
5. `src/app/api/abandoned-carts/route.ts`
6. `src/app/api/abandoned-carts/recover/route.ts`
7. `src/components/thunder/abandoned-cart-popup.tsx`
8. `src/lib/i18n.tsx`
9. `src/components/thunder/language-toggle.tsx`

## Files Modified
1. `public/robots.txt`
2. `src/app/layout.tsx`
3. `src/components/thunder/product-modal.tsx`
4. `src/components/thunder/cart-drawer.tsx`
5. `prisma/schema.prisma`
6. `src/app/page.tsx`
7. `src/components/providers.tsx`
8. `src/components/thunder/navbar.tsx`
