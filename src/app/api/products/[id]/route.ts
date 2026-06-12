import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { revalidatePath } from 'next/cache';

function validateNumericId(id: string): number | null {
  const num = parseInt(id);
  return isNaN(num) || num < 1 ? null : num;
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
    const adminSecret = process.env.ADMIN_SECRET;
    const authHeader = request.headers.get('authorization');
    const token = authHeader?.replace('Bearer ', '');

    if (!adminSecret || token !== adminSecret) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const numericId = validateNumericId(id);
    if (!numericId) {
      return NextResponse.json({ error: 'Invalid product ID' }, { status: 400 });
    }

    const body = await request.json();
    const { name, nameAr, slug, cat, price, originalPrice, img, badge, badgeAr, desc, descAr, stock, colors, media } = body;

    // Normalize category ID to lowercase to match category-seo.ts mapping
    const normalizedCat = cat ? cat.toLowerCase().replace(/[^a-z0-9]/g, '') : undefined;

    // Update product atomically inside a transaction
    const product = await db.$transaction(async (tx) => {
      // Delete existing colors and media within transaction
      await tx.productColor.deleteMany({ where: { productId: numericId } });
      await tx.productMedia.deleteMany({ where: { productId: numericId } });

      // Update product with new data
      return tx.product.update({
        where: { id: numericId },
        data: {
          name,
          nameAr: nameAr || null,
          slug,
          cat: normalizedCat || cat,
          price: Math.round(parseFloat(String(price)) * 100) / 100,
          originalPrice: originalPrice ? Math.round(parseFloat(String(originalPrice)) * 100) / 100 : null,
          img,
          badge: badge || null,
          badgeAr: badgeAr || null,
          desc,
          descAr: descAr || null,
          stock: parseInt(String(stock)) || 10,
          colors: colors?.length > 0 ? { create: colors } : undefined,
          media: media?.length > 0 ? { create: media } : undefined,
        },
        include: {
          colors: true,
          media: true,
        },
      });
    });

    // Invalidate cached pages so price/name changes appear immediately
    try {
      revalidatePath('/');
      revalidatePath(`/products/${product.slug}`);
      if (product.cat) {
        const { getCategorySEOById } = await import('@/lib/category-seo');
        const seo = getCategorySEOById(product.cat);
        if (seo) revalidatePath(`/categories/${seo.slug}`);
      }
    } catch {}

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
    const adminSecret = process.env.ADMIN_SECRET;
    const authHeader = request.headers.get('authorization');
    const token = authHeader?.replace('Bearer ', '');

    if (!adminSecret || token !== adminSecret) {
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
    try {
      revalidatePath('/');
      if (productToDelete?.slug) revalidatePath(`/products/${productToDelete.slug}`);
      if (productToDelete?.cat) {
        const { getCategorySEOById } = await import('@/lib/category-seo');
        const seo = getCategorySEOById(productToDelete.cat);
        if (seo) revalidatePath(`/categories/${seo.slug}`);
      }
    } catch {}

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting product:', error);
    return NextResponse.json({ error: 'Failed to delete product' }, { status: 400 });
  }
}
