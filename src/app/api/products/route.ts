import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const slim = searchParams.get('slim');

    const products = await db.product.findMany({
      orderBy: { id: 'asc' },
      include: {
        colors: { orderBy: { id: 'asc' } },
        media: slim ? false : { orderBy: { order: 'asc' } },
      },
    });

    // Slim mode: return only fields needed for product grid/cards
    // This reduces response from ~68KB to ~18KB (no desc, descAr, media, timestamps)
    if (slim === '1') {
      const slimProducts = products.map((p) => ({
        id: p.id,
        name: p.name,
        nameAr: p.nameAr,
        slug: p.slug,
        cat: p.cat,
        price: p.price,
        originalPrice: p.originalPrice,
        img: p.img,
        badge: p.badge,
        badgeAr: p.badgeAr,
        stock: p.stock,
        colors: p.colors.map((c) => ({
          colorId: c.colorId,
          name: c.name,
          nameAr: c.nameAr,
          img: c.img,
        })),
      }));
      return NextResponse.json(slimProducts);
    }

    return NextResponse.json(products);
  } catch (error) {
    console.error('Error fetching products:', error);
    return NextResponse.json({ error: 'Failed to fetch products' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    // Admin authentication
    const adminSecret = process.env.ADMIN_SECRET;
    const authHeader = request.headers.get('authorization');
    const token = authHeader?.replace('Bearer ', '');

    if (!adminSecret || token !== adminSecret) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { name, nameAr, slug, cat, price, originalPrice, img, badge, badgeAr, desc, descAr, stock, colors, media } = body;

    if (!name || !cat || price === undefined || price === null) {
      return NextResponse.json({ error: 'Missing required fields: name, cat, price' }, { status: 400 });
    }

    // Generate a unique slug
    let baseSlug = slug || name.toLowerCase()
      .replace(/[àáâãäå]/g, 'a')
      .replace(/[èéêë]/g, 'e')
      .replace(/[ìíîï]/g, 'i')
      .replace(/[òóôõö]/g, 'o')
      .replace(/[ùúûü]/g, 'u')
      .replace(/[ç]/g, 'c')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');

    let finalSlug = baseSlug;
    let suffix = 1;

    // Check if slug already exists, append number if needed
    while (await db.product.findUnique({ where: { slug: finalSlug } })) {
      finalSlug = `${baseSlug}-${suffix}`;
      suffix++;
    }

    const product = await db.product.create({
      data: {
        name,
        nameAr: nameAr || null,
        slug: finalSlug,
        cat,
        price: parseInt(String(price)) || 0,
        originalPrice: originalPrice ? parseInt(String(originalPrice)) : null,
        img: img || '',
        badge: badge || null,
        badgeAr: badgeAr || null,
        desc: desc || '',
        descAr: descAr || null,
        stock: stock ? parseInt(String(stock)) : 10,
        colors: colors?.length > 0 ? { create: colors } : undefined,
        media: media?.length > 0 ? { create: media } : undefined,
      },
      include: {
        colors: true,
        media: true,
      },
    });

    return NextResponse.json(product, { status: 201 });
  } catch (error: unknown) {
    console.error('Error creating product:', error);
    const message = error instanceof Error ? error.message : 'Failed to create product';
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
