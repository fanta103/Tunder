import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { isAdminAuthenticated } from '@/lib/session';

// POST /api/products/gifts — Toggle product as gift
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
