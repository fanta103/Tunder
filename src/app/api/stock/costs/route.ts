import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

interface GadgetCostItem {
  name: string;
  quantity: number;
  costPerUnit: number;
}

/**
 * Calculate totalCost and profitMargin for a product cost entry.
 * - filamentCost = (filamentGrams / 1000) * (avg cost per kg of that filament type)
 * - gadgetCost = sum of all items in gadgetCostsJson
 * - machineDepreciation = (printTimeMin / 60) * hourlyDepreciation of the machine
 * - totalCost = filamentCost + electricityCost + packagingCost + gadgetCost + machineDepreciation
 * - profitMargin = ((sellingPrice - totalCost) / sellingPrice) * 100
 */
async function calculateCosts(data: {
  filamentType: string;
  filamentGrams: number;
  printTimeMin: number;
  packagingCost: number;
  gadgetCostsJson: string;
  electricityCost: number;
  sellingPrice: number;
  machineId?: number;
}) {
  // 1. Filament cost: average cost per kg of that filament type
  const filamentsOfType = await db.filamentSpool.findMany({
    where: { type: data.filamentType },
  });

  let filamentCost = 0;
  if (filamentsOfType.length > 0) {
    const totalCostPerKg = filamentsOfType.reduce((sum, f) => {
      const costPerKg = (f.costDinars / f.totalWeightG) * 1000;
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
      machineDepreciation = (data.printTimeMin / 60) * machine.hourlyDepreciation;
    }
  }

  // 4. Total cost
  const totalCost = filamentCost + data.electricityCost + data.packagingCost + gadgetCost + machineDepreciation;

  // 5. Profit margin
  const profitMargin = data.sellingPrice > 0
    ? ((data.sellingPrice - totalCost) / data.sellingPrice) * 100
    : 0;

  return { totalCost, profitMargin };
}

export async function GET() {
  try {
    const costs = await db.productCost.findMany({
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json({ data: costs });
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

    const { totalCost, profitMargin } = await calculateCosts({
      filamentType: filamentType || 'PLA',
      filamentGrams: filamentGrams || 0,
      printTimeMin: printTimeMin || 0,
      packagingCost: packagingCost || 0,
      gadgetCostsJson: gadgetCostsStr,
      electricityCost: electricityCost || 0,
      sellingPrice,
      machineId,
    });

    const productCost = await db.productCost.create({
      data: {
        productName: productName.trim(),
        filamentType: filamentType || 'PLA',
        filamentGrams: filamentGrams || 0,
        printTimeMin: printTimeMin || 0,
        packagingCost: packagingCost || 0,
        gadgetCostsJson: gadgetCostsStr,
        electricityCost: electricityCost || 0,
        totalCost,
        sellingPrice,
        profitMargin,
        notes: notes || '',
      },
    });

    return NextResponse.json({ data: productCost }, { status: 201 });
  } catch (error) {
    console.error('Error creating product cost:', error);
    return NextResponse.json({ error: 'Failed to create product cost' }, { status: 400 });
  }
}
