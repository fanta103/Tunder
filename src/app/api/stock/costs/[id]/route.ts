import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

interface GadgetCostItem {
  name: string;
  quantity: number;
  costPerUnit: number;
}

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
  const filamentsOfType = await db.filament.findMany({
    where: { type: data.filamentType, isActive: true },
  });

  let filamentCost = 0;
  if (filamentsOfType.length > 0) {
    const totalCostPerKg = filamentsOfType.reduce((sum, f) => {
      const costPerKg = (f.price / 1000 / f.weightTotal) * 1000;
      return sum + costPerKg;
    }, 0);
    const avgCostPerKg = totalCostPerKg / filamentsOfType.length;
    filamentCost = (data.filamentGrams / 1000) * avgCostPerKg;
  }

  let gadgetCost = 0;
  try {
    const gadgetItems: GadgetCostItem[] = JSON.parse(data.gadgetCostsJson || '[]');
    gadgetCost = gadgetItems.reduce((sum, item) => sum + (item.quantity * item.costPerUnit), 0);
  } catch {
    gadgetCost = 0;
  }

  let machineDepreciation = 0;
  if (data.machineId) {
    const machine = await db.machine.findUnique({
      where: { id: data.machineId },
    });
    if (machine) {
      const hourlyRateTND = machine.hourlyRate / 1000;
      machineDepreciation = (data.printTimeMin / 60) * hourlyRateTND;
    }
  }

  const totalCost = filamentCost + data.electricityCost + data.packagingCost + gadgetCost + machineDepreciation;
  const profitMargin = data.sellingPrice > 0
    ? ((data.sellingPrice - totalCost) / data.sellingPrice) * 100
    : 0;

  return { totalCost, profitMargin, gadgetCost };
}

function mapProductCost(c: Awaited<ReturnType<typeof db.productCost.findFirst>>) {
  if (!c) return null;
  return {
    id: c.id,
    productName: c.productName,
    filamentType: c.filamentType,
    filamentGrams: c.filamentGrams,
    printTimeMin: c.printTimeMin,
    packagingCost: c.packagingCost / 1000,
    gadgetCostsJson: c.gadgetCostsJson,
    electricityCost: c.electricityCost / 1000,
    totalCost: c.totalCost / 1000,
    sellingPrice: c.sellingPrice / 1000,
    profitMargin: c.profitMargin,
    notes: c.notes || '',
    createdAt: c.createdAt.toISOString(),
    updatedAt: c.updatedAt.toISOString(),
  };
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const numericId = parseInt(id);
    if (isNaN(numericId) || numericId < 1) {
      return NextResponse.json({ error: 'Invalid product cost ID' }, { status: 400 });
    }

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

    // Fetch existing record to merge with updates for cost recalculation
    const existing = await db.productCost.findUnique({
      where: { id: numericId },
    });

    if (!existing) {
      return NextResponse.json({ error: 'Product cost not found' }, { status: 404 });
    }

    const mergedFilamentType = filamentType ?? existing.filamentType;
    const mergedFilamentGrams = filamentGrams ?? existing.filamentGrams;
    const mergedPrintTimeMin = printTimeMin ?? existing.printTimeMin;
    const mergedPackagingCost = packagingCost ?? existing.packagingCost / 1000;
    const mergedGadgetCostsJson = gadgetCostsJson
      ? (typeof gadgetCostsJson === 'string' ? gadgetCostsJson : JSON.stringify(gadgetCostsJson))
      : existing.gadgetCostsJson;
    const mergedElectricityCost = electricityCost ?? existing.electricityCost / 1000;
    const mergedSellingPrice = sellingPrice ?? existing.sellingPrice / 1000;

    const { totalCost, profitMargin, gadgetCost } = await calculateCosts({
      filamentType: mergedFilamentType,
      filamentGrams: mergedFilamentGrams,
      printTimeMin: mergedPrintTimeMin,
      packagingCost: mergedPackagingCost,
      gadgetCostsJson: mergedGadgetCostsJson,
      electricityCost: mergedElectricityCost,
      sellingPrice: mergedSellingPrice,
      machineId,
    });

    const updateData: Record<string, unknown> = {};
    if (productName !== undefined) updateData.productName = productName.trim();
    if (filamentType !== undefined) updateData.filamentType = filamentType;
    if (filamentGrams !== undefined) updateData.filamentGrams = filamentGrams;
    if (printTimeMin !== undefined) updateData.printTimeMin = printTimeMin;
    if (packagingCost !== undefined) updateData.packagingCost = Math.round(packagingCost * 1000);
    if (gadgetCostsJson !== undefined) {
      updateData.gadgetCostsJson = typeof gadgetCostsJson === 'string'
        ? gadgetCostsJson
        : JSON.stringify(gadgetCostsJson);
    }
    if (electricityCost !== undefined) updateData.electricityCost = Math.round(electricityCost * 1000);
    if (sellingPrice !== undefined) updateData.sellingPrice = Math.round(sellingPrice * 1000);
    if (notes !== undefined) updateData.notes = notes;

    updateData.totalCost = Math.round(totalCost * 1000);
    updateData.profitMargin = profitMargin;
    updateData.gadgetCost = Math.round(gadgetCost * 1000);

    const productCost = await db.productCost.update({
      where: { id: numericId },
      data: updateData,
    });

    return NextResponse.json({ data: mapProductCost(productCost) });
  } catch (error) {
    console.error('Error updating product cost:', error);
    return NextResponse.json({ error: 'Failed to update product cost' }, { status: 400 });
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const numericId = parseInt(id);
    if (isNaN(numericId) || numericId < 1) {
      return NextResponse.json({ error: 'Invalid product cost ID' }, { status: 400 });
    }

    await db.productCost.delete({
      where: { id: numericId },
    });

    return NextResponse.json({ data: { deleted: true } });
  } catch (error) {
    console.error('Error deleting product cost:', error);
    return NextResponse.json({ error: 'Failed to delete product cost' }, { status: 400 });
  }
}
