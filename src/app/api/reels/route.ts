import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { isAdminAuthenticated } from '@/lib/session';

export async function GET() {
  try {
    const reels = await db.reel.findMany({
      orderBy: { order: 'asc' },
    });
    return NextResponse.json(reels);
  } catch (error) {
    console.error('Error fetching reels:', error);
    return NextResponse.json({ error: 'Failed to fetch reels' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    // Admin authentication — check that ADMIN_SECRET is set AND token matches
    const adminSecret = process.env.ADMIN_SECRET || '';
    const authHeader = request.headers.get('Authorization');
    const cookieToken = request.cookies.get('stock_token')?.value;

    if (!isAdminAuthenticated(authHeader, cookieToken, adminSecret)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();

    // Validate required fields
    if (!body.url || typeof body.url !== 'string' || body.url.trim().length === 0) {
      return NextResponse.json({ error: 'url is required' }, { status: 400 });
    }
    if (body.url.length > 2000) {
      return NextResponse.json({ error: 'url is too long' }, { status: 400 });
    }
    if (body.title && typeof body.title === 'string' && body.title.length > 200) {
      return NextResponse.json({ error: 'title is too long' }, { status: 400 });
    }

    const reel = await db.reel.create({
      data: {
        title: body.title || '',
        type: body.type || 'video',
        url: body.url.trim(),
        poster: body.poster || null,
        order: body.order ?? 0,
      },
    });
    return NextResponse.json(reel, { status: 201 });
  } catch (error) {
    console.error('Error creating reel:', error);
    return NextResponse.json({ error: 'Failed to create reel' }, { status: 500 });
  }
}
