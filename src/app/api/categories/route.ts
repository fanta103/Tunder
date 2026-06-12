import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { revalidatePath } from 'next/cache';

export async function GET() {
  try {
    const categories = await db.category.findMany({
      orderBy: { order: 'asc' },
    });
    return NextResponse.json(categories);
  } catch (error) {
    console.error('Error fetching categories:', error);
    return NextResponse.json({ error: 'Failed to fetch categories' }, { status: 500 });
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
    let { id, name, nameAr, icon, order } = body;

    if (!id || !name) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Normalize category ID to lowercase to prevent mismatch with category-seo.ts
    // e.g. "Speciale" → "speciale", "Anime" → "anime"
    const normalizedId = id.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (normalizedId !== id) {
      // If the ID was PascalCase, migrate products from old ID to new
      const oldCatProducts = await db.product.findMany({ where: { cat: id }, select: { id: true } });
      if (oldCatProducts.length > 0) {
        await db.product.updateMany({ where: { cat: id }, data: { cat: normalizedId } });
      }
      // Delete old category if it exists
      const oldCat = await db.category.findUnique({ where: { id } });
      if (oldCat) await db.category.delete({ where: { id } });
      id = normalizedId;
    }

    const category = await db.category.upsert({
      where: { id },
      update: { name, nameAr: nameAr || null, icon, order: order ?? 0 },
      create: { id, name, nameAr: nameAr || null, icon: icon || 'LayoutGrid', order: order ?? 0 },
    });

    // Invalidate cached pages so category changes appear immediately
    try {
      revalidatePath('/');
      const { getCategorySEOById } = await import('@/lib/category-seo');
      const seo = getCategorySEOById(id);
      if (seo) revalidatePath(`/categories/${seo.slug}`);
    } catch {}

    return NextResponse.json(category);
  } catch (error) {
    console.error('Error creating/updating category:', error);
    return NextResponse.json({ error: 'Failed to save category' }, { status: 400 });
  }
}
