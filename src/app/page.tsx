import { Metadata } from 'next';
import { db } from '@/lib/db';
import { HomeClient } from './home-client';
import Link from 'next/link';
import { FAQJsonLd } from '@/components/thunder/json-ld';
import { getCategorySEOById } from '@/lib/category-seo';
import { optimizeCloudinaryVideoUrl } from '@/lib/cloudinary';
import { QueryClient, dehydrate } from '@tanstack/react-query';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://thunder3d.vercel.app';

// Revalidate homepage every 5 minutes — keeps product data fresh for SEO
export const revalidate = 300;

// Homepage metadata — optimized for top search keywords
export const metadata: Metadata = {
  title: 'Impression 3D Tunisie — Porte-clés & Gadgets Personnalisés | Thunder 3D',
  description: 'Boutique N°1 de gadgets imprimés en 3D en Tunisie. Porte-clés flexibles dès 8 TND, décoration, fidgets et personnalisés. Livraison partout en Tunisie.',
  keywords: [
    'impression 3D Tunisie', 'Thunder 3D', 'porte-clés flexible Tunisie', 'porte-clés 3D personnalisé',
    'décoration impression 3D Tunisie', 'fidget toy impression 3D', 'figurine anime impression 3D',
    'pièce personnalisée impression 3D', 'cadeau original Tunisie', 'impression 3D pas cher Tunisie',
    'service impression 3D Tunisie', 'prix impression 3D Tunisie', 'impression 3D sur mesure',
    'objet imprimé 3D Tunisie', 'cadeau personnalisé impression 3D', 'impression 3D Nabeul',
    'fidget anti-stress Tunisie', 'porte-clés TPU flexible', 'figurine manga 3D Tunisie',
    'boutique impression 3D Tunisie', 'achat impression 3d Tunisie', 'طباعة ثلاثية الأبعاد تونس',
  ],
  alternates: {
    canonical: SITE_URL,
  },
  openGraph: {
    title: 'Impression 3D Tunisie — Porte-clés & Gadgets Personnalisés | Thunder 3D',
    description: 'La boutique N°1 de gadgets imprimés en 3D en Tunisie. Porte-clés flexibles, décoration, fidgets et produits personnalisés. Livraison rapide partout en Tunisie.',
    url: SITE_URL,
    siteName: 'Thunder 3D',
    images: [{ url: 'https://res.cloudinary.com/dqj4f5dkg/image/upload/v1748790394/FlexiTiger_10_mixandmatch_jpg.jpg', width: 1200, height: 630, alt: 'Impression 3D Tunisie — Thunder 3D' }],
    type: 'website',
    locale: 'fr_TN',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Impression 3D Tunisie — Porte-clés & Gadgets Personnalisés | Thunder 3D',
    description: 'La boutique N°1 de gadgets imprimés en 3D en Tunisie. Livraison rapide partout en Tunisie.',
    images: ['https://res.cloudinary.com/dqj4f5dkg/image/upload/v1748790394/FlexiTiger_10_mixandmatch_jpg.jpg'],
  },
};

