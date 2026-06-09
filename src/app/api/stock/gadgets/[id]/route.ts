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
      return NextResponse.json({ error: 'Invalid gadget ID' }, { status: 400 });
    }

    const body = await request.json();
    const { name, category, quantity, minQuantity, costPerUnit, supplier } = body;

    const updateData: Record<string, unknown> = {};
    if (name !== undefined) updateData.name = name.trim();
    if (category !== undefined) updateData.category = category;
    if (quantity !== undefined) updateData.quantity = quantity;
    if (minQuantity !== undefined) updateData.minQuantity = minQuantity;
    if (costPerUnit !== undefined) updateData.costPerUnit = costPerUnit;
    if (supplier !== undefined) updateData.supplier = supplier;

    const gadget = await db.gadgetItem.update({
      where: { id: numericId },
      data: updateData,
    });

    return NextResponse.json({ data: gadget });
  } catch (error) {
    console.error('Error updating gadget:', error);
    return NextResponse.json({ error: 'Failed to update gadget' }, { status: 400 });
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
      return NextResponse.json({ error: 'Invalid gadget ID' }, { status: 400 });
    }

    await db.gadgetItem.delete({
      where: { id: numericId },
    });

    return NextResponse.json({ data: { deleted: true } });
  } catch (error) {
    console.error('Error deleting gadget:', error);
    return NextResponse.json({ error: 'Failed to delete gadget' }, { status: 400 });
  }
}
