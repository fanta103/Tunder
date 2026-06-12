import { Metadata } from 'next';
import { db } from '@/lib/db';
import { notFound } from 'next/navigation';
import { ProductDetailClient } from './client';
import { getCategorySEOById } from '@/lib/category-seo';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://thunder3d.vercel.app';

interface PageProps {
  params: Promise<{ slug: string }>;
}

// Generate static params for all products at build time
export async function generateStaticParams() {
  try {
    const products = await db.product.findMany({
      select: { slug: true },
    });
    return products.map((p) => ({ slug: p.slug }));
  } catch {
    return [];
  }
}

// Revalidate product pages every 60 seconds (ISR) — price changes appear within 1 minute
// Admin updates also trigger immediate revalidation via revalidatePath()
export const revalidate = 60;

// Generate metadata for each product page (SEO critical)
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  
  try {
    const product = await db.product.findUnique({
      where: { slug },
      include: {
        colors: { orderBy: { id: 'asc' } },
        media: { orderBy: { order: 'asc' } },
      },
    });

    if (!product) return { title: 'Produit non trouvé | Thunder 3D' };

    const title = `${product.name} — ${product.price} TND`;
    const description = product.desc
      ? `${product.desc.length > 155 ? product.desc.substring(0, product.desc.lastIndexOf(' ', 155)) : product.desc} — Achetez ${product.name} à ${product.price} TND. Impression 3D Tunisie. Livraison partout en Tunisie.`
      : `Achetez ${product.name} à ${product.price} TND. Impression 3D Tunisie — Gadgets et objets imprimés en 3D en Tunisie. Livraison disponible partout en Tunisie.`;

    return {
      title,
      description,
      keywords: [
        product.name,
        `impression 3D Tunisie`,
        `${product.name} Tunisie`,
        'gadget 3D Tunisie',
        product.cat,
        'Thunder 3D',
        'achat en ligne Tunisie',
        'porte-clés 3D Tunisie',
        'fidget 3D Tunisie',
        `impression 3D ${product.cat}`,
      ],
      alternates: {
        canonical: `${SITE_URL}/products/${slug}`,
      },
      openGraph: {
        title: `${product.name} — Impression 3D Tunisie`,
        description,
        url: `${SITE_URL}/products/${slug}`,
        siteName: 'Thunder 3D',
        images: product.img
          ? [{ url: product.img, width: 1200, height: 630, alt: product.name }]
          : [],
        type: 'website' as const,
      },
      twitter: {
        card: 'summary_large_image',
        title,
        description,
        images: product.img ? [product.img] : [],
      },
    };
  } catch {
    return { title: 'Produit | Thunder 3D' };
  }
}

// JSON-LD structured data for product — includes dynamic aggregateRating from real reviews
function getProductJsonLd(
  product: NonNullable<Awaited<ReturnType<typeof db.product.findUnique>>>,
  reviewsData: { rating: number }[]
) {
  const priceTND = (product.price / 1).toFixed(2);
  const originalPrice = product.originalPrice ? (product.originalPrice / 1).toFixed(2) : null;

  // Build aggregateRating from real reviews
  const aggregateRating = reviewsData.length > 0 ? {
    '@type': 'AggregateRating',
    ratingValue: (reviewsData.reduce((sum, r) => sum + r.rating, 0) / reviewsData.length).toFixed(1),
    reviewCount: reviewsData.length,
    bestRating: '5',
    worstRating: '1',
  } : undefined;

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.desc || `${product.name} - Impression 3D Tunisie`,
    image: product.img || '',
    url: `${SITE_URL}/products/${product.slug}`,
    sku: `TH3D-${product.id}`,
    brand: {
      '@type': 'Brand',
      name: 'Thunder 3D',
    },
    ...(aggregateRating && { aggregateRating }),
    offers: {
      '@type': 'Offer',
      url: `${SITE_URL}/products/${product.slug}`,
      priceCurrency: 'TND',
      price: priceTND,
      priceValidUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      availability: product.stock > 0
        ? 'https://schema.org/InStock'
        : 'https://schema.org/OutOfStock',
      seller: {
        '@type': 'Organization',
        name: 'Thunder 3D',
      },
      ...(originalPrice && {
        priceSpecification: {
          '@type': 'PriceSpecification',
          price: originalPrice,
          priceCurrency: 'TND',
        },
      }),
    },
  };
}

function getBreadcrumbJsonLd(product: NonNullable<Awaited<ReturnType<typeof db.product.findUnique>>>) {
  const catSEO = getCategorySEOById(product.cat);
  const catUrl = catSEO ? `${SITE_URL}/categories/${catSEO.slug}` : `${SITE_URL}/?cat=${product.cat}`;
  const catName = catSEO?.name || product.cat;

  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Accueil',
        item: SITE_URL,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: catName,
        item: catUrl,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: product.name,
        item: `${SITE_URL}/products/${product.slug}`,
      },
    ],
  };
}

export default async function ProductPage({ params }: PageProps) {
  const { slug } = await params;
  
  let product;
  try {
    product = await db.product.findUnique({
      where: { slug },
      include: {
        colors: { orderBy: { id: 'asc' } },
        media: { orderBy: { order: 'asc' } },
        reviews: true,
        _count: { select: { reviews: true } },
      },
    });
  } catch {
    notFound();
  }

  if (!product) notFound();

  const productJsonLd = getProductJsonLd(product as any, (product as any).reviews || []);
  const breadcrumbJsonLd = getBreadcrumbJsonLd(product as any);

  return (
    <>
      {/* JSON-LD Structured Data for SEO */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }}
      />
      
      {/* Client-side interactive product detail */}
      <ProductDetailClient product={JSON.parse(JSON.stringify(product))} />
    </>
  );
}
