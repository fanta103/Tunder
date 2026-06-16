import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { revalidatePath } from 'next/cache';
import { getCategorySEOById } from '@/lib/category-seo';

// POST /api/fix-category-ids — One-time migration to fix PascalCase category IDs to lowercase
// This fixes the mismatch where DB has "Speciale"/"Anime" but code expects "speciale"/"anime"
export async function POST(request: NextRequest) {
  try {
    // Admin authentication
    const adminSecret = process.env.ADMIN_SECRET;
    const authHeader = request.headers.get('authorization');
    const token = authHeader?.replace('Bearer ', '');

    if (!adminSecret || token !== adminSecret) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Mapping of incorrect IDs to correct lowercase IDs
    const idFixes: Record<string, string> = {
      'Speciale': 'speciale',
      'Anime': 'anime',
      'Cupholder': 'cupholder',
      'Mobile': 'mobile',
      'HomeDecor': 'homedecor',
      'Custom3d': 'custom3d',
      'KeyChain': 'keychain',
      'Gifts': 'gifts',
    };

    const results: { oldId: string; newId: string; productsUpdated: number; categoryFixed: boolean }[] = [];

    for (const [oldId, newId] of Object.entries(idFixes)) {
      // Check if the PascalCase category exists
      const existingCat = await db.category.findUnique({ where: { id: oldId } });
      if (!existingCat) continue;

      // Count products with the old category ID
      const productsWithOldCat = await db.product.findMany({
        where: { cat: oldId },
        select: { id: true },
      });

      // Update all products from old cat to new cat
      if (productsWithOldCat.length > 0) {
        await db.product.updateMany({
          where: { cat: oldId },
          data: { cat: newId },
        });
      }

      // Check if the lowercase category already exists
      const existingLowerCat = await db.category.findUnique({ where: { id: newId } });

      if (existingLowerCat) {
        // Lowercase category already exists — just delete the old one
        await db.category.delete({ where: { id: oldId } });
      } else {
        // Rename the category by creating new and deleting old
        const seo = getCategorySEOById(newId);
        await db.category.create({
          data: {
            id: newId,
            name: existingCat.name,
            nameAr: existingCat.nameAr,
            icon: existingCat.icon || (seo ? 'Sparkles' : 'LayoutGrid'),
            order: existingCat.order,
          },
        });
        await db.category.delete({ where: { id: oldId } });
      }

      results.push({
        oldId,
        newId,
        productsUpdated: productsWithOldCat.length,
        categoryFixed: true,
      });
    }

    // Invalidate all cached pages
    revalidatePath('/');
    // Invalidate all category pages
    const allCategories = await db.category.findMany();
    for (const cat of allCategories) {
      const seo = getCategorySEOById(cat.id);
      if (seo) revalidatePath(`/categories/${seo.slug}`);
    }

    return NextResponse.json({
      success: true,
      message: 'Category IDs fixed',
      fixes: results,
    });
  } catch (error) {
    console.error('Error fixing category IDs:', error);
    return NextResponse.json({ error: 'Failed to fix category IDs' }, { status: 500 });
  }
}
