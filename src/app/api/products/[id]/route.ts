import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { isAdminAuthenticated } from '@/lib/session';
import { revalidatePath } from 'next/cache';

function validateNumericId(id: string): number | null {
  const num = parseInt(id);
  return isNaN(num) || num < 1 ? null : num;
}

// Normalize a string into a URL-safe slug (same logic as admin client)
function normalizeSlug(input: string): string {
  return (input || '')
    .toLowerCase()
    .replace(/[àáâãäå]/g, 'a')
    .replace(/[èéêë]/g, 'e')
    .replace(/[ìíîï]/g, 'i')
    .replace(/[òóôõö]/g, 'o')
    .replace(/[ùúûü]/g, 'u')
    .replace(/[ç]/g, 'c')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const numericId = validateNumericId(id);
    if (!numericId) {
      return NextResponse.json({ error: 'Invalid product ID' }, { status: 400 });
    }

    const product = await db.product.findUnique({
      where: { id: numericId },
      include: {
        colors: { orderBy: { id: 'asc' } },
        media: { orderBy: { order: 'asc' } },
      },
    });

    if (!product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    return NextResponse.json(product);
  } catch (error) {
    console.error('Error fetching product:', error);
    return NextResponse.json({ error: 'Failed to fetch product' }, { status: 500 });
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Admin authentication
    const adminSecret = process.env.ADMIN_SECRET || '';
    const authHeader = request.headers.get('authorization');
    const cookieToken = request.cookies.get('stock_token')?.value;

    if (!isAdminAuthenticated(authHeader, cookieToken, adminSecret)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const numericId = validateNumericId(id);
    if (!numericId) {
      return NextResponse.json({ error: 'Invalid product ID' }, { status: 400 });
    }

    const body = await request.json();
    const { name, nameAr, slug: rawSlug, cat, price, originalPrice, img, badge, badgeAr, desc, descAr, stock, isGift, personalizable, colors, media } = body;

    // Always normalize the slug — never trust raw input (could contain spaces/uppercase)
    const slug = normalizeSlug(rawSlug || name || '');
    if (!slug) {
      return NextResponse.json({ error: 'Invalid slug' }, { status: 400 });
    }

    // Preserve the category ID as-is — must match the categories table (case-sensitive)
    // e.g. "Speciale" and "Anime" use capital letters

    // Update product atomically inside a transaction
    // Smart diffing: only delete colors/media that are NOT in the payload,
    // then upsert the rest. This prevents accidental data loss.
    const product = await db.$transaction(async (tx) => {
      // --- Colors: smart diff ---
      const existingColors = await tx.productColor.findMany({ where: { productId: numericId } });
      const colorIdsInPayload = new Set(
        (colors || []).filter((c: Record<string, unknown> & { id?: number }) => c.id).map((c: Record<string, unknown> & { id?: number }) => c.id)
      );
      // Delete colors that are no longer in the payload
      const colorIdsToDelete = existingColors
        .filter(c => !colorIdsInPayload.has(c.id))
        .map(c => c.id);
      if (colorIdsToDelete.length > 0) {
        await tx.productColor.deleteMany({ where: { id: { in: colorIdsToDelete } } });
      }
      // Upsert colors from payload
      for (const color of (colors || [])) {
        if (color.id) {
          await tx.productColor.update({
            where: { id: color.id },
            data: {
              colorId: color.colorId,
              name: color.name,
              nameAr: color.nameAr || null,
              img: color.img,
            },
          });
        } else {
          await tx.productColor.create({
            data: {
              productId: numericId,
              colorId: color.colorId,
              name: color.name,
              nameAr: color.nameAr || null,
              img: color.img,
            },
          });
        }
      }

      // --- Media: smart diff ---
      const existingMedia = await tx.productMedia.findMany({ where: { productId: numericId } });
      const mediaIdsInPayload = new Set(
        (media || []).filter((m: Record<string, unknown> & { id?: number }) => m.id).map((m: Record<string, unknown> & { id?: number }) => m.id)
      );
      // Delete media items that are no longer in the payload
      const mediaIdsToDelete = existingMedia
        .filter(m => !mediaIdsInPayload.has(m.id))
        .map(m => m.id);
      if (mediaIdsToDelete.length > 0) {
        await tx.productMedia.deleteMany({ where: { id: { in: mediaIdsToDelete } } });
      }
      // Upsert media from payload — skip items with empty URLs (failed uploads)
      for (const item of (media || [])) {
        // Skip media items with empty URL (failed upload)
        if (!item.url || item.url.trim() === '') continue;

        if (item.id) {
          await tx.productMedia.update({
            where: { id: item.id },
            data: {
              type: item.type,
              url: item.url,
              order: item.order ?? 0,
            },
          });
        } else {
          await tx.productMedia.create({
            data: {
              productId: numericId,
              type: item.type,
              url: item.url,
              order: item.order ?? 0,
            },
          });
        }
      }

      // Update product fields (not colors/media — handled above)
      return tx.product.update({
        where: { id: numericId },
        data: {
          name,
          nameAr: nameAr || null,
          slug,
          cat: cat,
          price: Math.round(parseFloat(String(price)) * 100) / 100,
          originalPrice: originalPrice ? Math.round(parseFloat(String(originalPrice)) * 100) / 100 : null,
          img,
          badge: badge || null,
          badgeAr: badgeAr || null,
          desc,
          descAr: descAr || null,
          stock: parseInt(String(stock)) || 10,
          isGift: typeof isGift === 'boolean' ? isGift : undefined,
          personalizable: typeof personalizable === 'boolean' ? personalizable : undefined,
        },
        include: {
          colors: { orderBy: { id: 'asc' } },
          media: { orderBy: { order: 'asc' } },
        },
      });
    });

    // Invalidate cached pages so price/name changes appear immediately
    revalidatePath('/');
    revalidatePath(`/products/${product.slug}`);
    // Also revalidate the layout to ensure navigation data is fresh
    revalidatePath('/products', 'layout');
    if (product.cat) {
      const { getCategorySEOById } = await import('@/lib/category-seo');
      const seo = getCategorySEOById(product.cat);
      if (seo) revalidatePath(`/categories/${seo.slug}`);
    }
    // Also invalidate the product-by-slug API cache
    revalidatePath(`/api/products/slug/${product.slug}`);

    return NextResponse.json(product);
  } catch (error) {
    console.error('Error updating product:', error);
    return NextResponse.json({ error: 'Failed to update product' }, { status: 400 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Admin authentication
    const adminSecret = process.env.ADMIN_SECRET || '';
    const authHeader = request.headers.get('authorization');
    const cookieToken = request.cookies.get('stock_token')?.value;

    if (!isAdminAuthenticated(authHeader, cookieToken, adminSecret)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const numericId = validateNumericId(id);
    if (!numericId) {
      return NextResponse.json({ error: 'Invalid product ID' }, { status: 400 });
    }

    // Fetch product slug before deleting for cache invalidation
    const productToDelete = await db.product.findUnique({ where: { id: numericId }, select: { slug: true, cat: true } });

    await db.product.delete({
      where: { id: numericId },
    });

    // Invalidate cached pages
    revalidatePath('/');
    if (productToDelete?.slug) revalidatePath(`/products/${productToDelete.slug}`);
    if (productToDelete?.cat) {
      const { getCategorySEOById } = await import('@/lib/category-seo');
      const seo = getCategorySEOById(productToDelete.cat);
      if (seo) revalidatePath(`/categories/${seo.slug}`);
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting product:', error);
    return NextResponse.json({ error: 'Failed to delete product' }, { status: 400 });
  }
}
