import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// Map a Prisma Machine object to the client-expected format
function mapMachine(m: Awaited<ReturnType<typeof db.machine.findFirst>> & { maintenanceCount?: number }) {
  if (!m) return null;
  const purchasePriceTND = m.purchasePrice / 1000;
  return {
    id: m.id,
    name: m.name,
    model: m.model,
    totalCostDinars: purchasePriceTND,
    paidAmountDinars: purchasePriceTND, // No separate paid tracking — assume fully paid
    purchaseDate: m.purchaseDate.toISOString(),
    estimatedLifeHours: 10000, // Default estimate
    totalUsageHours: m.totalHours,
    hourlyDepreciation: m.hourlyRate / 1000, // millimes → TND
    status: m.status,
    maintenanceNotes: m.maintenanceNotes,
    maintenanceCount: (m as { maintenanceCount?: number }).maintenanceCount,
    paidPercentage: 100, // Fully paid by default
    createdAt: m.createdAt.toISOString(),
    updatedAt: m.updatedAt.toISOString(),
  };
}

export async function GET() {
  try {
    const machines = await db.machine.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        _count: { select: { maintenances: true } },
      },
    });

    const result = machines.map((m) => mapMachine({
      ...m,
      maintenanceCount: m._count.maintenances,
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

    return NextResponse.json(mapMachine(machine), { status: 201 });
  } catch (error) {
    console.error('Error creating machine:', error);
    return NextResponse.json({ error: 'Failed to create machine' }, { status: 400 });
  }
}
