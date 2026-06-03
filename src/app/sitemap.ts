import { MetadataRoute } from 'next';
import { db } from '@/lib/db';

const SITE_URL = 'https://thunder3d.vercel.app';

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  try {
    // Fetch all products and categories from database
    const [products, categories] = await Promise.all([
      db.product.findMany({
        select: { slug: true, updatedAt: true },
        orderBy: { updatedAt: 'desc' },
      }),
      db.category.findMany({
        select: { id: true, name: true },
      }),
    ]);

    // Static pages — important for SEO
    const staticPages: MetadataRoute.Sitemap = [
      {
        url: SITE_URL,
        lastModified: new Date('2025-01-01'),
        changeFrequency: 'daily',
        priority: 1.0,
      },
      {
        url: `${SITE_URL}/contact`,
        lastModified: new Date('2025-01-01'),
        changeFrequency: 'monthly',
        priority: 0.6,
      },
    ];

    // Category pages — use query params since categories don't have dedicated routes yet
    // Include keyword-rich URLs by adding category name hint
    const categoryPages: MetadataRoute.Sitemap = categories.map((cat) => ({
      url: `${SITE_URL}/?cat=${encodeURIComponent(cat.id)}`,
      lastModified: new Date('2025-01-01'),
      changeFrequency: 'weekly' as const,
      priority: 0.8,
    }));

    // Product pages - these are the most important for SEO
    const productPages: MetadataRoute.Sitemap = products.map((product) => ({
      url: `${SITE_URL}/products/${product.slug}`,
      lastModified: product.updatedAt,
      changeFrequency: 'weekly' as const,
      priority: 0.9,
    }));

    return [...staticPages, ...categoryPages, ...productPages];
  } catch (error) {
    console.error('Error generating sitemap:', error);
    // Return at least the homepage if DB fails
    return [
      {
        url: SITE_URL,
        lastModified: new Date('2025-01-01'),
        changeFrequency: 'daily',
        priority: 1.0,
      },
    ];
  }
}
