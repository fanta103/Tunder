import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { isAdminAuthenticated } from '@/lib/session';
import { revalidatePath } from 'next/cache';

// POST /api/products/reorder — Save product order for a category
// Body formats:
//   { orders: [{ id: number, order: number }] } — bulk reorder
//   { normalize: true } — normalize all product orders across all categories
//   { productId: number, direction: 'up' | 'down' } — move a single product up/down within its category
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
    const { orders, normalize, productId, direction } = body as {
      orders?: { id: number; order: number }[];
      normalize?: boolean;
      productId?: number;
      direction?: 'up' | 'down';
    };

    // Direction mode: move a single product up or down within its category
    if (productId && direction) {
      const product = await db.product.findUnique({
        where: { id: productId },
        select: { id: true, cat: true, order: true },
      });
      if (!product) {
        return NextResponse.json({ error: 'Product not found' }, { status: 404 });
      }

      // Get all products in the same category, sorted by order
      const siblings = await db.product.findMany({
        where: { cat: product.cat },
        select: { id: true, order: true },
        orderBy: [{ order: 'asc' }, { id: 'asc' }],
      });

      const currentIdx = siblings.findIndex(p => p.id === productId);
      if (currentIdx === -1) {
        return NextResponse.json({ error: 'Product not found in category' }, { status: 404 });
      }

      const targetIdx = direction === 'up' ? currentIdx - 1 : currentIdx + 1;
      if (targetIdx < 0 || targetIdx >= siblings.length) {
        return NextResponse.json({ error: 'Cannot move further in that direction' }, { status: 400 });
      }

      // Swap order values between current and target
      const currentProduct = siblings[currentIdx];
      const targetProduct = siblings[targetIdx];

      await db.$transaction([
        db.product.update({ where: { id: currentProduct.id }, data: { order: targetProduct.order } }),
        db.product.update({ where: { id: targetProduct.id }, data: { order: currentProduct.order } }),
      ]);

      // If both have the same order value, re-normalize the entire category
      if (currentProduct.order === targetProduct.order) {
        const allInCat = await db.product.findMany({
          where: { cat: product.cat },
          select: { id: true, order: true },
          orderBy: [{ order: 'asc' }, { id: 'asc' }],
        });
        await db.$transaction(
          allInCat.map((p, idx) =>
            db.product.update({ where: { id: p.id }, data: { order: idx } })
          )
        );
      }

      revalidatePath('/');
      return NextResponse.json({ success: true });
    }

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
