import { db } from '@/lib/db';
import { HomeClient } from './home-client';
import Link from 'next/link';
import { FAQJsonLd } from '@/components/thunder/json-ld';
import { getCategorySEOById } from '@/lib/category-seo';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://thunder3d.vercel.app';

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
  // Fetch products and categories server-side for SEO crawlability
  let products: { id: number; name: string; slug: string; cat: string; price: number; img: string; badge: string | null }[] = [];
  let categories: { id: string; name: string; nameAr: string | null; icon: string }[] = [];

  try {
    const [productsDB, categoriesDB] = await Promise.all([
      db.product.findMany({
        select: { id: true, name: true, slug: true, cat: true, price: true, img: true, badge: true },
        orderBy: { id: 'asc' },
      }),
      db.category.findMany({
        select: { id: true, name: true, nameAr: true, icon: true },
        orderBy: { order: 'asc' },
      }),
    ]);
    products = productsDB;
    categories = categoriesDB;
  } catch {
    // If DB fails, still render the client page (it fetches its own data)
  }

  // Group products by category for structured SEO content
  const productsByCategory = categories.map(cat => ({
    ...cat,
    products: products.filter(p => p.cat === cat.id),
  }));

  return (
    <>
      {/* Client-side interactive UI */}
      <HomeClient />

      {/* SEO: Server-rendered crawlable content — visible to Google, below the fold for users */}
      <section className="mx-auto max-w-7xl px-3 sm:px-4 py-8 sm:py-12 bg-card/30" aria-label="Nos produits en impression 3D">
        <h2 className="text-xl sm:text-2xl font-bold text-foreground mb-6">
          Impression 3D Tunisie — Nos Produits
        </h2>
        <p className="text-sm text-thunder-dimmed mb-6 max-w-3xl">
          Découvrez notre collection de produits imprimés en 3D en Tunisie. Porte-clés flexibles, décoration 3D,
          gadgets, fidgets et pièces personnalisées. Livraison rapide partout en Tunisie avec paiement à la livraison.
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {productsByCategory.map(cat => (
            <div key={cat.id}>
              <h3 className="text-base font-semibold text-thunder-accent mb-3">
                {cat.name}
              </h3>
              <ul className="space-y-1.5">
                {cat.products.slice(0, 10).map(product => (
                  <li key={product.id}>
                    <Link
                      href={`/products/${product.slug}`}
                      className="text-sm text-thunder-dimmed hover:text-thunder-accent transition-colors"
                    >
                      {product.name} — {product.price} TND
                      {product.badge ? ` (${product.badge})` : ''}
                    </Link>
                  </li>
                ))}
                {cat.products.length > 10 && (
                  <li>
                    <Link href={`/categories/${getCategorySEOById(cat.id)?.slug || cat.id}`} className="text-xs text-thunder-accent hover:underline">
                      Voir les {cat.products.length} produits →
                    </Link>
                  </li>
                )}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ Section — targets long-tail search queries */}
      <section className="mx-auto max-w-7xl px-3 sm:px-4 py-8 sm:py-12" aria-label="Questions fréquentes">
        <h2 className="text-xl sm:text-2xl font-bold text-foreground mb-6">
          Questions fréquentes — Impression 3D Tunisie
        </h2>
        <div className="space-y-4">
          {faqData.map((faq, i) => (
            <div key={i} className="rounded-lg border border-border bg-card/50 p-4">
              <h3 className="text-sm sm:text-base font-semibold text-foreground mb-2">{faq.question}</h3>
              <p className="text-xs sm:text-sm text-thunder-dimmed leading-relaxed">{faq.answer}</p>
            </div>
          ))}
        </div>
      </section>

      {/* SEO: Internal links for crawlability */}
      <nav className="mx-auto max-w-7xl px-3 sm:px-4 py-6 border-t border-border" aria-label="Liens internes">
        <h2 className="text-lg font-bold text-foreground mb-3">Explorer Thunder 3D</h2>
        <div className="flex flex-wrap gap-2">
          <Link href="/categories/porte-cles-flexible" className="text-xs px-3 py-1.5 rounded-full bg-thunder-accent/10 text-thunder-accent hover:bg-thunder-accent/20 transition-colors">
            Porte-clés flexibles
          </Link>
          <Link href="/categories/decoration-3d" className="text-xs px-3 py-1.5 rounded-full bg-thunder-accent/10 text-thunder-accent hover:bg-thunder-accent/20 transition-colors">
            Décoration 3D
          </Link>
          <Link href="/categories/gadgets-fidgets" className="text-xs px-3 py-1.5 rounded-full bg-thunder-accent/10 text-thunder-accent hover:bg-thunder-accent/20 transition-colors">
            Gadgets & Fidgets
          </Link>
          <Link href="/categories/piece-personnalisee" className="text-xs px-3 py-1.5 rounded-full bg-thunder-accent/10 text-thunder-accent hover:bg-thunder-accent/20 transition-colors">
            Pièces personnalisées
          </Link>
          <Link href="/categories/editions-speciales" className="text-xs px-3 py-1.5 rounded-full bg-thunder-accent/10 text-thunder-accent hover:bg-thunder-accent/20 transition-colors">
            Éditions spéciales
          </Link>
          <Link href="/categories/figurines-anime-manga" className="text-xs px-3 py-1.5 rounded-full bg-thunder-accent/10 text-thunder-accent hover:bg-thunder-accent/20 transition-colors">
            Anime & Manga
          </Link>
          <Link href="/impression-3d-tunisie" className="text-xs px-3 py-1.5 rounded-full bg-thunder-accent/10 text-thunder-accent hover:bg-thunder-accent/20 transition-colors">
            Impression 3D Tunisie
          </Link>
          <Link href="/privacy" className="text-xs px-3 py-1.5 rounded-full bg-card border border-border text-thunder-dimmed hover:text-thunder-accent transition-colors">
            Politique de confidentialité
          </Link>
          <Link href="/terms" className="text-xs px-3 py-1.5 rounded-full bg-card border border-border text-thunder-dimmed hover:text-thunder-accent transition-colors">
            Conditions générales
          </Link>
        </div>
      </nav>

      {/* FAQ JSON-LD for rich results in Google */}
      <FAQJsonLd faqs={faqData} />
    </>
  );
}
