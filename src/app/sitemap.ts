import { MetadataRoute } from 'next';
import { db } from '@/lib/db';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = 'https://thunder3d.vercel.app';

  try {
    // Fetch products and categories
    const products = await db.product.findMany({
      select: { slug: true, updatedAt: true },
    });
    const categories = await db.category.findMany();

    const productUrls = products.map((p) => ({
      url: `${baseUrl}/product/${p.slug}`,
      lastModified: p.updatedAt,
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    }));

    const categoryUrls = categories.map((c) => ({
      url: `${baseUrl}/category/${c.id}`,
      lastModified: new Date(),
      changeFrequency: 'weekly' as const,
      priority: 0.7,
    }));

    return [
      {
        url: baseUrl,
        lastModified: new Date(),
        changeFrequency: 'daily',
        priority: 1.0,
      },
      ...productUrls,
      ...categoryUrls,
    ];
  } catch (error) {
    // Fallback: return just the base URL if database is not available at build time
    console.error('Sitemap generation error (will work at runtime):', error);
    return [
      {
        url: baseUrl,
        lastModified: new Date(),
        changeFrequency: 'daily',
        priority: 1.0,
      },
    ];
  }
}
