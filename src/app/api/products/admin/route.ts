import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { isAdminAuthenticated } from '@/lib/session';

/**
 * GET /api/products/admin
 * -----------------------
 * Returns the FULL product list INCLUDING sensitive fields
 * (stock, desc, internal notes) for admin use only.
 *
 * Public clients should call /api/products instead, which strips
 * the `stock` field to prevent competitors from scraping inventory
 * levels and pricing strategy.
 *
 * Requires admin authentication (Bearer token or stock_token cookie).
 */
export async function GET(request: NextRequest) {
  try {
    // Admin authentication required
    const adminSecret = process.env.ADMIN_SECRET || '';
    const authHeader = request.headers.get('authorization');
    const cookieToken = request.cookies.get('stock_token')?.value;

    if (!isAdminAuthenticated(authHeader, cookieToken, adminSecret)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const products = await db.product.findMany({
      orderBy: [{ order: 'asc' }, { id: 'asc' }],
      include: {
        colors: { orderBy: { id: 'asc' } },
        media: { orderBy: { order: 'asc' } },
      },
    });

    return NextResponse.json(products);
  } catch (error) {
    console.error('Error fetching admin products:', error);
    return NextResponse.json({ error: 'Failed to fetch products' }, { status: 500 });
  }
}
