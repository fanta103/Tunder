import { Metadata } from 'next';
import { db } from '@/lib/db';
import Link from 'next/link';
import Image from 'next/image';
import { categorySEOMap } from '@/lib/category-seo';
import { FAQJsonLd } from '@/components/thunder/json-ld';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://thunder3d.vercel.app';

export const metadata: Metadata = {
  title: 'Service Impression 3D sur Mesure Tunisie — Devis Gratuit | Thunder 3D',
  description: 'Impression 3D Tunisie — Thunder 3D, la boutique N°1 de produits imprimés en 3D en Tunisie. Porte-clés flexibles, décoration 3D, fidgets anti-stress, figurines anime et pièces personnalisées. Livraison rapide partout en Tunisie. Paiement à la livraison.',
  keywords: [
    'impression 3D Tunisie', 'impression 3d pas cher Tunisie', 'service impression 3d Tunisie',
    'prix impression 3d Tunisie', 'objet imprimé 3D Tunisie', 'achat impression 3d Tunisie',
    'cadeau original Tunisie', 'impression 3d sur mesure', 'boutique impression 3D Tunisie',
    'طباعة ثلاثية الأبعاد تونس',
  ],
  alternates: {
    canonical: `${SITE_URL}/impression-3d-tunisie`,
  },
  openGraph: {
    title: 'Impression 3D Tunisie — Boutique N°1 Produits 3D',
    description: 'La boutique N°1 de produits imprimés en 3D en Tunisie. Porte-clés flexibles, décoration, fidgets et pièces personnalisées. Livraison rapide partout en Tunisie.',
    url: `${SITE_URL}/impression-3d-tunisie`,
    siteName: 'Thunder 3D',
    images: [{ url: 'https://res.cloudinary.com/dqj4f5dkg/image/upload/v1748790394/FlexiTiger_10_mixandmatch_jpg.jpg', width: 1200, height: 630, alt: 'Impression 3D Tunisie — Thunder 3D' }],
    type: 'website',
    locale: 'fr_TN',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Impression 3D Tunisie — Boutique N°1 Produits 3D',
    description: 'La boutique N°1 de produits imprimés en 3D en Tunisie. Livraison rapide partout en Tunisie.',
    images: ['https://res.cloudinary.com/dqj4f5dkg/image/upload/v1748790394/FlexiTiger_10_mixandmatch_jpg.jpg'],
  },
};

const faqData = [
  {
    question: 'Qu\'est-ce que l\'impression 3D et comment ça fonctionne en Tunisie ?',
    answer: 'L\'impression 3D est une technologie de fabrication additive qui crée des objets couche par couche à partir d\'un modèle numérique. En Tunisie, Thunder 3D utilise des imprimantes FDM et résine pour produire des objets en plastique (PLA, TPU flexible, PETG). Cette technologie permet de créer des pièces uniques et personnalisées sans moule ni outillage coûteux.',
  },
  {
    question: 'Combien coûte un objet imprimé en 3D en Tunisie ?',
    answer: 'Les prix chez Thunder 3D commencent à partir de 5 TND pour les petits gadgets et fidgets, 8 TND pour les porte-clés flexibles, et varient selon la taille et la complexité du modèle. La livraison est gratuite à Nabeul Centre, Soliman et Grombalia, et à 8 TND pour les autres gouvernorats. Paiement à la livraison disponible.',
  },
  {
    question: 'Peut-on commander une pièce personnalisée en impression 3D en Tunisie ?',
    answer: 'Oui ! Thunder 3D propose un service de pièces personnalisées sur mesure. Vous pouvez commander des objets avec gravure de nom, des pièces de remplacement, des prototypes, ou tout autre objet 3D personnalisé. Envoyez-nous votre idée par WhatsApp et nous vous enverrons un devis gratuit.',
  },
  {
    question: 'Quelle est la qualité des produits imprimés en 3D ?',
    answer: 'Thunder 3D utilise des imprimantes de dernière génération avec une précision allant jusqu\'à 0.1mm. Nos produits en TPU flexible sont résistants et durables, tandis que nos figurines en résine offrent des détails haute définition. Chaque produit est contrôlé qualité avant expédition.',
  },
  {
    question: 'Quels types de produits sont disponibles en impression 3D en Tunisie ?',
    answer: 'Thunder 3D propose 6 catégories de produits : porte-clés flexibles (TPU), décoration 3D (fleurs articulées, vases, tableaux), gadgets et fidgets anti-stress, pièces personnalisées sur mesure, figurines anime et manga, et éditions spéciales limitées.',
  },
  {
    question: 'Comment se fait la livraison des produits impression 3D en Tunisie ?',
    answer: 'Thunder 3D livre partout en Tunisie via des services de livraison partenaires. La livraison est gratuite à Nabeul Centre, Soliman et Grombalia. Pour les autres villes, les frais sont de 8 TND. Le paiement se fait à la livraison (COD). Délai de livraison typique : 2-5 jours ouvrables.',
  },
];

