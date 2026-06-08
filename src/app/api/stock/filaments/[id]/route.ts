import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const numericId = parseInt(id);
    if (isNaN(numericId)) {
      return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
    }

    const filament = await db.filament.findUnique({ where: { id: numericId } });
    if (!filament) {
      return NextResponse.json({ error: 'Filament not found' }, { status: 404 });
    }

    return NextResponse.json(filament);
  } catch (error) {
    console.error('Error fetching filament:', error);
    return NextResponse.json({ error: 'Failed to fetch filament' }, { status: 500 });
  }
}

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
    const { color, colorHex, type, brand, weightTotal, weightRemaining, price, supplier, purchaseDate, alertThreshold, isActive } = body;

    // Build update data
    const data: Record<string, unknown> = {};
    if (color !== undefined) data.color = color.trim();
    if (colorHex !== undefined) data.colorHex = colorHex;
    if (type !== undefined) data.type = type;
    if (brand !== undefined) data.brand = brand;
    if (weightTotal !== undefined) data.weightTotal = weightTotal;
    if (weightRemaining !== undefined) data.weightRemaining = weightRemaining;
    if (supplier !== undefined) data.supplier = supplier || null;
    if (purchaseDate !== undefined) data.purchaseDate = new Date(purchaseDate);
    if (alertThreshold !== undefined) data.alertThreshold = alertThreshold;
    if (isActive !== undefined) data.isActive = isActive;

    // Price comes from UI in TND, convert to millimes
    if (price !== undefined) {
      data.price = Math.round(price * 1000);
    }

    const filament = await db.filament.update({
      where: { id: numericId },
      data,
    });

    return NextResponse.json(filament);
  } catch (error) {
    console.error('Error updating filament:', error);
    return NextResponse.json({ error: 'Failed to update filament' }, { status: 400 });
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

    await db.filament.delete({ where: { id: numericId } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting filament:', error);
    return NextResponse.json({ error: 'Failed to delete filament' }, { status: 400 });
  }
}