// FAQ data targeting key search queries
const faqData = [
  {
    question: 'Où acheter des porte-clés flexibles en Tunisie ?',
    answer: 'Thunder 3D est la boutique N°1 de porte-clés flexibles imprimés en 3D en Tunisie. Nous proposons une large gamme de porte-clés flexibles (renards, lions, tigres, dragons, et plus) à des prix abordables dès 8 TND. Livraison disponible partout en Tunisie avec paiement à la livraison.',
  },
  {
    question: 'Comment commander une pièce personnalisée en impression 3D ?',
    answer: 'Pour commander une pièce personnalisée en impression 3D, parcourez notre catégorie "3D Personnalisé" sur Thunder 3D. Vous pouvez personnaliser le texte gravé, la couleur et le design. Passez commande en ligne et recevez votre pièce personnalisée chez vous partout en Tunisie.',
  },
  {
    question: 'Quels produits en impression 3D sont disponibles en Tunisie ?',
    answer: 'Thunder 3D propose une large gamme de produits imprimés en 3D en Tunisie : porte-clés flexibles, décoration 3D (fleurs articulées, tableaux islamiques), gadgets et fidgets (clickers, pop-its), supports (sous-tasses, porte-cotons-tiges), figurines anime, et pièces personnalisées sur mesure.',
  },
  {
    question: 'Quelle est la livraison pour les produits impression 3D en Tunisie ?',
    answer: 'Thunder 3D livre partout en Tunisie. La livraison est gratuite à Nabeul Centre, Soliman et Grombalia. Pour les autres gouvernorats, les frais de livraison sont de 8 TND. Le paiement se fait à la livraison (COD).',
  },
  {
    question: 'Combien coûte un porte-clés flexible en impression 3D ?',
    answer: 'Les porte-clés flexibles imprimés en 3D chez Thunder 3D commencent à partir de 8 TND. Les prix varient selon le design et la complexité du modèle. Nous proposons régulièrement des offres spéciales et des packs à prix réduit.',
  },
  {
    question: 'Peut-on graver un nom sur un porte-clés 3D ?',
    answer: 'Oui ! Thunder 3D propose la personnalisation de porte-clés avec gravure de nom, prénom ou message. Indiquez votre texte de personnalisation lors de la commande et recevez un porte-clés unique imprimé en 3D.',
  },
];

