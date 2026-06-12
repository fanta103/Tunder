import { Metadata } from 'next';
import { db } from '@/lib/db';
import { notFound } from 'next/navigation';
import { getCategorySEOById, getAllCategorySlugs, getCategoryIdBySlug, categorySEOMap } from '@/lib/category-seo';
import { getOptimizedImageUrl, isCloudinaryUrl } from '@/lib/cloudinary';
import Link from 'next/link';
import Image from 'next/image';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://thunder3d.vercel.app';

// Revalidate every 60 seconds so admin product order changes are reflected
export const revalidate = 60;

interface PageProps {
  params: Promise<{ slug: string }>;
}

// Generate static params for all category slugs
export async function generateStaticParams() {
  return getAllCategorySlugs().map(slug => ({ slug }));
}

// Generate metadata for each category page
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const catId = getCategoryIdBySlug(slug);
  const seo = catId ? getCategorySEOById(catId) : undefined;

  if (!seo) return { title: 'Catégorie non trouvée | Thunder 3D' };

  return {
    title: seo.metaTitle,
    description: seo.metaDescription,
    keywords: seo.keywords,
    alternates: {
      canonical: `${SITE_URL}/categories/${slug}`,
    },
    openGraph: {
      title: seo.metaTitle,
      description: seo.metaDescription,
      url: `${SITE_URL}/categories/${slug}`,
      siteName: 'Thunder 3D',
      images: [{ url: seo.ogImage, width: 1200, height: 630, alt: seo.h1 }],
      type: 'website',
      locale: 'fr_TN',
    },
    twitter: {
      card: 'summary_large_image',
      title: seo.metaTitle,
      description: seo.metaDescription,
      images: [seo.ogImage],
    },
  };
}

