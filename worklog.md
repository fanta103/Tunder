# Work Log — Add Persistent Storage to Thunder 3D E-commerce Site

## Date: 2026-05-29

### Summary
Added persistent storage to the Thunder 3D e-commerce site by replacing all hardcoded data with a Prisma/SQLite database, API routes, and TanStack Query data fetching. Also added a comprehensive admin dashboard for managing products, categories, orders, and settings.

### Changes Made

#### 1. Prisma Schema (`prisma/schema.prisma`)
- Replaced User/Post models with: Product, ProductColor, ProductMedia, Category, DeliveryZone, SiteSetting, Order
- All models use SQLite-compatible types
- Cascade delete on Product → ProductColor and Product → ProductMedia
- ProductMedia has type field (string: "image" | "video") and order field for sorting
- Order has status enum as string (pending, confirmed, shipped, delivered, cancelled)
- SiteSetting uses singleton pattern with id defaulting to 1

#### 2. Seed Script (`prisma/seed.ts`)
- Migrated all hardcoded data from `src/lib/data.ts` to the database
- Upserts for categories (idempotent)
- Upsert for products by slug (idempotent)
- Delete-and-recreate for delivery zones
- Upsert for site settings
- Added `db:seed` script to package.json
- Configured prisma seed in package.json

#### 3. API Routes
- `/api/products` - GET all, POST new product
- `/api/products/[id]` - GET single, PUT update, DELETE
- `/api/categories` - GET all, POST/upsert
- `/api/categories/[id]` - DELETE
- `/api/delivery-zones` - GET all
- `/api/settings` - GET, PUT (upsert)
- `/api/orders` - GET all, POST new order
- `/api/orders/[id]` - PUT (update status)
- `/api/seed` - POST (trigger seed)
- `/api/upload` - POST (image upload to /public/uploads/)

#### 4. Data Provider Hook (`src/lib/use-data.ts`)
- Custom hook using TanStack Query
- Fetches products, categories, delivery zones, settings from API
- Provides loading states, caching, and auto-refetch on window focus
- 5-minute stale time
- Type-safe interfaces: ProductWithRelations, CategoryDB, DeliveryZoneDB, SiteSettingDB

#### 5. Providers Component (`src/components/providers.tsx`)
- QueryClientProvider wrapper with TanStack Query configuration
- 5-minute default stale time, retry: 1, refetchOnWindowFocus: true

#### 6. Admin Dashboard (`src/components/thunder/admin-dashboard.tsx`)
- Sheet-based panel opened via Settings icon in navbar
- 4 tabs: Products, Categories, Orders, Settings
- Products Tab: table view, add/edit dialog, delete confirmation, search, stock increment/decrement
- Categories Tab: list with add/edit/delete, icon selection
- Orders Tab: load orders, status badges, detail view, status update
- Settings Tab: edit contact info, delivery settings
- All text in French
- Toast notifications on success/error
- TanStack Query cache invalidation on mutations
- Database seed button

#### 7. Updated `src/lib/data.ts`
- Kept all TypeScript interfaces (Product, Category, ProductColor, ProductMedia, etc.)
- Removed hardcoded data arrays (products, categories, deliveryZones, carouselSlides, reels)
- Kept IMAGES object for backward compatibility
- Added ContactInfo interface

#### 8. Updated `src/lib/store.ts`
- Removed import of `products` from data.ts
- Added `adminOpen` / `setAdminOpen` state for admin dashboard
- `initStock()` method to initialize stock from server data
- `getDeliveryFee()` now accepts `freeZones` and `deliveryFee` parameters from API

#### 9. Updated Components
- `product-grid.tsx` - Uses useSiteData(), converts API data to Product interface, initializes stock, loading skeletons
- `product-modal.tsx` - Uses useSiteData() for products, categories, and settings
- `sidebar.tsx` - Uses useSiteData() for categories, products, and settings
- `cart-drawer.tsx` - Uses useSiteData() for deliveryZones and settings
- `hero-carousel.tsx` - Auto-generates carousel slides from categories with products
- `reels-section.tsx` - Auto-generates reels from product media
- `free-banner.tsx` - Uses useSiteData() for settings (freeZones)
- `footer.tsx` - Uses useSiteData() for settings
- `whatsapp-button.tsx` - Uses useSiteData() for settings (whatsappUrl)
- `contact-section.tsx` - Uses useSiteData() for deliveryZones and settings
- `navbar.tsx` - Added Settings icon button for admin dashboard

#### 10. Updated `src/app/layout.tsx`
- Added Providers component wrapping ThemeProvider and children

#### 11. Updated `src/app/page.tsx`
- Added AdminDashboard component with adminOpen state from store

### Issues Encountered
- Initial React Compiler error with `useMemo` dependencies in cart-drawer.tsx — fixed by using `settings` instead of `settings?.freeZones` as dependency
- Initial QueryClient error on first load — resolved by wrapping app with Providers component containing QueryClientProvider

### Verification
- `bun run lint` passes with no errors
- Dev server runs successfully on port 3000
- All API routes return data correctly from SQLite database
- Products, categories, delivery zones, and settings load from database
