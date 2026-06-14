import { NextRequest, NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';

// On-demand revalidation endpoint (Vercel-recommended pattern)
// Call this after admin product changes to ensure ISR pages are immediately fresh.
//
// Usage:
//   POST /api/revalidate
//   Body: { secret: "YOUR_REVALIDATION_SECRET", path?: "/products/renard-flexible", tag?: "products", purgeAll?: false }
//
// - If `purgeAll` is true, revalidates all key pages
// - If `path` is provided, revalidates that specific path
// - If `tag` is provided, revalidates all data with that cache tag

const REVALIDATION_SECRET = process.env.REVALIDATION_SECRET || process.env.ADMIN_SECRET;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { secret, path, tag, purgeAll } = body;

    // Validate secret
    if (!REVALIDATION_SECRET || secret !== REVALIDATION_SECRET) {
      return NextResponse.json({ error: 'Invalid secret' }, { status: 401 });
    }

    const revalidated: string[] = [];

    if (purgeAll) {
      // Revalidate all key pages
      const paths = [
        '/',
        '/api/products',
        '/api/products/slug/renard-flexible',
      ];

      // Revalidate all product pages
      try {
        const { db } = await import('@/lib/db');
        const products = await db.product.findMany({ select: { slug: true, cat: true } });
        for (const p of products) {
          paths.push(`/products/${p.slug}`);
        }

        // Revalidate all category pages
        const { getAllCategorySlugs } = await import('@/lib/category-seo');
        const catSlugs = getAllCategorySlugs();
        for (const slug of catSlugs) {
          paths.push(`/categories/${slug}`);
        }
      } catch (e) {
        console.error('Failed to fetch products/categories for purgeAll:', e);
      }

      for (const p of paths) {
        try {
          revalidatePath(p);
          revalidated.push(p);
        } catch (e) {
          console.error(`revalidatePath('${p}') failed:`, e);
        }
      }

      // Also revalidate by tag
      try {
        revalidateTag('products');
        revalidated.push('tag:products');
      } catch (e) {
        console.error('revalidateTag("products") failed:', e);
      }
    } else if (path) {
      // Revalidate specific path
      try {
        revalidatePath(path);
        revalidated.push(path);
      } catch (e) {
        console.error(`revalidatePath('${path}') failed:`, e);
      }
    } else if (tag) {
      // Revalidate specific tag
      try {
        revalidateTag(tag);
        revalidated.push(`tag:${tag}`);
      } catch (e) {
        console.error(`revalidateTag('${tag}') failed:`, e);
      }
    } else {
      return NextResponse.json(
        { error: 'Provide path, tag, or purgeAll=true' },
        { status: 400 }
      );
    }

    return NextResponse.json({ revalidated, now: Date.now() });
  } catch (error) {
    console.error('Revalidation error:', error);
    return NextResponse.json({ error: 'Revalidation failed' }, { status: 500 });
  }
}
