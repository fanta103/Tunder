import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// POST: Save a new abandoned cart
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, phone, name, items, total } = body;

    if (!email || !items || total === undefined) {
      return NextResponse.json({ error: 'Missing required fields: email, items, total' }, { status: 400 });
    }

    // Check if there's already an abandoned cart with this email that hasn't been recovered
    const existing = await db.abandonedCart.findFirst({
      where: {
        email,
        recovered: false,
      },
      orderBy: { createdAt: 'desc' },
    });

    if (existing) {
      // Update the existing abandoned cart
      const updated = await db.abandonedCart.update({
        where: { id: existing.id },
        data: {
          phone: phone || existing.phone,
          name: name || existing.name,
          items: typeof items === 'string' ? items : JSON.stringify(items),
          total: parseInt(String(total)) || 0,
        },
      });
      return NextResponse.json({ success: true, abandonedCart: updated });
    }

    // Create new abandoned cart
    const abandonedCart = await db.abandonedCart.create({
      data: {
        email,
        phone: phone || null,
        name: name || null,
        items: typeof items === 'string' ? items : JSON.stringify(items),
        total: parseInt(String(total)) || 0,
      },
    });

    return NextResponse.json({ success: true, abandonedCart });
  } catch (error: any) {
    console.error('Error saving abandoned cart:', error);
    return NextResponse.json({ error: 'Failed to save abandoned cart', details: 'Internal error' }, { status: 500 });
  }
}

// GET: List abandoned carts (admin only)
export async function GET(request: NextRequest) {
  try {
    // Admin authentication
    const adminSecret = process.env.ADMIN_SECRET;
    const authHeader = request.headers.get('authorization');
    const token = authHeader?.replace('Bearer ', '');

    if (!adminSecret || token !== adminSecret) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const recovered = searchParams.get('recovered');
    const limit = parseInt(searchParams.get('limit') || '50');
    const offset = parseInt(searchParams.get('offset') || '0');

    const where: any = {};
    if (recovered === 'true') {
      where.recovered = true;
    } else if (recovered === 'false') {
      where.recovered = false;
    }

    const carts = await db.abandonedCart.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset,
    });

    const total = await db.abandonedCart.count({ where });

    return NextResponse.json({ carts, total });
  } catch (error: any) {
    console.error('Error listing abandoned carts:', error);
    return NextResponse.json({ error: 'Failed to list abandoned carts', details: 'Internal error' }, { status: 500 });
  }
}
