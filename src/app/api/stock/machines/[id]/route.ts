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

    const machine = await db.machine.findUnique({
      where: { id: numericId },
      include: { maintenances: { orderBy: { date: 'desc' } } },
    });

    if (!machine) {
      return NextResponse.json({ error: 'Machine not found' }, { status: 404 });
    }

    return NextResponse.json(machine);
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
    const { name, model, purchaseDate, purchasePrice, totalHours, hourlyRate, status, maintenanceNotes } = body;

    const data: Record<string, unknown> = {};
    if (name !== undefined) data.name = name.trim();
    if (model !== undefined) data.model = model;
    if (purchaseDate !== undefined) data.purchaseDate = new Date(purchaseDate);
    if (totalHours !== undefined) data.totalHours = totalHours;
    if (status !== undefined) data.status = status;
    if (maintenanceNotes !== undefined) data.maintenanceNotes = maintenanceNotes || null;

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

    return NextResponse.json(machine);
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
