import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const productCosts = await db.productCost.findMany({
      orderBy: { createdAt: 'desc' },
    });

    // Enrich with product name, filament color, machine name
    const enriched = await Promise.all(
      productCosts.map(async (pc) => {
        const [product, filament, machine] = await Promise.all([
          db.product.findUnique({ where: { id: pc.productId }, select: { id: true, name: true } }),
          pc.filamentId ? db.filament.findUnique({ where: { id: pc.filamentId }, select: { id: true, color: true, colorHex: true } }) : null,
          pc.machineId ? db.machine.findUnique({ where: { id: pc.machineId }, select: { id: true, name: true } }) : null,
        ]);

        return {
          ...pc,
          productName: product?.name || 'Unknown Product',
          filamentColor: filament?.color || null,
          filamentColorHex: filament?.colorHex || null,
          machineName: machine?.name || null,
        };
      })
    );

    return NextResponse.json(enriched);
  } catch (error) {
    console.error('Error fetching product costs:', error);
    return NextResponse.json({ error: 'Failed to fetch product costs' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { productId, filamentWeight, filamentId, printTime, machineId, packagingCost, gadgetCost, electricityCost, marginPercent, notes } = body;

    if (!productId || typeof productId !== 'number') {
      return NextResponse.json({ error: 'productId is required' }, { status: 400 });
    }

    // Verify product exists
    const product = await db.product.findUnique({ where: { id: productId } });
    if (!product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    // Convert TND costs to millimes
    const packagingCostMillimes = packagingCost !== undefined ? Math.round(packagingCost * 1000) : 0;
    const gadgetCostMillimes = gadgetCost !== undefined ? Math.round(gadgetCost * 1000) : 0;
    const electricityCostMillimes = electricityCost !== undefined ? Math.round(electricityCost * 1000) : 0;

    const filamentWeightVal = filamentWeight ?? 0;
    const printTimeVal = printTime ?? 0;
    const marginPercentVal = marginPercent ?? 50;

    // Auto-calculate filament cost
    let filamentCost = 0;
    if (filamentId) {
      const filament = await db.filament.findUnique({ where: { id: filamentId } });
      if (filament && filament.weightTotal > 0) {
        // filamentCost = (filamentWeight / filament.weightTotal) * filament.price
        // Both filament.price (millimes) and weightTotal (grams) are in DB units
        filamentCost = Math.round((filamentWeightVal / filament.weightTotal) * filament.price);
      }
    }

    // Auto-calculate machine cost
    let machineCost = 0;
    if (machineId) {
      const machine = await db.machine.findUnique({ where: { id: machineId } });
      if (machine) {
        // machineCost = printTime * machine.hourlyRate
        // Both printTime (hours) and hourlyRate (millimes per hour) are in DB units
        machineCost = Math.round(printTimeVal * machine.hourlyRate);
      }
    }

    // totalCost = filamentCost + machineCost + packagingCost + gadgetCost + electricityCost
    const totalCost = filamentCost + machineCost + packagingCostMillimes + gadgetCostMillimes + electricityCostMillimes;

    // suggestedPrice = totalCost * (1 + marginPercent / 100)
    const suggestedPrice = Math.round(totalCost * (1 + marginPercentVal / 100));

    const productCost = await db.productCost.create({
      data: {
        productId,
        filamentWeight: filamentWeightVal,
        filamentId: filamentId || null,
        printTime: printTimeVal,
        machineId: machineId || null,
        packagingCost: packagingCostMillimes,
        gadgetCost: gadgetCostMillimes,
        electricityCost: electricityCostMillimes,
        marginPercent: marginPercentVal,
        totalCost,
        suggestedPrice,
        notes: notes || null,
      },
    });

    return NextResponse.json({ ...productCost, filamentCost, machineCost }, { status: 201 });
  } catch (error) {
    console.error('Error creating product cost:', error);
    return NextResponse.json({ error: 'Failed to create product cost' }, { status: 400 });
  }
}
