import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { isAdminAuthenticated } from '@/lib/session';
import { revalidatePath } from 'next/cache';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const slim = searchParams.get('slim');

    const products = await db.product.findMany({
      orderBy: [{ order: 'asc' }, { id: 'asc' }],
      include: {
        colors: { orderBy: { id: 'asc' } },
        media: { orderBy: { order: 'asc' } },
      },
    });

    // SECURITY: Cap the public `stock` value at 4 to prevent competitors
    // from scraping exact inventory levels for healthy products.
    //
    // The storefront product modal displays "Only N left!" only when
    // stock ≤ 3, otherwise it shows "In stock". So capping at 4 means:
    //   stock: 0      → "Out of stock"      (exact)
    //   stock: 1..3   → "Only N left!"      (exact, used for urgency)
    //   stock: 4+     → 4 (means "4 or more", displayed as "In stock")
    //
    // The full exact stock count is available via /api/products/admin (auth required).
    const capStock = (count: number): number => (count > 4 ? 4 : count);

    // Slim mode: return only fields needed for product grid/cards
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
        stock: capStock(p.stock),    // <-- capped, see comment above
        order: p.order,
        isGift: p.isGift,
        personalizable: p.personalizable,
        colors: p.colors.map((c) => ({
          colorId: c.colorId,
          name: c.name,
          nameAr: c.nameAr,
          img: c.img,
        })),
        media: p.media.map((m) => ({
          id: m.id,
          type: m.type,
          url: m.url,
          order: m.order,
        })),
      }));
      return NextResponse.json(slimProducts);
    }

    // Full mode (default): also cap the stock count
    return NextResponse.json(
      products.map((p) => ({ ...p, stock: capStock(p.stock) }))
    );
  } catch (error) {
    console.error('Error fetching products:', error);
    return NextResponse.json({ error: 'Failed to fetch products' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    // Admin authentication
    const adminSecret = process.env.ADMIN_SECRET || '';
    const authHeader = request.headers.get('authorization');
    const cookieToken = request.cookies.get('stock_token')?.value;

    if (!isAdminAuthenticated(authHeader, cookieToken, adminSecret)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { name, nameAr, slug, cat, price, originalPrice, img, badge, badgeAr, desc, descAr, stock, isGift, personalizable, colors, media } = body;

    if (!name || !cat || price === undefined || price === null) {
      return NextResponse.json({ error: 'Missing required fields: name, cat, price' }, { status: 400 });
    }

    // Validate field lengths
    if (typeof name !== 'string' || name.length > 200) {
      return NextResponse.json({ error: 'name must be 200 characters or less' }, { status: 400 });
    }
    if (typeof cat !== 'string' || cat.length > 50) {
      return NextResponse.json({ error: 'cat must be 50 characters or less' }, { status: 400 });
    }

    // Preserve the category ID as-is — must match the categories table (case-sensitive)
    // e.g. "Speciale" and "Anime" use capital letters

    const priceNum = Math.round(parseFloat(String(price)) * 100) / 100;
    if (isNaN(priceNum) || priceNum < 0 || priceNum > 100000) {
      return NextResponse.json({ error: 'price must be between 0 and 100000' }, { status: 400 });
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
        cat: cat,
        price: priceNum,
        originalPrice: originalPrice ? Math.round(parseFloat(String(originalPrice)) * 100) / 100 : null,
        img: img || '',
        badge: badge || null,
        badgeAr: badgeAr || null,
        desc: desc || '',
        descAr: descAr || null,
        stock: parseInt(String(stock)) || 10,
        isGift: typeof isGift === 'boolean' ? isGift : false,
        personalizable: typeof personalizable === 'boolean' ? personalizable : false,
        colors: colors?.length > 0 ? { create: colors } : undefined,
        media: media?.length > 0 ? { create: media } : undefined,
      },
      include: {
        colors: true,
        media: true,
      },
    });

    // Invalidate cached pages so the new product appears immediately
    revalidatePath('/');
    revalidatePath(`/products/${product.slug}`);
    revalidatePath('/products', 'layout');
    const { getCategorySEOById } = await import('@/lib/category-seo');
    const seo = getCategorySEOById(product.cat);
    if (seo) revalidatePath(`/categories/${seo.slug}`);

    return NextResponse.json(product, { status: 201 });
  } catch (error: unknown) {
    console.error('Error creating product:', error);
    // Don't leak internal error messages
    return NextResponse.json({ error: 'Failed to create product' }, { status: 400 });
  }
}
