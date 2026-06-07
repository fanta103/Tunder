import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// POST /api/products/gifts — Toggle product as gift
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { productId, isGift } = body as { productId: number; isGift: boolean };

    if (!productId) {
      return NextResponse.json({ error: 'Invalid product ID' }, { status: 400 });
    }

    const product = await db.product.update({
      where: { id: productId },
      data: { isGift },
    });

    return NextResponse.json({ success: true, product });
  } catch (error) {
    console.error('Error toggling gift status:', error);
    return NextResponse.json({ error: 'Failed to update gift status' }, { status: 500 });
  }
}
