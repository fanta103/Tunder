import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

interface PrintJobInput {
  id?: number;
  name: string;
  printTime: number;
  machineId?: number | null;
  source3mf?: string | null;
  filaments: {
    id?: number;
    filamentId?: number | null;
    weight: number;
    amsSlot?: number | null;
  }[];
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
    const { productId, packagingCost, gadgetCost, electricityCost, marginPercent, notes, printJobs } = body as {
      productId?: number;
      packagingCost?: number;
      gadgetCost?: number;
      electricityCost?: number;
      marginPercent?: number;
      notes?: string;
      printJobs?: PrintJobInput[];
    };

    const current = await db.productCost.findUnique({
      where: { id: numericId },
      include: {
        printJobs: { include: { filaments: true } },
      },
    });

    if (!current) {
      return NextResponse.json({ error: 'Product cost not found' }, { status: 404 });
    }

    const effectiveProductId = productId ?? current.productId;
    const effectivePackagingCost = packagingCost !== undefined ? Math.round(packagingCost * 1000) : current.packagingCost;
    const effectiveGadgetCost = gadgetCost !== undefined ? Math.round(gadgetCost * 1000) : current.gadgetCost;
    const effectiveElectricityCost = electricityCost !== undefined ? Math.round(electricityCost * 1000) : current.electricityCost;
    const effectiveMarginPercent = marginPercent ?? current.marginPercent;

    // If printJobs provided, recalculate everything
    let totalFilamentCost = 0;
    let totalMachineCost = 0;

    if (printJobs && printJobs.length > 0) {
      for (const job of printJobs) {
        if (job.machineId) {
          const machine = await db.machine.findUnique({ where: { id: job.machineId } });
          if (machine) {
            totalMachineCost += Math.round(job.printTime * machine.hourlyRate);
          }
        }

        for (const pf of job.filaments) {
          if (pf.filamentId) {
            const filament = await db.filament.findUnique({ where: { id: pf.filamentId } });
            if (filament && filament.weightTotal > 0) {
              totalFilamentCost += Math.round((pf.weight / filament.weightTotal) * filament.price);
            }
          }
        }
      }
    } else {
      // Keep existing calculations if no print jobs changed
      // Recalculate from existing data
      for (const existingJob of current.printJobs) {
        if (existingJob.machineId) {
          const machine = await db.machine.findUnique({ where: { id: existingJob.machineId } });
          if (machine) {
            totalMachineCost += Math.round(existingJob.printTime * machine.hourlyRate);
          }
        }
        for (const existingPf of existingJob.filaments) {
          if (existingPf.filamentId) {
            const filament = await db.filament.findUnique({ where: { id: existingPf.filamentId } });
            if (filament && filament.weightTotal > 0) {
              totalFilamentCost += Math.round((existingPf.weight / filament.weightTotal) * filament.price);
            }
          }
        }
      }
    }

    const totalCost = totalFilamentCost + totalMachineCost + effectivePackagingCost + effectiveGadgetCost + effectiveElectricityCost;
    const suggestedPrice = Math.round(totalCost * (1 + effectiveMarginPercent / 100));

    // Delete existing print jobs and recreate (simplest approach for updates)
    if (printJobs) {
      await db.printFilament.deleteMany({
        where: { printJob: { productCostId: numericId } },
      });
      await db.printJob.deleteMany({
        where: { productCostId: numericId },
      });
    }

    const productCost = await db.productCost.update({
      where: { id: numericId },
      data: {
        productId: effectiveProductId,
        packagingCost: effectivePackagingCost,
        gadgetCost: effectiveGadgetCost,
        electricityCost: effectiveElectricityCost,
        marginPercent: effectiveMarginPercent,
        totalCost,
        suggestedPrice,
        notes: notes !== undefined ? (notes || null) : current.notes,
        ...(printJobs ? {
          printJobs: {
            create: printJobs.map((job) => ({
              name: job.name || '',
              printTime: job.printTime ?? 0,
              machineId: job.machineId || null,
              source3mf: job.source3mf || null,
              filaments: {
                create: (job.filaments || []).map((pf) => ({
                  filamentId: pf.filamentId || null,
                  weight: pf.weight ?? 0,
                  amsSlot: pf.amsSlot ?? null,
                })),
              },
            })),
          },
        } : {}),
      },
      include: {
        printJobs: {
          include: {
            filaments: true,
          },
        },
      },
    });

    return NextResponse.json({ ...productCost, totalFilamentCost, totalMachineCost });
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

    // Cascade delete will handle print jobs and filaments
    await db.productCost.delete({ where: { id: numericId } });
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting product cost:', error);
    return NextResponse.json({ error: 'Failed to delete product cost' }, { status: 400 });
  }
}
