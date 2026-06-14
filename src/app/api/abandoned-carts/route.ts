import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { isAdminAuthenticated } from '@/lib/session';

// Email validation helper
function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;
}

// POST: Save a new abandoned cart
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { email, phone, name, items, total } = body;

    if (!email || typeof email !== 'string' || !isValidEmail(email)) {
      return NextResponse.json({ error: 'Valid email is required' }, { status: 400 });
    }

    // Rate limit per email — max 5 abandoned carts per email per day
    const recentCarts = await db.abandonedCart.count({
      where: {
        email,
        createdAt: { gte: new Date(Date.now() - 24 * 60 * 60 * 1000) },
      },
    });
    if (recentCarts >= 5) {
      return NextResponse.json({ error: 'Too many requests for this email. Please try again later.' }, { status: 429 });
    }

    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: 'items must be a non-empty array' }, { status: 400 });
    }

    if (total === undefined || isNaN(parseInt(String(total)))) {
      return NextResponse.json({ error: 'total is required' }, { status: 400 });
    }

    if (phone && typeof phone === 'string' && !/^[0-9+\-\s()]{0,20}$/.test(phone)) {
      return NextResponse.json({ error: 'Invalid phone number format' }, { status: 400 });
    }

    if (name && typeof name === 'string' && name.length > 100) {
      return NextResponse.json({ error: 'name must be 100 characters or less' }, { status: 400 });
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
    return NextResponse.json({ error: 'Failed to save abandoned cart' }, { status: 500 });
  }
}

// GET: List abandoned carts (admin only)
export async function GET(request: NextRequest) {
  try {
    // Admin authentication
    const adminSecret = process.env.ADMIN_SECRET || '';
    const authHeader = request.headers.get('authorization');
    const cookieToken = request.cookies.get('stock_token')?.value;

    if (!isAdminAuthenticated(authHeader, cookieToken, adminSecret)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const recovered = searchParams.get('recovered');
    const limit = Math.min(parseInt(searchParams.get('limit') || '50'), 200);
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
    return NextResponse.json({ error: 'Failed to list abandoned carts' }, { status: 500 });
  }
}
