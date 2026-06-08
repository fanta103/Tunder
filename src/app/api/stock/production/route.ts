import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const queue = await db.productionQueue.findMany({
      orderBy: { createdAt: 'desc' },
    });

    // Enrich with product name and order info
    const enriched = await Promise.all(
      queue.map(async (item) => {
        const product = await db.product.findUnique({
          where: { id: item.productId },
          select: { id: true, name: true, img: true },
        });

        let order: { id: number; customerName: string; status: string } | null = null;
        if (item.orderId) {
          const found = await db.order.findUnique({
            where: { id: item.orderId },
            select: { id: true, customerName: true, status: true },
          });
          if (found) order = found;
        }

        return {
          ...item,
          productName: product?.name || 'Unknown Product',
          productImg: product?.img || null,
          orderInfo: order,
        };
      })
    );

    return NextResponse.json(enriched);
  } catch (error) {
    console.error('Error fetching production queue:', error);
    return NextResponse.json({ error: 'Failed to fetch production queue' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { productId, quantity, priority, reason, orderId, notes } = body;

    if (!productId || typeof productId !== 'number') {
      return NextResponse.json({ error: 'productId is required' }, { status: 400 });
    }
    if (!reason || typeof reason !== 'string') {
      return NextResponse.json({ error: 'reason is required' }, { status: 400 });
    }

    // Verify product exists
    const product = await db.product.findUnique({ where: { id: productId } });
    if (!product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    const queueItem = await db.productionQueue.create({
      data: {
        productId,
        quantity: quantity ?? 1,
        priority: priority || 'normal',
        reason,
        orderId: orderId || null,
        notes: notes || null,
      },
    });

    return NextResponse.json(queueItem, { status: 201 });
  } catch (error) {
    console.error('Error adding to production queue:', error);
    return NextResponse.json({ error: 'Failed to add to production queue' }, { status: 400 });
  }
}
