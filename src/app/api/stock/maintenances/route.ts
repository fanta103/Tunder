import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const maintenances = await db.maintenance.findMany({
      orderBy: { date: 'desc' },
      include: {
        machine: { select: { id: true, name: true } },
      },
    });

    const result = maintenances.map((m) => ({
      ...m,
      machineName: m.machine.name,
    }));

    return NextResponse.json(result);
  } catch (error) {
    console.error('Error fetching maintenances:', error);
    return NextResponse.json({ error: 'Failed to fetch maintenances' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { machineId, type, description, cost, date } = body;

    if (!machineId || typeof machineId !== 'number') {
      return NextResponse.json({ error: 'machineId is required' }, { status: 400 });
    }
    if (!type || typeof type !== 'string') {
      return NextResponse.json({ error: 'type is required' }, { status: 400 });
    }
    if (!description || typeof description !== 'string') {
      return NextResponse.json({ error: 'description is required' }, { status: 400 });
    }

    // Verify machine exists
    const machine = await db.machine.findUnique({ where: { id: machineId } });
    if (!machine) {
      return NextResponse.json({ error: 'Machine not found' }, { status: 404 });
    }

    // cost comes from UI in TND, convert to millimes
    const costMillimes = cost !== undefined ? Math.round(cost * 1000) : 0;

    const maintenance = await db.maintenance.create({
      data: {
        machineId,
        type,
        description,
        cost: costMillimes,
        date: date ? new Date(date) : new Date(),
      },
      include: { machine: { select: { id: true, name: true } } },
    });

    return NextResponse.json({ ...maintenance, machineName: maintenance.machine.name }, { status: 201 });
  } catch (error) {
    console.error('Error creating maintenance:', error);
    return NextResponse.json({ error: 'Failed to create maintenance' }, { status: 400 });
  }
}