export default async function Home() {
  // Prefetch critical data server-side and hydrate React Query cache
  // This eliminates client-side API roundtrip for products/categories → no skeleton → no CLS
  const queryClient = new QueryClient();
  let firstVideoUrl: string | null = null;

  try {
    // Fetch products (slim format matching /api/products?slim=1) with colors
    const [productsDB, categoriesDB, settingsDB] = await Promise.all([
      db.product.findMany({
        select: {
          id: true, name: true, nameAr: true, slug: true, cat: true,
          price: true, originalPrice: true, img: true, badge: true, badgeAr: true, stock: true,
          order: true, isGift: true, personalizable: true,
          colors: { orderBy: { id: 'asc' } },
          media: { select: { id: true, type: true, url: true, order: true }, orderBy: { order: 'asc' } },
        },
        orderBy: [{ order: 'asc' }, { id: 'asc' }],
      }),
      db.category.findMany({
        select: { id: true, name: true, nameAr: true, icon: true, order: true },
        orderBy: { order: 'asc' },
      }),
      db.siteSetting.findFirst(),
    ]);

    // Transform to match slim API response format exactly
    const slimProducts = productsDB.map((p) => ({
      id: p.id,
      name: p.name,
      nameAr: p.nameAr,
      slug: p.slug,
      cat: p.cat,
      price: p.price,
      originalPrice: p.originalPrice,
      img: p.img,
      badge: p.badge,
      badgeAr: p.badgeAr,
      stock: p.stock,
      order: p.order,
      isGift: p.isGift,
      personalizable: p.personalizable,
      colors: p.colors.map((c) => ({
        colorId: c.colorId,
        name: c.name,
        nameAr: c.nameAr,
        img: c.img,
      })),
      media: p.media.map((m) => ({
        id: m.id,
        type: m.type,
        url: m.url,
        order: m.order,
      })),
    }));

    // Pre-populate React Query cache — client will find data immediately
    queryClient.setQueryData(['products'], slimProducts);
    queryClient.setQueryData(['categories'], categoriesDB);
    if (settingsDB) queryClient.setQueryData(['settings'], settingsDB);

    // Find first hero video URL for <link rel="preload"> — starts download during HTML parsing
    const orderedCats = categoriesDB.filter(c => c.id !== 'all' && c.id !== 'custom3d');
    for (const cat of orderedCats) {
      if (firstVideoUrl) break;
      for (const p of slimProducts) {
        if (p.cat !== cat.id || firstVideoUrl) continue;
        for (const m of p.media) {
          if (m.type === 'video' && m.url) {
            firstVideoUrl = optimizeCloudinaryVideoUrl(m.url);
            break;
          }
        }
      }
    }
  } catch {
    // If DB fails, client will fall back to API fetching (existing behavior)
  }

  // Dehydrate the cache to pass to client
  const dehydratedState = dehydrate(queryClient);

  // SEO: Group products by category for structured content
  const seoProducts = queryClient.getQueryData<Array<{ id: number; name: string; slug: string; cat: string; price: number; img: string; badge: string | null }>>(['products']) || [];
  const seoCategories = queryClient.getQueryData<Array<{ id: string; name: string }>>(['categories']) || [];

  const productsByCategory = seoCategories.map(cat => ({
    ...cat,
    products: seoProducts.filter(p => p.cat === cat.id),
  }));

  return (
    <>
      {/* Preload first hero video — browser starts fetching during HTML parsing, before React hydrates */}
      {firstVideoUrl && (
        <link rel="preload" as="video" href={firstVideoUrl} />
      )}

      {/* Client-side interactive UI with pre-populated data */}
      <HomeClient dehydratedState={dehydratedState} />

      {/* SEO: Server-rendered crawlable content — hidden visually but readable by Google */}
      <div className="sr-only">
        <section aria-label="Nos produits en impression 3D">
          <h2>Impression 3D Tunisie — Nos Produits</h2>

          <p>
            Découvrez notre collection de produits imprimés en 3D en Tunisie. Porte-clés flexibles, décoration 3D,
            gadgets, fidgets et pièces personnalisées. Livraison rapide partout en Tunisie avec paiement à la livraison.
          </p>

          <div>
            {productsByCategory.map(cat => (
              <div key={cat.id}>
                <h3>{cat.name}</h3>
                <ul>
                  {cat.products.slice(0, 10).map(product => (
                    <li key={product.id}>
                      <Link href={`/products/${product.slug}`}>
                        {product.name} — {product.price} TND
                        {product.badge ? ` (${product.badge})` : ''}
                      </Link>
                    </li>
                  ))}
                  {cat.products.length > 10 && (
                    <li>
                      <Link href={`/categories/${getCategorySEOById(cat.id)?.slug || cat.id}`}>
                        Voir les {cat.products.length} produits
                      </Link>
                    </li>
                  )}
                </ul>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ Section — targets long-tail search queries */}
        <section aria-label="Questions fréquentes">
          <h2>Questions fréquentes — Impression 3D Tunisie</h2>
          <div>
            {faqData.map((faq, i) => (
              <div key={i}>
                <h3>{faq.question}</h3>
                <p>{faq.answer}</p>
              </div>
            ))}
          </div>
        </section>

        {/* SEO: Internal links for crawlability */}
        <nav aria-label="Liens internes">
          <h2>Explorer Thunder 3D</h2>
          <ul>
            <li><Link href="/categories/porte-cles-flexible">Porte-clés flexibles</Link></li>
            <li><Link href="/categories/decoration-3d">Maison & Décoration</Link></li>
            <li><Link href="/categories/gadgets-fidgets">Gadgets & Accessoires</Link></li>
            <li><Link href="/categories/piece-personnalisee">Pièces personnalisées</Link></li>
            <li><Link href="/categories/editions-speciales">Éditions spéciales</Link></li>
            <li><Link href="/categories/figurines-anime-manga">Anime & Manga</Link></li>
            <li><Link href="/impression-3d-tunisie">Impression 3D Tunisie</Link></li>
            <li><Link href="/privacy">Politique de confidentialité</Link></li>
            <li><Link href="/terms">Conditions générales</Link></li>
          </ul>
        </nav>
      </div>

      {/* FAQ JSON-LD for rich results in Google */}
      <FAQJsonLd faqs={faqData} />
    </>
  );
}
