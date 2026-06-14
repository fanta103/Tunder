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
    totalWeightG: f.weightTotal,          // Prisma: weightTotal → Client: totalWeightG
    remainingWeightG: f.weightRemaining,   // Prisma: weightRemaining → Client: remainingWeightG
    costDinars: f.price / 1000,            // Prisma: price (millimes) → Client: costDinars (TND)
    supplier: f.supplier || '',
    purchaseDate: f.purchaseDate.toISOString(),
    isActive: f.isActive,
    alertThreshold: f.alertThreshold,
    brand: f.brand,
    createdAt: f.createdAt.toISOString(),
    updatedAt: f.updatedAt.toISOString(),
  };
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const activeOnly = searchParams.get('active');

    const where = activeOnly === 'true' ? { isActive: true } : {};

    const filaments = await db.filament.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(filaments.map(mapFilament));
  } catch (error) {
    console.error('Error fetching filaments:', error);
    return NextResponse.json({ error: 'Failed to fetch filaments' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Accept both client field names and Prisma field names
    const color = body.color;
    const colorHex = body.colorHex || '#FFFFFF';
    const type = body.type;
    const weightTotal = body.totalWeightG ?? body.weightTotal;
    const weightRemaining = body.remainingWeightG ?? body.weightRemaining;
    const price = body.costDinars ?? body.price; // Client sends TND, Prisma stores millimes
    const supplier = body.supplier;
    const purchaseDate = body.purchaseDate;
    const alertThreshold = body.alertThreshold;
    const isActive = body.isActive;

    if (!color || typeof color !== 'string') {
      return NextResponse.json({ error: 'color is required' }, { status: 400 });
    }
    if (!type || typeof type !== 'string') {
      return NextResponse.json({ error: 'type is required' }, { status: 400 });
    }
    if (weightTotal === undefined || typeof weightTotal !== 'number' || weightTotal <= 0) {
      return NextResponse.json({ error: 'weightTotal must be a positive number' }, { status: 400 });
    }
    if (weightRemaining === undefined || typeof weightRemaining !== 'number' || weightRemaining < 0) {
      return NextResponse.json({ error: 'weightRemaining must be 0 or greater' }, { status: 400 });
    }
    if (price === undefined || typeof price !== 'number' || price < 0) {
      return NextResponse.json({ error: 'price must be 0 or greater' }, { status: 400 });
    }

    // Price comes from UI in TND, convert to millimes for storage
    const priceMillimes = Math.round(price * 1000);

    const filament = await db.filament.create({
      data: {
        color: color.trim(),
        colorHex,
        type,
        brand: body.brand || '',
        weightTotal,
        weightRemaining,
        price: priceMillimes,
        supplier: supplier || null,
        purchaseDate: purchaseDate ? new Date(purchaseDate) : new Date(),
        alertThreshold: alertThreshold ?? 100,
        isActive: isActive ?? true,
      },
    });

    return NextResponse.json(mapFilament(filament), { status: 201 });
  } catch (error) {
    console.error('Error creating filament:', error);
    return NextResponse.json({ error: 'Failed to create filament' }, { status: 400 });
  }
}