export default async function Impression3DTunisiePage() {
  // Fetch some products for display
  let featuredProducts: any[] = [];
  try {
    featuredProducts = await db.product.findMany({
      select: { id: true, name: true, slug: true, price: true, img: true, cat: true },
      orderBy: { id: 'asc' },
      take: 8,
    });
  } catch {}

  const categories = Object.values(categorySEOMap);

  return (
    <>
      <FAQJsonLd faqs={faqData} />

      <div className="min-h-screen bg-background text-foreground">
        {/* Hero */}
        <header className="mx-auto max-w-7xl px-3 sm:px-4 pt-20 sm:pt-24 pb-8 sm:pb-12">
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-bold text-foreground mb-4 leading-tight">
            Impression 3D Tunisie — <span className="text-thunder-accent">Thunder 3D</span>
          </h1>
          <p className="text-base sm:text-lg text-thunder-dimmed max-w-3xl leading-relaxed">
            La boutique N°1 de produits imprimés en 3D en Tunisie. Porte-clés flexibles, décoration 3D,
            fidgets anti-stress, figurines anime et pièces personnalisées sur mesure. Livraison rapide
            partout en Tunisie avec paiement à la livraison.
          </p>
          <div className="flex flex-wrap gap-3 mt-6">
            <Link href="/" className="inline-flex items-center px-5 py-2.5 rounded-lg bg-thunder-accent text-white font-medium hover:bg-thunder-accent-light transition-colors">
              Voir nos produits
            </Link>
            <a href="https://wa.me/21650036264" target="_blank" rel="noopener noreferrer" className="inline-flex items-center px-5 py-2.5 rounded-lg border border-thunder-accent text-thunder-accent font-medium hover:bg-thunder-accent/10 transition-colors">
              Demander un devis gratuit
            </a>
          </div>
        </header>

        {/* Categories Grid */}
        <section className="mx-auto max-w-7xl px-3 sm:px-4 py-8" aria-label="Nos catégories de produits 3D">
          <h2 className="text-xl sm:text-2xl font-bold text-foreground mb-6">Nos Catégories de Produits 3D</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {categories.map(cat => (
              <Link key={cat.id} href={`/categories/${cat.slug}`} className="group rounded-xl border border-border bg-card p-5 hover:border-thunder-accent/40 hover:shadow-lg transition-all">
                <h3 className="text-base sm:text-lg font-semibold text-thunder-accent group-hover:underline mb-2">
                  {cat.name}
                </h3>
                <p className="text-xs sm:text-sm text-thunder-dimmed line-clamp-3">
                  {cat.metaDescription}
                </p>
                <span className="inline-block mt-3 text-xs text-thunder-accent font-medium">
                  Découvrir →
                </span>
              </Link>
            ))}
          </div>
        </section>

        {/* Main Content — Rich text for SEO */}
        <section className="mx-auto max-w-7xl px-3 sm:px-4 py-8 sm:py-12 bg-card/30" aria-label="À propos de l'impression 3D en Tunisie">
          <h2 className="text-xl sm:text-2xl font-bold text-foreground mb-4">
            Impression 3D en Tunisie — Le Guide Complet
          </h2>
          <div className="space-y-4 max-w-4xl text-sm sm:text-base text-thunder-dimmed leading-relaxed">
            <p>
              L&apos;impression 3D en Tunisie connaît une croissance rapide, et Thunder 3D se positionne comme le leader
              de la vente de produits imprimés en 3D en ligne. Basée à Nabeul, notre boutique propose une gamme complète
              d&apos;objets fabriqués par fabrication additive : du porte-clés flexible en TPU à la figurine anime en résine
              haute définition, en passant par la décoration 3D design et les gadgets anti-stress.
            </p>
            <p>
              Contrairement à l&apos;impression traditionnelle, l&apos;impression 3D permet de créer des objets aux formes complexes
              et personnalisées sans coûts d&apos;outillage. Cette technologie ouvre des possibilités infinies : pièces de
              remplacement sur mesure, prototypes fonctionnels, objets décoratifs impossibles à mouler, et cadeaux
              personnalisés uniques. En Tunisie, Thunder 3D démocratise cette technologie en rendant les produits 3D
              accessibles à tous les budgets.
            </p>
            <p>
              Notre processus de fabrication utilise des matériaux de qualité : PLA biodégradable pour les objets rigides,
              TPU flexible pour les porte-clés et fidgets, et résine pour les figurines haute définition. Chaque produit
              est imprimé avec soin, contrôlé qualité, et expédié avec attention. La livraison est disponible dans tous
              les gouvernorats tunisiens avec paiement à la livraison (COD).
            </p>
            <p>
              Que vous cherchiez un cadeau original en Tunisie, une pièce personnalisée sur mesure, ou simplement
              un gadget fun imprimé en 3D, Thunder 3D a ce qu&apos;il vous faut. Explorez nos catégories ci-dessus
              ou contactez-nous pour discuter de votre projet personnalisé.
            </p>
          </div>
        </section>

        {/* Featured Products */}
        {featuredProducts.length > 0 && (
          <section className="mx-auto max-w-7xl px-3 sm:px-4 py-8" aria-label="Produits populaires">
            <h2 className="text-xl sm:text-2xl font-bold text-foreground mb-6">Produits Populaires en Impression 3D</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2 sm:gap-3 lg:gap-4">
              {featuredProducts.map(product => (
                <Link key={product.id} href={`/products/${product.slug}`} className="group rounded-xl border border-border bg-card overflow-hidden hover:border-thunder-accent/40 transition-all">
                  <div className="aspect-square bg-muted/30">
                    <Image src={product.img} alt={`${product.name} — Impression 3D Tunisie`} width={400} height={400} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" loading="lazy" style={{ width: '100%', height: 'auto' }} />
                  </div>
                  <div className="p-2 sm:p-3">
                    <h3 className="text-xs sm:text-sm font-medium text-foreground line-clamp-2 group-hover:text-thunder-accent transition-colors">{product.name}</h3>
                    <span className="text-sm font-bold text-thunder-accent">{product.price} TND</span>
                  </div>
                </Link>
              ))}
            </div>
          </section>
        )}

        {/* FAQ Section */}
        <section className="mx-auto max-w-7xl px-3 sm:px-4 py-8 sm:py-12 bg-card/30" aria-label="Questions fréquentes impression 3D">
          <h2 className="text-xl sm:text-2xl font-bold text-foreground mb-6">
            Questions fréquentes — Impression 3D Tunisie
          </h2>
          <div className="space-y-4 max-w-4xl">
            {faqData.map((faq, i) => (
              <div key={i} className="rounded-lg border border-border bg-card/50 p-4">
                <h3 className="text-sm sm:text-base font-semibold text-foreground mb-2">{faq.question}</h3>
                <p className="text-xs sm:text-sm text-thunder-dimmed leading-relaxed">{faq.answer}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Cities section for local SEO */}
        <section className="mx-auto max-w-7xl px-3 sm:px-4 py-6 border-t border-border" aria-label="Villes desservies">
          <h2 className="text-lg font-bold text-foreground mb-3">Impression 3D — Livraison dans toute la Tunisie</h2>
          <p className="text-xs sm:text-sm text-thunder-dimmed leading-relaxed mb-3">
            Thunder 3D livre des produits imprimés en 3D dans tous les gouvernorats tunisiens : Tunis, Ariana, Ben Arous,
            Manouba, Nabeul, Zaghouan, Bizerte, Béja, Jendouba, Le Kef, Siliana, Sousse, Monastir, Mahdia, Sfax,
            Kairouan, Kasserine, Sidi Bouzid, Gabès, Médenine, Tataouine, Gafsa, Tozeur, Kébili.
          </p>
          <div className="flex flex-wrap gap-2">
            <Link href="/" className="text-xs px-3 py-1.5 rounded-full bg-thunder-accent/10 text-thunder-accent hover:bg-thunder-accent/20 transition-colors">
              Retour à la boutique
            </Link>
            <Link href="/categories/porte-cles-flexible" className="text-xs px-3 py-1.5 rounded-full bg-thunder-accent/10 text-thunder-accent hover:bg-thunder-accent/20 transition-colors">
              Porte-clés flexible
            </Link>
            <Link href="/categories/decoration-3d" className="text-xs px-3 py-1.5 rounded-full bg-thunder-accent/10 text-thunder-accent hover:bg-thunder-accent/20 transition-colors">
              Décoration 3D
            </Link>
            <Link href="/categories/gadgets-fidgets" className="text-xs px-3 py-1.5 rounded-full bg-thunder-accent/10 text-thunder-accent hover:bg-thunder-accent/20 transition-colors">
              Fidgets anti-stress
            </Link>
            <Link href="/privacy" className="text-xs px-3 py-1.5 rounded-full bg-card border border-border text-thunder-dimmed hover:text-thunder-accent transition-colors">
              Politique de confidentialité
            </Link>
            <Link href="/terms" className="text-xs px-3 py-1.5 rounded-full bg-card border border-border text-thunder-dimmed hover:text-thunder-accent transition-colors">
              Conditions générales
            </Link>
          </div>
        </section>

        <footer className="border-t border-border bg-card/50 py-4">
          <div className="mx-auto max-w-7xl px-3 sm:px-4 text-center text-xs text-thunder-dimmed">
            © {new Date().getFullYear()} Thunder 3D — Impression 3D Tunisie
          </div>
        </footer>
      </div>
    </>
  );
}
