import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const orders = await db.order.findMany({
      orderBy: { createdAt: 'desc' },
    });

    // Parse items JSON for each order
    const parsedOrders = orders.map((order) => {
      let parsedItems: unknown = null;
      try {
        parsedItems = typeof order.items === 'string' ? JSON.parse(order.items) : order.items;
      } catch {
        parsedItems = [];
      }

      return {
        ...order,
        items: parsedItems,
      };
    });

    return NextResponse.json(parsedOrders);
  } catch (error) {
    console.error('Error fetching orders:', error);
    return NextResponse.json({ error: 'Failed to fetch orders' }, { status: 500 });
  }
}
