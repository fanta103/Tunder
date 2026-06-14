import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// Map a Prisma Filament object to the client-expected format
function mapFilament(f: Awaited<ReturnType<typeof db.filament.findFirst>>) {
  if (!f) return null;
  return {
    id: f.id,
    type: f.type,
    color: f.color,
    colorHex: f.colorHex,
    totalWeightG: f.weightTotal,
    remainingWeightG: f.weightRemaining,
    costDinars: f.price / 1000,
    supplier: f.supplier || '',
    purchaseDate: f.purchaseDate.toISOString(),
    isActive: f.isActive,
    alertThreshold: f.alertThreshold,
    brand: f.brand,
    createdAt: f.createdAt.toISOString(),
    updatedAt: f.updatedAt.toISOString(),
  };
}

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

    return NextResponse.json(mapFilament(filament));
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

    // Accept both client field names and Prisma field names
    const weightTotal = body.totalWeightG ?? body.weightTotal;
    const weightRemaining = body.remainingWeightG ?? body.weightRemaining;
    const price = body.costDinars ?? body.price; // Client sends TND

    // Build update data
    const data: Record<string, unknown> = {};
    if (body.color !== undefined) data.color = body.color.trim();
    if (body.colorHex !== undefined) data.colorHex = body.colorHex;
    if (body.type !== undefined) data.type = body.type;
    if (body.brand !== undefined) data.brand = body.brand;
    if (weightTotal !== undefined) data.weightTotal = weightTotal;
    if (weightRemaining !== undefined) data.weightRemaining = weightRemaining;
    if (body.supplier !== undefined) data.supplier = body.supplier || null;
    if (body.purchaseDate !== undefined) data.purchaseDate = new Date(body.purchaseDate);
    if (body.alertThreshold !== undefined) data.alertThreshold = body.alertThreshold;
    if (body.isActive !== undefined) data.isActive = body.isActive;

    // Price comes from UI in TND, convert to millimes for storage
    if (price !== undefined) {
      data.price = Math.round(price * 1000);
    }

    const filament = await db.filament.update({
      where: { id: numericId },
      data,
    });

    return NextResponse.json(mapFilament(filament));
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
