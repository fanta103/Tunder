import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

interface PrintJobInput {
  name: string;
  printTime: number;
  machineId?: number | null;
  source3mf?: string | null;
  filaments: {
    filamentId?: number | null;
    weight: number;
    amsSlot?: number | null;
  }[];
}

export async function GET() {
  try {
    const productCosts = await db.productCost.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        printJobs: {
          orderBy: { createdAt: 'asc' },
          include: {
            filaments: true,
          },
        },
      },
    });

    // Enrich with product name
    const enriched = await Promise.all(
      productCosts.map(async (pc) => {
        const product = await db.product.findUnique({
          where: { id: pc.productId },
          select: { id: true, name: true, price: true },
        });

        // Enrich filament names
        const enrichedPrintJobs = await Promise.all(
          pc.printJobs.map(async (pj) => {
            const enrichedFilaments = await Promise.all(
              pj.filaments.map(async (pf) => {
                if (pf.filamentId) {
                  const filament = await db.filament.findUnique({
                    where: { id: pf.filamentId },
                    select: { id: true, color: true, colorHex: true, type: true },
                  });
                  return {
                    ...pf,
                    filamentColor: filament?.color || null,
                    filamentColorHex: filament?.colorHex || null,
                    filamentType: filament?.type || null,
                  };
                }
                return { ...pf, filamentColor: null, filamentColorHex: null, filamentType: null };
              })
            );

            let machineName: string | null = null;
            if (pj.machineId) {
              const machine = await db.machine.findUnique({
                where: { id: pj.machineId },
                select: { name: true },
              });
              machineName = machine?.name || null;
            }

            return {
              ...pj,
              machineName,
              filaments: enrichedFilaments,
            };
          })
        );

        return {
          ...pc,
          productName: product?.name || 'Unknown Product',
          productPrice: product?.price || 0,
          printJobs: enrichedPrintJobs,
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
    const { productId, packagingCost, gadgetCost, electricityCost, marginPercent, notes, printJobs } = body as {
      productId: number;
      packagingCost?: number;
      gadgetCost?: number;
      electricityCost?: number;
      marginPercent?: number;
      notes?: string;
      printJobs: PrintJobInput[];
    };

    if (!productId || typeof productId !== 'number') {
      return NextResponse.json({ error: 'productId est requis' }, { status: 400 });
    }

    // Verify product exists
    const product = await db.product.findUnique({ where: { id: productId } });
    if (!product) {
      return NextResponse.json({ error: 'Produit non trouvé' }, { status: 404 });
    }

    if (!printJobs || printJobs.length === 0) {
      return NextResponse.json({ error: 'Au moins un travail d\'impression est requis' }, { status: 400 });
    }

    // Convert TND costs to millimes
    const packagingCostMillimes = packagingCost ? Math.round(packagingCost * 1000) : 0;
    const gadgetCostMillimes = gadgetCost ? Math.round(gadgetCost * 1000) : 0;
    const electricityCostMillimes = electricityCost ? Math.round(electricityCost * 1000) : 0;
    const marginPercentVal = marginPercent ?? 50;

    // Calculate total cost from all print jobs
    let totalFilamentCost = 0;
    let totalMachineCost = 0;

    for (const job of printJobs) {
      // Machine cost for this job
      if (job.machineId) {
        const machine = await db.machine.findUnique({ where: { id: job.machineId } });
        if (machine) {
          totalMachineCost += Math.round(job.printTime * machine.hourlyRate);
        }
      }

      // Filament costs for this job
      for (const pf of job.filaments) {
        if (pf.filamentId) {
          const filament = await db.filament.findUnique({ where: { id: pf.filamentId } });
          if (filament && filament.weightTotal > 0) {
            totalFilamentCost += Math.round((pf.weight / filament.weightTotal) * filament.price);
          }
        }
      }
    }

    const totalCost = totalFilamentCost + totalMachineCost + packagingCostMillimes + gadgetCostMillimes + electricityCostMillimes;
    const suggestedPrice = Math.round(totalCost * (1 + marginPercentVal / 100));

    // Create ProductCost with all print jobs and filament usages
    const productCost = await db.productCost.create({
      data: {
        productId,
        packagingCost: packagingCostMillimes,
        gadgetCost: gadgetCostMillimes,
        electricityCost: electricityCostMillimes,
        marginPercent: marginPercentVal,
        totalCost,
        suggestedPrice,
        notes: notes || null,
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
      },
      include: {
        printJobs: {
          include: {
            filaments: true,
          },
        },
      },
    });

    return NextResponse.json({ ...productCost, totalFilamentCost, totalMachineCost }, { status: 201 });
  } catch (error) {
    console.error('Error creating product cost:', error);
    return NextResponse.json({ error: 'Failed to create product cost' }, { status: 400 });
  }
}
