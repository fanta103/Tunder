import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { isAdminAuthenticated } from '@/lib/session';

// POST /api/db-migrate — Add missing columns to the Neon database
// This runs raw SQL to add columns that prisma db push may have missed
export async function POST(request: NextRequest) {
  try {
    // Admin authentication
    const adminSecret = process.env.ADMIN_SECRET || '';
    const authHeader = request.headers.get('authorization');
    const cookieToken = request.cookies.get('stock_token')?.value;

    if (!isAdminAuthenticated(authHeader, cookieToken, adminSecret)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    // Require explicit confirmation header for schema-altering operations
    const confirmHeader = request.headers.get('x-confirm-migrate');
    if (confirmHeader !== 'yes') {
      return NextResponse.json({ 
        error: 'Migration requires confirmation. Add x-confirm-migrate: yes header.' 
      }, { status: 400 });
    }

    const results: string[] = [];

    // Add 'order' column to products if missing
    try {
      await db.$executeRawUnsafe(`
        ALTER TABLE products ADD COLUMN IF NOT EXISTS "order" INTEGER NOT NULL DEFAULT 0;
      `);
      results.push('Added order column to products');
    } catch (e: any) {
      if (e.message?.includes('already exists')) {
        results.push('order column already exists');
      } else {
        results.push(`order: ${e.message}`);
      }
    }

    // Add 'isGift' column to products if missing
    try {
      await db.$executeRawUnsafe(`
        ALTER TABLE products ADD COLUMN IF NOT EXISTS "isGift" BOOLEAN NOT NULL DEFAULT false;
      `);
      results.push('Added isGift column to products');
    } catch (e: any) {
      if (e.message?.includes('already exists')) {
        results.push('isGift column already exists');
      } else {
        results.push(`isGift: ${e.message}`);
      }
    }

    // Add 'personalizable' column to products if missing
    try {
      await db.$executeRawUnsafe(`
        ALTER TABLE products ADD COLUMN IF NOT EXISTS "personalizable" BOOLEAN NOT NULL DEFAULT false;
      `);
      results.push('Added personalizable column to products');
    } catch (e: any) {
      if (e.message?.includes('already exists')) {
        results.push('personalizable column already exists');
      } else {
        results.push(`personalizable: ${e.message}`);
      }
    }

    // Add 'nameAr' column to categories if missing
    try {
      await db.$executeRawUnsafe(`
        ALTER TABLE categories ADD COLUMN IF NOT EXISTS "nameAr" TEXT;
      `);
      results.push('Checked nameAr in categories');
    } catch (e: any) {
      results.push(`categories.nameAr: ${e.message}`);
    }

    // Add 'order' column to categories if missing
    try {
      await db.$executeRawUnsafe(`
        ALTER TABLE categories ADD COLUMN IF NOT EXISTS "order" INTEGER NOT NULL DEFAULT 0;
      `);
      results.push('Checked order in categories');
    } catch (e: any) {
      results.push(`categories.order: ${e.message}`);
    }

    // Fix product category IDs to match the categories table (case-sensitive)
    // e.g. "speciale" → "Speciale", "anime" → "Anime"
    try {
      const catFixes = await db.$executeRawUnsafe(`
        UPDATE products SET cat = 'Speciale' WHERE cat = 'speciale';
      `);
      results.push(`Fixed speciale→Speciale: ${catFixes} rows`);
    } catch (e: any) {
      results.push(`speciale fix: ${e.message}`);
    }

    try {
      const catFixes = await db.$executeRawUnsafe(`
        UPDATE products SET cat = 'Anime' WHERE cat = 'anime';
      `);
      results.push(`Fixed anime→Anime: ${catFixes} rows`);
    } catch (e: any) {
      results.push(`anime fix: ${e.message}`);
    }

    // Update category names to match the canonical names used across the site
    try {
      const animeNameFix = await db.$executeRawUnsafe(`
        UPDATE categories SET name = 'Anime & Manga' WHERE id = 'Anime' AND name = 'Anime';
      `);
      results.push(`Updated Anime category name to 'Anime & Manga': ${animeNameFix} rows`);
    } catch (e: any) {
      results.push(`Anime name fix: ${e.message}`);
    }

    // Add 'packConfig' column to site_settings if missing
    try {
      await db.$executeRawUnsafe(`
        ALTER TABLE site_settings ADD COLUMN IF NOT EXISTS "packConfig" TEXT NOT NULL DEFAULT '[]';
      `);
      results.push('Added packConfig column to site_settings');
    } catch (e: any) {
      if (e.message?.includes('already exists')) {
        results.push('packConfig column already exists');
      } else {
        results.push(`packConfig: ${e.message}`);
      }
    }

    // Verify
    const testProduct = await db.product.findFirst({
      select: { id: true, order: true, isGift: true, personalizable: true },
    });

    // Fix broken slugs — any product whose slug contains spaces, uppercase letters,
    // or special chars gets re-slugified from its name.
    // This is idempotent and safe to run multiple times.
    const slugFixResults: string[] = [];
    try {
      const allProducts = await db.product.findMany({ select: { id: true, name: true, slug: true } });
      const normalizeSlug = (input: string) =>
        (input || '')
          .toLowerCase()
          .replace(/[àáâãäå]/g, 'a')
          .replace(/[èéêë]/g, 'e')
          .replace(/[ìíîï]/g, 'i')
          .replace(/[òóôõö]/g, 'o')
          .replace(/[ùúûü]/g, 'u')
          .replace(/[ç]/g, 'c')
          .replace(/[^a-z0-9]+/g, '-')
          .replace(/^-|-$/g, '');

      const takenSlugs = new Set<string>();
      for (const p of allProducts) {
        const currentSlug = p.slug || '';
        const isBroken = /\s/.test(currentSlug) || currentSlug !== currentSlug.toLowerCase() || /[^a-z0-9-]/.test(currentSlug);
        if (isBroken) {
          let newSlug = normalizeSlug(p.name);
          // Ensure uniqueness
          let candidate = newSlug;
          let suffix = 1;
          while (takenSlugs.has(candidate) || allProducts.some(x => x.id !== p.id && x.slug === candidate)) {
            candidate = `${newSlug}-${suffix}`;
            suffix++;
          }
          newSlug = candidate;
          await db.product.update({ where: { id: p.id }, data: { slug: newSlug } });
          slugFixResults.push(`Fixed product #${p.id} "${p.name}": "${currentSlug}" → "${newSlug}"`);
          takenSlugs.add(newSlug);
        } else {
          takenSlugs.add(currentSlug);
        }
      }
      if (slugFixResults.length === 0) {
        slugFixResults.push('All slugs are valid — no fixes needed');
      }
    } catch (e: any) {
      slugFixResults.push(`Slug fix error: ${e.message}`);
    }

    return NextResponse.json({
      success: true,
      results,
      slugFixResults,
      verification: testProduct
        ? { id: testProduct.id, order: testProduct.order, isGift: testProduct.isGift, personalizable: testProduct.personalizable }
        : 'No products found',
    });
  } catch (error) {
    console.error('Migration error:', error);
    // Don't leak internal error details to the client
    return NextResponse.json({ error: 'Migration failed' }, { status: 500 });
  }
}

// GET /api/db-migrate — Check current column status (admin only)
export async function GET(request: NextRequest) {
  try {
    // Admin authentication — database structure is sensitive information
    const adminSecret = process.env.ADMIN_SECRET || '';
    const authHeader = request.headers.get('authorization');
    const cookieToken = request.cookies.get('stock_token')?.value;

    if (!isAdminAuthenticated(authHeader, cookieToken, adminSecret)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const products = await db.product.findMany({
      select: { id: true, order: true, isGift: true, personalizable: true },
      take: 3,
    });

    return NextResponse.json({
      totalProducts: products.length,
      columns: {
        order: products.every(p => p.order !== undefined && p.order !== null) ? 'EXISTS' : 'MISSING',
        isGift: products.every(p => p.isGift !== undefined && p.isGift !== null) ? 'EXISTS' : 'MISSING',
        personalizable: products.every(p => p.personalizable !== undefined && p.personalizable !== null) ? 'EXISTS' : 'MISSING',
      },
      sample: products,
    });
  } catch (error: any) {
    console.error('Check error:', error);
    // Don't leak internal error messages
    return NextResponse.json({ error: 'Check failed' }, { status: 500 });
  }
}
