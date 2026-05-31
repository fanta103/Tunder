import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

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

export async function POST(request: Request) {
  try {
    const authHeader = request.headers.get('Authorization');
    const token = authHeader?.replace('Bearer ', '');
    if (token !== process.env.ADMIN_SECRET) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const reel = await db.reel.create({
      data: {
        title: body.title || '',
        type: body.type || 'video',
        url: body.url,
        poster: body.poster || null,
        order: body.order ?? 0,
      },
    });
    return NextResponse.json(reel);
  } catch (error) {
    console.error('Error creating reel:', error);
    return NextResponse.json({ error: 'Failed to create reel' }, { status: 500 });
  }
}
