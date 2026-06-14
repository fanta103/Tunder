import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { isAdminAuthenticated } from '@/lib/session';

export async function GET(request: NextRequest) {
  try {
    // Admin authentication required — orders contain customer PII
    const adminSecret = process.env.ADMIN_SECRET || '';
    const authHeader = request.headers.get('authorization');
    const cookieToken = request.cookies.get('stock_token')?.value;
    if (!isAdminAuthenticated(authHeader, cookieToken, adminSecret)) {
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

    // Validate each item
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (!item.name || typeof item.name !== 'string' || item.name.trim().length === 0) {
        return NextResponse.json({ error: `Item ${i + 1}: name is required` }, { status: 400 });
      }
      if (item.name.length > 200) {
        return NextResponse.json({ error: `Item ${i + 1}: name too long` }, { status: 400 });
      }
      if (!item.quantity || typeof item.quantity !== 'number' || item.quantity < 1 || item.quantity > 100) {
        return NextResponse.json({ error: `Item ${i + 1}: invalid quantity (1-100)` }, { status: 400 });
      }
      if (typeof item.price !== 'number' || item.price < 0 || item.price > 10000) {
        return NextResponse.json({ error: `Item ${i + 1}: invalid price` }, { status: 400 });
      }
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

    // Server-side price verification — prevent price manipulation
    const productIds = items.map((item: any) => item.id).filter((id: any) => id != null);
    if (productIds.length > 0) {
      const dbProducts = await db.product.findMany({
        where: { id: { in: productIds } },
        select: { id: true, price: true, stock: true },
      });
      const priceMap = new Map(dbProducts.map(p => [p.id, p.price]));
      const stockMap = new Map(dbProducts.map(p => [p.id, p.stock]));

      let calculatedSubtotal = 0;
      for (const item of items) {
        if (item.id != null) {
          const realPrice = priceMap.get(item.id);
          if (realPrice !== undefined && item.price !== realPrice) {
            return NextResponse.json({ error: 'Price mismatch detected. Please refresh and try again.' }, { status: 400 });
          }
          // Check stock availability
          const availableStock = stockMap.get(item.id);
          if (availableStock !== undefined && availableStock < item.quantity) {
            return NextResponse.json({ error: `Insufficient stock for ${item.name || 'product'}` }, { status: 400 });
          }
          calculatedSubtotal += (realPrice || item.price) * item.quantity;
        } else {
          // Items without ID (custom/personalized) — use client price
          calculatedSubtotal += item.price * item.quantity;
        }
      }

      // Verify subtotal matches
      if (calculatedSubtotal !== subtotalNum && Math.abs(calculatedSubtotal - subtotalNum) > 1) {
        return NextResponse.json({ error: 'Subtotal mismatch detected. Please refresh and try again.' }, { status: 400 });
      }

      // Verify total
      const calculatedTotal = calculatedSubtotal + deliveryFeeNum;
      if (calculatedTotal !== totalNum && Math.abs(calculatedTotal - totalNum) > 1) {
        return NextResponse.json({ error: 'Total mismatch detected. Please refresh and try again.' }, { status: 400 });
      }

      // Decrement stock atomically
      for (const item of items) {
        if (item.id != null && item.quantity > 0) {
          await db.product.update({
            where: { id: item.id },
            data: { stock: { decrement: item.quantity } },
          });
        }
      }
    }

    // TODO: Use UUIDs for customer-facing order IDs instead of sequential integers
    // to prevent business metric disclosure (SEC-19)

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
