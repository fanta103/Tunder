import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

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
    const { machineId, type, description, cost, date } = body;

    const data: Record<string, unknown> = {};
    if (machineId !== undefined) data.machineId = machineId;
    if (type !== undefined) data.type = type;
    if (description !== undefined) data.description = description;
    if (date !== undefined) data.date = new Date(date);

    // cost comes from UI in TND, convert to millimes
    if (cost !== undefined) {
      data.cost = Math.round(cost * 1000);
    }

    const maintenance = await db.maintenance.update({
      where: { id: numericId },
      data,
      include: { machine: { select: { id: true, name: true } } },
    });

    return NextResponse.json({ ...maintenance, machineName: maintenance.machine.name });
  } catch (error) {
    console.error('Error updating maintenance:', error);
    return NextResponse.json({ error: 'Failed to update maintenance' }, { status: 400 });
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

    await db.maintenance.delete({ where: { id: numericId } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting maintenance:', error);
    return NextResponse.json({ error: 'Failed to delete maintenance' }, { status: 400 });
  }
}
