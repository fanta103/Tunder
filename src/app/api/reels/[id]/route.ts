import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { isAdminAuthenticated } from '@/lib/session';

export async function PUT(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    // Admin authentication — check that ADMIN_SECRET is set AND token matches
    const adminSecret = process.env.ADMIN_SECRET || '';
    const authHeader = request.headers.get('Authorization');
    const cookieToken = request.cookies.get('stock_token')?.value;

    if (!isAdminAuthenticated(authHeader, cookieToken, adminSecret)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const numericId = parseInt(id);
    if (isNaN(numericId) || numericId < 1) {
      return NextResponse.json({ error: 'Invalid reel ID' }, { status: 400 });
    }

    const body = await request.json();

    // Validate fields
    if (body.url !== undefined && (typeof body.url !== 'string' || body.url.trim().length === 0)) {
      return NextResponse.json({ error: 'url cannot be empty' }, { status: 400 });
    }
    if (body.title !== undefined && typeof body.title === 'string' && body.title.length > 200) {
      return NextResponse.json({ error: 'title is too long' }, { status: 400 });
    }

    const reel = await db.reel.update({
      where: { id: numericId },
      data: {
        title: body.title,
        url: body.url,
        type: body.type,
        poster: body.poster,
        order: body.order,
      },
    });
    return NextResponse.json(reel);
  } catch (error) {
    console.error('Error updating reel:', error);
    return NextResponse.json({ error: 'Failed to update reel' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  try {
    // Admin authentication — check that ADMIN_SECRET is set AND token matches
    const adminSecret = process.env.ADMIN_SECRET || '';
    const authHeader = request.headers.get('Authorization');
    const cookieToken = request.cookies.get('stock_token')?.value;

    if (!isAdminAuthenticated(authHeader, cookieToken, adminSecret)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const numericId = parseInt(id);
    if (isNaN(numericId) || numericId < 1) {
      return NextResponse.json({ error: 'Invalid reel ID' }, { status: 400 });
    }

    await db.reel.delete({
      where: { id: numericId },
    });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting reel:', error);
    return NextResponse.json({ error: 'Failed to delete reel' }, { status: 500 });
  }
}
