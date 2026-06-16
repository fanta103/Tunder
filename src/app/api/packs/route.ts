import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { isAdminAuthenticated } from '@/lib/session';

// Pack config interface
interface PackConfigItem {
  key: string;
  emoji: string;
  nameFr: string;
  nameAr: string;
  badge?: string;
  badgeColor?: string;
  productIds: number[];
  giftProductId: number | null;
  order: number;
  isActive: boolean;
}

// GET /api/packs — Public: return pack config for storefront
export async function GET() {
  try {
    const settings = await db.siteSetting.findUnique({ where: { id: 1 } });

    // Safely parse packConfig — handle missing column gracefully
    let packConfig: PackConfigItem[] = [];
    if (settings?.packConfig) {
      try {
        const parsed = JSON.parse(settings.packConfig);
        if (Array.isArray(parsed)) packConfig = parsed;
      } catch {
        packConfig = [];
      }
    }

    // If packs have explicit productIds, resolve product data
    const packs = await Promise.all(
      packConfig.map(async (pack) => {
        if (pack.productIds && pack.productIds.length > 0) {
          const products = await db.product.findMany({
            where: {
              id: { in: pack.productIds },
              stock: { gt: 0 },
            },
            include: { colors: true, media: true },
            orderBy: { order: 'asc' },
          });

          // Also resolve gift product
          let giftProduct = null;
          if (pack.giftProductId) {
            giftProduct = await db.product.findUnique({
              where: { id: pack.giftProductId },
              include: { colors: true, media: true },
            });
          }

          return { ...pack, products, giftProduct };
        }
        return { ...pack, products: [], giftProduct: null };
      })
    );

    return NextResponse.json(packs);
  } catch (error) {
    console.error('Error fetching packs:', error);
    return NextResponse.json([]);
  }
}

// PUT /api/packs — Admin: save pack config
export async function PUT(request: NextRequest) {
  try {
    const adminSecret = process.env.ADMIN_SECRET || '';
    const authHeader = request.headers.get('authorization');
    const cookieToken = request.cookies.get('stock_token')?.value;

    if (!isAdminAuthenticated(authHeader, cookieToken, adminSecret)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const packs: PackConfigItem[] = body.packs;

    if (!Array.isArray(packs)) {
      return NextResponse.json({ error: 'Invalid pack config' }, { status: 400 });
    }

    // Validate each pack
    for (const pack of packs) {
      if (!pack.key || !pack.nameFr) {
        return NextResponse.json(
          { error: `Pack "${pack.key || 'unknown'}" missing key or nameFr` },
          { status: 400 }
        );
      }
    }

    // Save as JSON string
    const packConfigJson = JSON.stringify(packs);

    // Try to update first, then create if row doesn't exist
    try {
      const existing = await db.siteSetting.findUnique({ where: { id: 1 } });

      if (existing) {
        await db.siteSetting.update({
          where: { id: 1 },
          data: { packConfig: packConfigJson },
        });
      } else {
        await db.siteSetting.create({
          data: {
            id: 1,
            packConfig: packConfigJson,
            email: '',
            whatsapp: '',
            instagram: '',
            facebook: '',
            whatsappUrl: '',
            instagramUrl: '',
            facebookUrl: '',
            freeZones: '',
            deliveryFee: 8,
          },
        });
      }
    } catch (dbError: unknown) {
      // If packConfig column doesn't exist yet, try adding it
      console.error('DB error saving packs (column may not exist):', dbError);

      try {
        // PostgreSQL-compatible: use IF NOT EXISTS
        await db.$executeRawUnsafe(
          `ALTER TABLE site_settings ADD COLUMN IF NOT EXISTS "packConfig" TEXT NOT NULL DEFAULT '[]'`
        );
        // Re-try the save after adding the column
        const existing = await db.siteSetting.findUnique({ where: { id: 1 } });
        if (existing) {
          await db.siteSetting.update({
            where: { id: 1 },
            data: { packConfig: packConfigJson },
          });
        } else {
          await db.siteSetting.create({
            data: {
              id: 1,
              packConfig: packConfigJson,
              email: '',
              whatsapp: '',
              instagram: '',
              facebook: '',
              whatsappUrl: '',
              instagramUrl: '',
              facebookUrl: '',
              freeZones: '',
              deliveryFee: 8,
            },
          });
        }
      } catch (alterError) {
        console.error('Failed to add packConfig column:', alterError);
        return NextResponse.json(
          { error: 'Database schema needs update. Please click "Migrate" in the Products tab first.' },
          { status: 500 }
        );
      }
    }

    return NextResponse.json({ success: true, count: packs.length });
  } catch (error) {
    console.error('Error saving packs:', error);
    return NextResponse.json(
      { error: `Failed to save packs: ${error instanceof Error ? error.message : 'Unknown error'}` },
      { status: 500 }
    );
  }
}