export default async function CategoryPage({ params }: PageProps) {
  const { slug } = await params;
  const catId = getCategoryIdBySlug(slug);
  const seo = catId ? getCategorySEOById(catId) : undefined;

  if (!catId || !seo) notFound();

  // Fetch products in this category from DB
  // Use case-insensitive match to handle DB inconsistencies (e.g. "Speciale" vs "speciale")
  let products: any[] = [];
  try {
    // First try exact match
    products = await db.product.findMany({
      where: { cat: catId },
      select: {
        id: true, name: true, nameAr: true, slug: true, cat: true, price: true,
        originalPrice: true, img: true, badge: true, badgeAr: true, stock: true,
        colors: { orderBy: { id: 'asc' } },
      },
      orderBy: [{ order: 'asc' }, { id: 'desc' }],
    });

    // If no products found, try case-insensitive match using raw query
    if (products.length === 0) {
      const rawProducts = await db.$queryRaw<
        { id: number; name: string; name_ar: string | null; slug: string; cat: string; price: number; original_price: number | null; img: string; badge: string | null; badge_ar: string | null; stock: number }[]
      >`SELECT id, name, name_ar, slug, cat, price, original_price, img, badge, badge_ar, stock FROM products WHERE LOWER(cat) = LOWER(${catId}) ORDER BY "order" ASC, id DESC`;
      
      if (rawProducts.length > 0) {
        // Fetch colors for these products
        const productIds = rawProducts.map(p => p.id);
        const colors = await db.productColor.findMany({
          where: { productId: { in: productIds } },
          orderBy: { id: 'asc' },
        });
        const colorsByProduct = new Map<number, typeof colors>();
        colors.forEach(c => {
          if (!colorsByProduct.has(c.productId)) colorsByProduct.set(c.productId, []);
          colorsByProduct.get(c.productId)!.push(c);
        });

        products = rawProducts.map(p => ({
          ...p,
          nameAr: p.name_ar,
          originalPrice: p.original_price,
          badgeAr: p.badge_ar,
          colors: colorsByProduct.get(p.id) || [],
        }));
      }
    }
  } catch {
    // Silently fail — products will be empty
  }

  // ItemList JSON-LD for category page (product carousel in SERPs)
  const itemListJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: seo.name,
    description: seo.metaDescription,
    numberOfItems: products.length,
    itemListElement: products.slice(0, 10).map((p, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      url: `${SITE_URL}/products/${p.slug}`,
      name: p.name,
    })),
  };

  // Breadcrumb JSON-LD
  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Accueil', item: SITE_URL },
      { '@type': 'ListItem', position: 2, name: seo.name, item: `${SITE_URL}/categories/${slug}` },
    ],
  };

  // Other categories for internal linking
  const otherCategories = Object.values(categorySEOMap).filter(c => c.id !== catId);

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemListJsonLd) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbJsonLd) }} />

      <div className="min-h-screen bg-background text-foreground">
        {/* Breadcrumb navigation */}
        <nav className="mx-auto max-w-7xl px-3 sm:px-4 pt-20 pb-2" aria-label="Fil d'Ariane">
          <ol className="flex items-center gap-1.5 text-xs text-thunder-dimmed">
            <li><Link href="/" className="hover:text-thunder-accent transition-colors">Accueil</Link></li>
            <li className="before:content-['/'] before:mx-1.5 before:text-thunder-dimmed/50">{seo.name}</li>
          </ol>
        </nav>

        {/* Category Header */}
        <header className="mx-auto max-w-7xl px-3 sm:px-4 py-6 sm:py-8">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-foreground mb-3">
            {seo.h1}
          </h1>
          <p className="text-sm sm:text-base text-thunder-dimmed max-w-3xl leading-relaxed">
            {seo.metaDescription}
          </p>
          <div className="flex items-center gap-2 mt-3 text-xs text-thunder-dimmed">
            <span>{products.length} produit{products.length !== 1 ? 's' : ''}</span>
            <span>•</span>
            <span>Livraison partout en Tunisie</span>
            <span>•</span>
            <span>Paiement à la livraison</span>
          </div>
        </header>

        {/* Product Grid — Server Rendered for Google! */}
        <section className="mx-auto max-w-7xl px-3 sm:px-4 pb-8" aria-label={`Produits ${seo.name}`}>
          {products.length === 0 ? (
            <div className="text-center py-12 text-thunder-dimmed">
              <p className="text-lg">Aucun produit dans cette catégorie pour le moment.</p>
              <p className="text-sm mt-2">Revenez bientôt ou <Link href="/" className="text-thunder-accent hover:underline">parcourez toutes nos catégories</Link>.</p>
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3 lg:gap-4">
              {products.map((product) => (
                <Link key={product.id} href={`/products/${product.slug}`} className="group">
                  <div className="rounded-xl border border-border bg-card overflow-hidden transition-all hover:border-thunder-accent/40 hover:shadow-lg hover:shadow-thunder-accent/5">
                    <div className="aspect-square relative bg-muted/30">
                      <Image
                        src={getOptimizedImageUrl(product.img, 400)}
                        alt={`${product.name} — Impression 3D Tunisie`}
                        fill
                        className="object-cover group-hover:scale-105 transition-transform duration-300"
                        sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
                        loading="lazy"
                        unoptimized={isCloudinaryUrl(product.img)}
                      />
                      {product.originalPrice && (
                        <span className="absolute top-1.5 left-1.5 bg-red-500 text-white text-[9px] px-1.5 py-0.5 rounded-full font-bold">
                          Promo
                        </span>
                      )}
                    </div>
                    <div className="p-2 sm:p-3">
                      <h3 className="text-xs sm:text-sm font-medium text-foreground line-clamp-2 group-hover:text-thunder-accent transition-colors">
                        {product.name}
                      </h3>
                      <div className="flex items-center gap-1.5 mt-1">
                        <span className="text-sm sm:text-base font-bold text-thunder-accent">{product.price} TND</span>
                        {product.originalPrice && (
                          <span className="text-[10px] sm:text-xs text-thunder-dimmed line-through">{product.originalPrice} TND</span>
                        )}
                      </div>
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        {/* Rich SEO Content Section */}
        <section className="mx-auto max-w-7xl px-3 sm:px-4 py-8 sm:py-12 bg-card/30" aria-label={`À propos de ${seo.name}`}>
          <h2 className="text-xl sm:text-2xl font-bold text-foreground mb-4">
            {seo.contentHeading}
          </h2>
          <div className="space-y-4 max-w-4xl">
            {seo.contentParagraphs.map((paragraph, i) => (
              <p key={i} className="text-sm sm:text-base text-thunder-dimmed leading-relaxed">
                {paragraph}
              </p>
            ))}
          </div>
        </section>

        {/* Internal Links to Other Categories */}
        <nav className="mx-auto max-w-7xl px-3 sm:px-4 py-6 sm:py-8 border-t border-border" aria-label="Autres catégories">
          <h2 className="text-lg font-bold text-foreground mb-3">Explorer nos autres catégories</h2>
          <div className="flex flex-wrap gap-2">
            {otherCategories.map(cat => (
              <Link
                key={cat.id}
                href={`/categories/${cat.slug}`}
                className="text-xs sm:text-sm px-3 py-1.5 rounded-full bg-thunder-accent/10 text-thunder-accent hover:bg-thunder-accent/20 transition-colors"
              >
                {cat.name}
              </Link>
            ))}
          </div>
        </nav>

        {/* Footer */}
        <footer className="border-t border-border bg-card/50 py-4">
          <div className="mx-auto max-w-7xl px-3 sm:px-4 text-center text-xs text-thunder-dimmed">
            © {new Date().getFullYear()} Thunder 3D — Impression 3D Tunisie
          </div>
        </footer>
      </div>
    </>
  );
}
