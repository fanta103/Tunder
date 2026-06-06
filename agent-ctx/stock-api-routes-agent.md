# Stock API Routes - Work Record

## Task: Create all API routes for the stock management mobile app

### Completed Files (17 route files)

1. **`/src/app/api/stock/dashboard/route.ts`** - GET: Dashboard data (total revenue, orders by status, low stock products, low filament alerts, top 5 selling products, monthly revenue trend)

2. **`/src/app/api/stock/filaments/route.ts`** - GET: List all filaments (optional `?active=true` filter), POST: Create filament (price in TND → millimes conversion)

3. **`/src/app/api/stock/filaments/[id]/route.ts`** - GET, PUT (price TND→millimes), DELETE

4. **`/src/app/api/stock/machines/route.ts`** - GET: List with maintenance count, POST: Create machine (purchasePrice & hourlyRate TND→millimes)

5. **`/src/app/api/stock/machines/[id]/route.ts`** - GET (with maintenances), PUT (price conversion), DELETE

6. **`/src/app/api/stock/maintenances/route.ts`** - GET: List with machine name, POST: Create (cost TND→millimes)

7. **`/src/app/api/stock/maintenances/[id]/route.ts`** - PUT (cost TND→millimes), DELETE

8. **`/src/app/api/stock/suppliers/route.ts`** - GET, POST (no price fields)

9. **`/src/app/api/stock/suppliers/[id]/route.ts`** - PUT, DELETE

10. **`/src/app/api/stock/product-costs/route.ts`** - GET: List with product name, filament color, machine name. POST: Create with auto-calculation (filamentCost, machineCost, totalCost, suggestedPrice). Conversions: packagingCost, gadgetCost, electricityCost TND→millimes.

11. **`/src/app/api/stock/product-costs/[id]/route.ts`** - PUT (same auto-calc & conversions), DELETE

12. **`/src/app/api/stock/transactions/route.ts`** - GET: List with optional filters (?type=, ?category=, ?from=, ?to=), POST: Create (amount TND→millimes)

13. **`/src/app/api/stock/transactions/[id]/route.ts`** - PUT (amount TND→millimes), DELETE

14. **`/src/app/api/stock/production/route.ts`** - GET: List with product name and order info, POST: Add to queue

15. **`/src/app/api/stock/production/[id]/route.ts`** - PUT: Update status, DELETE

16. **`/src/app/api/stock/orders/route.ts`** - GET: Read-only list of e-commerce orders with parsed items JSON

17. **`/src/app/api/stock/products/[id]/route.ts`** - PUT: Update product stock only

### Price Handling Pattern
- All money values returned from API are in **millimes** (raw from DB)
- When UI sends prices in TND, the API multiplies by 1000 before storing
- Exception: Product.price from e-commerce is already in millimes — no conversion
- ProductCost auto-calculates: filamentCost, machineCost, totalCost, suggestedPrice

### Next.js 16 Pattern Used
- Dynamic route params: `{ params }: { params: Promise<{ id: string }> }` with `const { id } = await params;`

### Lint Status
- All 17 route files pass lint with zero errors
- Pre-existing lint errors in other files are unrelated
