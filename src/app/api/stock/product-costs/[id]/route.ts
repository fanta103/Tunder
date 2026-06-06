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
    const { productId, filamentWeight, filamentId, printTime, machineId, packagingCost, gadgetCost, electricityCost, marginPercent, notes } = body;

    // If productId changes, verify it exists
    if (productId !== undefined) {
      const product = await db.product.findUnique({ where: { id: productId } });
      if (!product) {
        return NextResponse.json({ error: 'Product not found' }, { status: 404 });
      }
    }

    const data: Record<string, unknown> = {};
    if (productId !== undefined) data.productId = productId;
    if (filamentWeight !== undefined) data.filamentWeight = filamentWeight;
    if (filamentId !== undefined) data.filamentId = filamentId || null;
    if (printTime !== undefined) data.printTime = printTime;
    if (machineId !== undefined) data.machineId = machineId || null;
    if (notes !== undefined) data.notes = notes || null;

    // Convert TND costs to millimes
    if (packagingCost !== undefined) data.packagingCost = Math.round(packagingCost * 1000);
    if (gadgetCost !== undefined) data.gadgetCost = Math.round(gadgetCost * 1000);
    if (electricityCost !== undefined) data.electricityCost = Math.round(electricityCost * 1000);
    if (marginPercent !== undefined) data.marginPercent = marginPercent;

    // Re-calculate auto fields if any cost component changed
    const needsRecalc = filamentWeight !== undefined || filamentId !== undefined ||
      printTime !== undefined || machineId !== undefined ||
      packagingCost !== undefined || gadgetCost !== undefined ||
      electricityCost !== undefined || marginPercent !== undefined;

    if (needsRecalc) {
      // Get current record for base values
      const current = await db.productCost.findUnique({ where: { id: numericId } });
      if (!current) {
        return NextResponse.json({ error: 'Product cost not found' }, { status: 404 });
      }

      const effectiveFilamentWeight = filamentWeight ?? current.filamentWeight;
      const effectiveFilamentId = filamentId ?? current.filamentId;
      const effectivePrintTime = printTime ?? current.printTime;
      const effectiveMachineId = machineId ?? current.machineId;
      const effectivePackagingCost = packagingCost !== undefined ? Math.round(packagingCost * 1000) : current.packagingCost;
      const effectiveGadgetCost = gadgetCost !== undefined ? Math.round(gadgetCost * 1000) : current.gadgetCost;
      const effectiveElectricityCost = electricityCost !== undefined ? Math.round(electricityCost * 1000) : current.electricityCost;
      const effectiveMarginPercent = marginPercent ?? current.marginPercent;

      // Calculate filament cost
      let filamentCost = 0;
      if (effectiveFilamentId) {
        const filament = await db.filament.findUnique({ where: { id: effectiveFilamentId } });
        if (filament && filament.weightTotal > 0) {
          filamentCost = Math.round((effectiveFilamentWeight / filament.weightTotal) * filament.price);
        }
      }

      // Calculate machine cost
      let machineCost = 0;
      if (effectiveMachineId) {
        const machine = await db.machine.findUnique({ where: { id: effectiveMachineId } });
        if (machine) {
          machineCost = Math.round(effectivePrintTime * machine.hourlyRate);
        }
      }

      const totalCost = filamentCost + machineCost + effectivePackagingCost + effectiveGadgetCost + effectiveElectricityCost;
      const suggestedPrice = Math.round(totalCost * (1 + effectiveMarginPercent / 100));

      data.totalCost = totalCost;
      data.suggestedPrice = suggestedPrice;
    }

    const productCost = await db.productCost.update({
      where: { id: numericId },
      data,
    });

    // Re-calculate filament/machine cost for response (not stored in DB)
    let responseFilamentCost = 0;
    let responseMachineCost = 0;
    const finalFilamentId = productCost.filamentId;
    const finalMachineId = productCost.machineId;

    if (finalFilamentId) {
      const filament = await db.filament.findUnique({ where: { id: finalFilamentId } });
      if (filament && filament.weightTotal > 0) {
        responseFilamentCost = Math.round((productCost.filamentWeight / filament.weightTotal) * filament.price);
      }
    }
    if (finalMachineId) {
      const machine = await db.machine.findUnique({ where: { id: finalMachineId } });
      if (machine) {
        responseMachineCost = Math.round(productCost.printTime * machine.hourlyRate);
      }
    }

    return NextResponse.json({ ...productCost, filamentCost: responseFilamentCost, machineCost: responseMachineCost });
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
    if (isNaN(numericId)) {
      return NextResponse.json({ error: 'Invalid ID' }, { status: 400 });
    }

    await db.productCost.delete({ where: { id: numericId } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting product cost:', error);
    return NextResponse.json({ error: 'Failed to delete product cost' }, { status: 400 });
  }
}
