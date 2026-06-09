import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const gadgets = await db.gadgetItem.findMany({
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ data: gadgets });
  } catch (error) {
    console.error('Error fetching gadgets:', error);
    return NextResponse.json({ error: 'Failed to fetch gadgets' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, category, quantity, minQuantity, costPerUnit, supplier } = body;

    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return NextResponse.json({ error: 'name is required' }, { status: 400 });
    }

    const gadget = await db.gadgetItem.create({
      data: {
        name: name.trim(),
        category: category || 'gadget',
        quantity: typeof quantity === 'number' ? quantity : 0,
        minQuantity: typeof minQuantity === 'number' ? minQuantity : 10,
        costPerUnit: typeof costPerUnit === 'number' ? costPerUnit : 0,
        supplier: supplier || '',
      },
    });

    return NextResponse.json({ data: gadget }, { status: 201 });
  } catch (error) {
    console.error('Error creating gadget:', error);
    return NextResponse.json({ error: 'Failed to create gadget' }, { status: 400 });
  }
}
