import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const numericId = parseInt(id);
    if (isNaN(numericId)) {
      return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
    }

    const body = await request.json();
    const { status, quantity, priority, notes } = body;

    const data: Record<string, unknown> = {};
    if (status !== undefined) data.status = status;
    if (quantity !== undefined) data.quantity = quantity;
    if (priority !== undefined) data.priority = priority;
    if (notes !== undefined) data.notes = notes || null;

    const queueItem = await db.productionQueue.update({
      where: { id: numericId },
      data,
    });

    return NextResponse.json(queueItem);
  } catch (error) {
    console.error('Error updating production queue item:', error);
    return NextResponse.json({ error: 'Failed to update production queue item' }, { status: 400 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const numericId = parseInt(id);
    if (isNaN(numericId)) {
      return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
    }

    await db.productionQueue.delete({ where: { id: numericId } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting production queue item:', error);
    return NextResponse.json({ error: 'Failed to delete production queue item' }, { status: 400 });
  }
}
