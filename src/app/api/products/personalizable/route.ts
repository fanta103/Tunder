import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// POST /api/products/personalizable — Toggle product personalizable
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { productId, personalizable } = body as { productId: number; personalizable: boolean };

    if (!productId) {
      return NextResponse.json({ error: 'Invalid product ID' }, { status: 400 });
    }

    const product = await db.product.update({
      where: { id: productId },
      data: { personalizable },
    });

    return NextResponse.json({ success: true, product });
  } catch (error) {
    console.error('Error toggling personalizable status:', error);
    return NextResponse.json({ error: 'Failed to update personalizable status' }, { status: 500 });
  }
}
