import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const machines = await db.machine.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        _count: { select: { maintenances: true } },
      },
    });

    const result = machines.map((m) => ({
      ...m,
      maintenanceCount: m._count.maintenances,
      _count: undefined,
    }));

    return NextResponse.json(result);
  } catch (error) {
    console.error('Error fetching machines:', error);
    return NextResponse.json({ error: 'Failed to fetch machines' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, model, purchaseDate, purchasePrice, totalHours, hourlyRate, status, maintenanceNotes } = body;

    if (!name || typeof name !== 'string') {
      return NextResponse.json({ error: 'name is required' }, { status: 400 });
    }

    // purchasePrice and hourlyRate come from UI in TND, convert to millimes
    const purchasePriceMillimes = purchasePrice !== undefined ? Math.round(purchasePrice * 1000) : 0;
    const hourlyRateMillimes = hourlyRate !== undefined ? Math.round(hourlyRate * 1000) : 400;

    const machine = await db.machine.create({
      data: {
        name: name.trim(),
        model: model || '',
        purchaseDate: purchaseDate ? new Date(purchaseDate) : new Date(),
        purchasePrice: purchasePriceMillimes,
        totalHours: totalHours ?? 0,
        hourlyRate: hourlyRateMillimes,
        status: status || 'active',
        maintenanceNotes: maintenanceNotes || null,
      },
    });

    return NextResponse.json(machine, { status: 201 });
  } catch (error) {
    console.error('Error creating machine:', error);
    return NextResponse.json({ error: 'Failed to create machine' }, { status: 400 });
  }
}
