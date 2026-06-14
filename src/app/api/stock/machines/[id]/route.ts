import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

// Map a Prisma Machine object to the client-expected format
function mapMachine(m: Awaited<ReturnType<typeof db.machine.findFirst>>) {
  if (!m) return null;
  const purchasePriceTND = m.purchasePrice / 1000;
  return {
    id: m.id,
    name: m.name,
    model: m.model,
    totalCostDinars: purchasePriceTND,
    paidAmountDinars: purchasePriceTND,
    purchaseDate: m.purchaseDate.toISOString(),
    estimatedLifeHours: 10000,
    totalUsageHours: m.totalHours,
    hourlyDepreciation: m.hourlyRate / 1000,
    status: m.status,
    maintenanceNotes: m.maintenanceNotes,
    paidPercentage: 100,
    createdAt: m.createdAt.toISOString(),
    updatedAt: m.updatedAt.toISOString(),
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

    const machine = await db.machine.findUnique({
      where: { id: numericId },
      include: { maintenances: { orderBy: { date: 'desc' } } },
    });

    if (!machine) {
      return NextResponse.json({ error: 'Machine not found' }, { status: 404 });
    }

    return NextResponse.json({
      ...mapMachine(machine),
      maintenances: machine.maintenances,
    });
  } catch (error) {
    console.error('Error fetching machine:', error);
    return NextResponse.json({ error: 'Failed to fetch machine' }, { status: 500 });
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
    const purchasePrice = body.totalCostDinars ?? body.purchasePrice;
    const hourlyRate = body.hourlyDepreciation ?? body.hourlyRate;
    const totalHours = body.totalUsageHours ?? body.totalHours;

    const data: Record<string, unknown> = {};
    if (body.name !== undefined) data.name = body.name.trim();
    if (body.model !== undefined) data.model = body.model;
    if (body.purchaseDate !== undefined) data.purchaseDate = new Date(body.purchaseDate);
    if (totalHours !== undefined) data.totalHours = totalHours;
    if (body.status !== undefined) data.status = body.status;
    if (body.maintenanceNotes !== undefined) data.maintenanceNotes = body.maintenanceNotes || null;

    // purchasePrice and hourlyRate come from UI in TND, convert to millimes
    if (purchasePrice !== undefined) {
      data.purchasePrice = Math.round(purchasePrice * 1000);
    }
    if (hourlyRate !== undefined) {
      data.hourlyRate = Math.round(hourlyRate * 1000);
    }

    const machine = await db.machine.update({
      where: { id: numericId },
      data,
    });

    return NextResponse.json(mapMachine(machine));
  } catch (error) {
    console.error('Error updating machine:', error);
    return NextResponse.json({ error: 'Failed to update machine' }, { status: 400 });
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

    await db.machine.delete({ where: { id: numericId } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting machine:', error);
    return NextResponse.json({ error: 'Failed to delete machine' }, { status: 400 });
  }
}
