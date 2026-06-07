import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    // Admin authentication required — orders contain customer PII
    const adminSecret = process.env.ADMIN_SECRET;
    const authHeader = request.headers.get('authorization');
    const token = authHeader?.replace('Bearer ', '');
    if (!adminSecret || token !== adminSecret) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const orders = await db.order.findMany({
      orderBy: { createdAt: 'desc' },
    });
    return NextResponse.json(orders);
  } catch (error) {
    console.error('Error fetching orders:', error);
    return NextResponse.json({ error: 'Failed to fetch orders' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { customerName, customerPhone, customerZone, items, subtotal, deliveryFee, total } = body;

    // Input validation
    if (!customerName || typeof customerName !== 'string' || customerName.trim().length === 0) {
      return NextResponse.json({ error: 'customerName is required' }, { status: 400 });
    }
    if (customerName.length > 100) {
      return NextResponse.json({ error: 'customerName must be 100 characters or less' }, { status: 400 });
    }

    if (!customerPhone || typeof customerPhone !== 'string' || !/^[0-9+\-\s()]{6,20}$/.test(customerPhone)) {
      return NextResponse.json({ error: 'customerPhone is required and must be a valid phone number' }, { status: 400 });
    }

    if (!customerZone || typeof customerZone !== 'string' || customerZone.trim().length === 0) {
      return NextResponse.json({ error: 'customerZone is required' }, { status: 400 });
    }
    if (customerZone.length > 200) {
      return NextResponse.json({ error: 'customerZone must be 200 characters or less' }, { status: 400 });
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: 'items must be a valid JSON array with at least 1 item' }, { status: 400 });
    }

    if (items.length > 50) {
      return NextResponse.json({ error: 'items must contain 50 or fewer items' }, { status: 400 });
    }

    const subtotalNum = parseInt(String(subtotal));
    if (isNaN(subtotalNum) || subtotalNum <= 0) {
      return NextResponse.json({ error: 'subtotal must be greater than 0' }, { status: 400 });
    }

    const deliveryFeeNum = parseInt(String(deliveryFee));
    if (isNaN(deliveryFeeNum) || deliveryFeeNum < 0) {
      return NextResponse.json({ error: 'deliveryFee must be 0 or greater' }, { status: 400 });
    }

    const totalNum = parseInt(String(total));
    if (isNaN(totalNum) || totalNum < subtotalNum) {
      return NextResponse.json({ error: 'total must be greater than or equal to subtotal' }, { status: 400 });
    }

    // Store raw data — HTML encoding should happen at display time, not storage time
    const order = await db.order.create({
      data: {
        customerName: customerName.trim(),
        customerPhone,
        customerZone: customerZone.trim(),
        items: typeof items === 'string' ? items : JSON.stringify(items),
        subtotal: subtotalNum,
        deliveryFee: deliveryFeeNum,
        total: totalNum,
        status: 'pending',
      },
    });

    return NextResponse.json(order, { status: 201 });
  } catch (error) {
    console.error('Error creating order:', error);
    return NextResponse.json({ error: 'Failed to create order' }, { status: 400 });
  }
}
