import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

interface GadgetCostItem {
  name: string;
  quantity: number;
  costPerUnit: number;
}

/**
 * Calculate totalCost and profitMargin for a product cost entry.
 * All monetary values in the DB are in millimes; the client sends TND.
 */
async function calculateCosts(data: {
  filamentType: string;
  filamentGrams: number;
  printTimeMin: number;
  packagingCost: number; // TND
  gadgetCostsJson: string;
  electricityCost: number; // TND
  sellingPrice: number; // TND
  machineId?: number;
}) {
  // 1. Filament cost: average cost per kg of that filament type
  const filamentsOfType = await db.filament.findMany({
    where: { type: data.filamentType, isActive: true },
  });

  let filamentCost = 0;
  if (filamentsOfType.length > 0) {
    const totalCostPerKg = filamentsOfType.reduce((sum, f) => {
      const costPerKg = (f.price / 1000 / f.weightTotal) * 1000; // millimes→TND, then per kg
      return sum + costPerKg;
    }, 0);
    const avgCostPerKg = totalCostPerKg / filamentsOfType.length;
    filamentCost = (data.filamentGrams / 1000) * avgCostPerKg;
  }

  // 2. Gadget cost: sum of all items in gadgetCostsJson
  let gadgetCost = 0;
  try {
    const gadgetItems: GadgetCostItem[] = JSON.parse(data.gadgetCostsJson || '[]');
    gadgetCost = gadgetItems.reduce((sum, item) => sum + (item.quantity * item.costPerUnit), 0);
  } catch {
    gadgetCost = 0;
  }

  // 3. Machine depreciation
  let machineDepreciation = 0;
  if (data.machineId) {
    const machine = await db.machine.findUnique({
      where: { id: data.machineId },
    });
    if (machine) {
      const hourlyRateTND = machine.hourlyRate / 1000; // millimes → TND
      machineDepreciation = (data.printTimeMin / 60) * hourlyRateTND;
    }
  }

  // 4. Total cost (all in TND)
  const totalCost = filamentCost + data.electricityCost + data.packagingCost + gadgetCost + machineDepreciation;

  // 5. Profit margin
  const profitMargin = data.sellingPrice > 0
    ? ((data.sellingPrice - totalCost) / data.sellingPrice) * 100
    : 0;

  return { totalCost, profitMargin, gadgetCost };
}

// Map a Prisma ProductCost object to the client-expected format
function mapProductCost(c: Awaited<ReturnType<typeof db.productCost.findFirst>>) {
  if (!c) return null;
  return {
    id: c.id,
    productName: c.productName,
    filamentType: c.filamentType,
    filamentGrams: c.filamentGrams,
    printTimeMin: c.printTimeMin,
    packagingCost: c.packagingCost / 1000, // millimes → TND
    gadgetCostsJson: c.gadgetCostsJson,
    electricityCost: c.electricityCost / 1000, // millimes → TND
    totalCost: c.totalCost / 1000, // millimes → TND
    sellingPrice: c.sellingPrice / 1000, // millimes → TND
    profitMargin: c.profitMargin,
    notes: c.notes || '',
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
  };
}

export async function GET() {
  try {
    const costs = await db.productCost.findMany({
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ data: costs.map(mapProductCost) });
  } catch (error) {
    console.error('Error fetching product costs:', error);
    return NextResponse.json({ error: 'Failed to fetch product costs' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      productName,
      filamentType,
      filamentGrams,
      printTimeMin,
      packagingCost,
      gadgetCostsJson,
      electricityCost,
      sellingPrice,
      machineId,
      notes,
    } = body;

    if (!productName || typeof productName !== 'string' || productName.trim().length === 0) {
      return NextResponse.json({ error: 'productName is required' }, { status: 400 });
    }
    if (typeof sellingPrice !== 'number' || sellingPrice < 0) {
      return NextResponse.json({ error: 'sellingPrice must be a non-negative number' }, { status: 400 });
    }

    const gadgetCostsStr = typeof gadgetCostsJson === 'string'
      ? gadgetCostsJson
      : JSON.stringify(gadgetCostsJson || []);

    const { totalCost, profitMargin, gadgetCost } = await calculateCosts({
      filamentType: filamentType || 'PLA',
      filamentGrams: filamentGrams || 0,
      printTimeMin: printTimeMin || 0,
      packagingCost: packagingCost || 0,
      gadgetCostsJson: gadgetCostsStr,
      electricityCost: electricityCost || 0,
      sellingPrice,
      machineId,
    });

    // Store all monetary values in millimes
    const productCost = await db.productCost.create({
      data: {
        productName: productName.trim(),
        filamentType: filamentType || 'PLA',
        filamentGrams: filamentGrams || 0,
        printTimeMin: printTimeMin || 0,
        packagingCost: Math.round((packagingCost || 0) * 1000),
        gadgetCostsJson: gadgetCostsStr,
        gadgetCost: Math.round(gadgetCost * 1000),
        electricityCost: Math.round((electricityCost || 0) * 1000),
        totalCost: Math.round(totalCost * 1000),
        sellingPrice: Math.round(sellingPrice * 1000),
        profitMargin,
        notes: notes || '',
      },
    });

    return NextResponse.json({ data: mapProductCost(productCost) }, { status: 201 });
  } catch (error) {
    console.error('Error creating product cost:', error);
    return NextResponse.json({ error: 'Failed to create product cost' }, { status: 400 });
  }
}
