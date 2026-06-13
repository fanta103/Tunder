import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const numericId = parseInt(id);
    if (isNaN(numericId) || numericId < 1) {
      return NextResponse.json({ error: 'Invalid revenue entry ID' }, { status: 400 });
    }

    const body = await request.json();
    const { source, orderId, description, amount, date } = body;

    const updateData: Record<string, unknown> = {};
    if (source !== undefined) updateData.source = source;
    if (orderId !== undefined) updateData.orderId = orderId;
    if (description !== undefined) updateData.description = description;
    if (amount !== undefined) updateData.amount = amount;
    if (date !== undefined) updateData.date = new Date(date);

    const revenueEntry = await db.revenueEntry.update({
      where: { id: numericId },
      data: updateData,
    });

    return NextResponse.json({ data: revenueEntry });
  } catch (error) {
    console.error('Error updating revenue entry:', error);
    return NextResponse.json({ error: 'Failed to update revenue entry' }, { status: 400 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const numericId = parseInt(id);
    if (isNaN(numericId) || numericId < 1) {
      return NextResponse.json({ error: 'Invalid revenue entry ID' }, { status: 400 });
    }

    await db.revenueEntry.delete({
      where: { id: numericId },
    });

    return NextResponse.json({ data: { deleted: true } });
  } catch (error) {
    console.error('Error deleting revenue entry:', error);
    return NextResponse.json({ error: 'Failed to delete revenue entry' }, { status: 400 });
  }
}
