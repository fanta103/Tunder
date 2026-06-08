import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const activeOnly = searchParams.get('active');

    const where = activeOnly === 'true' ? { isActive: true } : {};

    const filaments = await db.filament.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(filaments);
  } catch (error) {
    console.error('Error fetching filaments:', error);
    return NextResponse.json({ error: 'Failed to fetch filaments' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { color, colorHex, type, brand, weightTotal, weightRemaining, price, supplier, purchaseDate, alertThreshold, isActive } = body;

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

    // Price comes from UI in TND, convert to millimes
    const priceMillimes = Math.round(price * 1000);

    const filament = await db.filament.create({
      data: {
        color: color.trim(),
        colorHex: colorHex || '#FFFFFF',
        type,
        brand: brand || '',
        weightTotal,
        weightRemaining,
        price: priceMillimes,
        supplier: supplier || null,
        purchaseDate: purchaseDate ? new Date(purchaseDate) : new Date(),
        alertThreshold: alertThreshold ?? 100,
        isActive: isActive ?? true,
      },
    });

    return NextResponse.json(filament, { status: 201 });
  } catch (error) {
    console.error('Error creating filament:', error);
    return NextResponse.json({ error: 'Failed to create filament' }, { status: 400 });
  }
}
