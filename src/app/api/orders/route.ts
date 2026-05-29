import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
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

    if (!customerName || !customerPhone || !customerZone || !items) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    const order = await db.order.create({
      data: {
        customerName,
        customerPhone,
        customerZone,
        items: typeof items === 'string' ? items : JSON.stringify(items),
        subtotal: parseInt(String(subtotal)),
        deliveryFee: parseInt(String(deliveryFee)),
        total: parseInt(String(total)),
        status: 'pending',
      },
    });

    return NextResponse.json(order, { status: 201 });
  } catch (error) {
    console.error('Error creating order:', error);
    return NextResponse.json({ error: 'Failed to create order' }, { status: 400 });
  }
}
