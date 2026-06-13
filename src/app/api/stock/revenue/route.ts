import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const from = searchParams.get('from');
    const to = searchParams.get('to');

    const where: Record<string, unknown> = {};

    if (from || to) {
      const dateFilter: Record<string, Date> = {};
      if (from) dateFilter.gte = new Date(from);
      if (to) dateFilter.lte = new Date(to);
      where.date = dateFilter;
    }

    const revenueEntries = await db.revenueEntry.findMany({
      where,
      orderBy: { date: 'desc' },
    });

    return NextResponse.json({ data: revenueEntries });
  } catch (error) {
    console.error('Error fetching revenue entries:', error);
    return NextResponse.json({ error: 'Failed to fetch revenue entries' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { source, orderId, description, amount, date } = body;

    if (typeof amount !== 'number' || amount <= 0) {
      return NextResponse.json({ error: 'amount must be a positive number' }, { status: 400 });
    }

    const revenueEntry = await db.revenueEntry.create({
      data: {
        source: source || 'other',
        orderId: orderId ?? null,
        description: description || '',
        amount,
        date: date ? new Date(date) : new Date(),
      },
    });

    return NextResponse.json({ data: revenueEntry }, { status: 201 });
  } catch (error) {
    console.error('Error creating revenue entry:', error);
    return NextResponse.json({ error: 'Failed to create revenue entry' }, { status: 400 });
  }
}
