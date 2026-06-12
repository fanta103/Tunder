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
    const { id, name, nameAr, icon, order } = body;

    if (!id || !name) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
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
