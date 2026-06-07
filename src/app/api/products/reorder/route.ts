import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// POST /api/products/reorder — Save product order for a category
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { orders } = body as { orders: { id: number; order: number }[] };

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

    return NextResponse.json({ success: true, updated: orders.length });
  } catch (error) {
    console.error('Error reordering products:', error);
    return NextResponse.json({ error: 'Failed to reorder products' }, { status: 500 });
  }
}
