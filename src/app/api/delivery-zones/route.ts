import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const deliveryZones = await db.deliveryZone.findMany({
      orderBy: { order: 'asc' },
    });
    return NextResponse.json(deliveryZones);
  } catch (error) {
    console.error('Error fetching delivery zones:', error);
    return NextResponse.json({ error: 'Failed to fetch delivery zones' }, { status: 500 });
  }
}
