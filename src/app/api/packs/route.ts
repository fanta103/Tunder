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
  order: number;
  isActive: boolean;
}

// GET /api/packs — Public: return pack config for storefront
export async function GET() {
  try {
    const settings = await db.siteSetting.findUnique({ where: { id: 1 } });
    const packConfig: PackConfigItem[] = settings?.packConfig
      ? JSON.parse(settings.packConfig)
      : [];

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
          return { ...pack, products };
        }
        return { ...pack, products: [] };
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

    await db.siteSetting.upsert({
      where: { id: 1 },
      update: { packConfig: packConfigJson },
      create: { id: 1, packConfig: packConfigJson },
    });

    return NextResponse.json({ success: true, count: packs.length });
  } catch (error) {
    console.error('Error saving packs:', error);
    return NextResponse.json({ error: 'Failed to save packs' }, { status: 500 });
  }
}
