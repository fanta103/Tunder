import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { isAdminAuthenticated } from '@/lib/session';
import { revalidatePath } from 'next/cache';

// POST /api/products/reorder — Save product order for a category
// Body: { orders: [{ id: number, order: number }] }
// Also accepts { normalize: true } to normalize all product orders across all categories
export async function POST(request: NextRequest) {
  try {
    // Admin authentication — defense in depth
    const adminSecret = process.env.ADMIN_SECRET || '';
    const authHeader = request.headers.get('authorization');
    const cookieToken = request.cookies.get('stock_token')?.value;
    if (!isAdminAuthenticated(authHeader, cookieToken, adminSecret)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { orders, normalize } = body as { orders?: { id: number; order: number }[]; normalize?: boolean };

    // Normalize mode: fix all products with duplicate/missing order values within each category
    if (normalize) {
      const products = await db.product.findMany({
        select: { id: true, cat: true, order: true },
        orderBy: [{ order: 'asc' }, { id: 'asc' }],
      });

      // Group by category
      const byCat: Record<string, { id: number; order: number }[]> = {};
      products.forEach(p => {
        if (!byCat[p.cat]) byCat[p.cat] = [];
        byCat[p.cat].push({ id: p.id, order: p.order });
      });

      // Normalize each category: assign sequential 0, 1, 2, ...
      const allUpdates: { id: number; order: number }[] = [];
      for (const [cat, items] of Object.entries(byCat)) {
        items.forEach((item, idx) => {
          if (item.order !== idx) {
            allUpdates.push({ id: item.id, order: idx });
          }
        });
      }

      if (allUpdates.length > 0) {
        await db.$transaction(
          allUpdates.map(({ id, order }) =>
            db.product.update({ where: { id }, data: { order } })
          )
        );
      }

      return NextResponse.json({ success: true, normalized: allUpdates.length });
    }

    // Standard reorder mode
    if (!orders || !Array.isArray(orders)) {
      return NextResponse.json({ error: 'Invalid orders data' }, { status: 400 });
    }

    // Update each product's order in a transaction
    await db.$transaction(
      orders.map(({ id, order }) =>
        db.product.update({
          where: { id },
          data: { order },
        })
      )
    );

    // Invalidate all cached pages since order affects product display
    revalidatePath('/');

    return NextResponse.json({ success: true, updated: orders.length });
  } catch (error) {
    console.error('Error reordering products:', error);
    return NextResponse.json({ error: 'Failed to reorder products' }, { status: 500 });
  }
}
