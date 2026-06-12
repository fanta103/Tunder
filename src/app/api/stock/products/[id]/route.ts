import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { revalidatePath } from 'next/cache';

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
    const { stock } = body;

    if (stock === undefined || typeof stock !== 'number' || stock < 0) {
      return NextResponse.json({ error: 'stock must be 0 or greater' }, { status: 400 });
    }

    const product = await db.product.update({
      where: { id: numericId },
      data: { stock },
      select: { id: true, name: true, stock: true },
    });

    // Invalidate cached pages so stock changes appear immediately
    try {
      revalidatePath('/');
      const fullProduct = await db.product.findUnique({ where: { id: numericId }, select: { slug: true, cat: true } });
      if (fullProduct?.slug) revalidatePath(`/products/${fullProduct.slug}`);
      if (fullProduct?.cat) {
        const { getCategorySEOById } = await import('@/lib/category-seo');
        const seo = getCategorySEOById(fullProduct.cat);
        if (seo) revalidatePath(`/categories/${seo.slug}`);
      }
    } catch {}

    return NextResponse.json(product);
  } catch (error) {
    console.error('Error updating product stock:', error);
    return NextResponse.json({ error: 'Failed to update product stock' }, { status: 400 });
  }
}
