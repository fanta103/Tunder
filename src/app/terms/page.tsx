import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Conditions générales de vente',
  description: 'Conditions générales de vente de Thunder 3D — Impression 3D Tunisie. Livraison, retours et politiques de paiement.',
  alternates: { canonical: '/terms' },
};

export default function TermsPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-3xl px-4 py-16">
        <h1 className="text-2xl sm:text-3xl font-bold mb-8">Conditions générales de vente</h1>
        <p className="text-sm text-thunder-dimmed mb-4">Dernière mise à jour : Juin 2025</p>

        <div className="prose prose-sm dark:prose-invert max-w-none space-y-6 text-thunder-dimmed">
          <section>
            <h2 className="text-lg font-semibold text-foreground">1. Généralités</h2>
            <p>Les présentes conditions générales de vente régissent les commandes passées sur le site Thunder 3D (thunder3d.vercel.app), boutique en ligne de produits imprimés en 3D basée à Nabeul, Tunisie. Toute commande implique l&apos;acceptation sans réserve des présentes conditions.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">2. Produits</h2>
            <p>Nos produits sont fabriqués par impression 3D (FDM et résine). Chaque pièce est unique et peut présenter de légères variations de couleur ou de finition inhérentes au procédé de fabrication. Les photos sont indicatives et peuvent différer légèrement du produit final. Les dimensions sont approximatives avec une tolérance de +/- 0.5mm.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">3. Prix</h2>
            <p>Tous les prix sont affichés en Dinars Tunisiens (TND) et incluent la TVA applicable. Thunder 3D se réserve le droit de modifier les prix à tout moment. Les produits sont facturés sur la base des tarifs en vigueur au moment de la commande.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">4. Paiement</h2>
            <p>Le paiement se fait exclusivement à la livraison (Cash On Delivery - COD). Le montant exact doit être préparé à l&apos;avance pour faciliter la livraison. Aucun paiement en ligne n&apos;est requis au moment de la commande.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">5. Livraison</h2>
            <p>La livraison est assurée partout en Tunisie. La livraison est gratuite dans les zones suivantes : Nabeul Centre, Soliman, Grombalia. Pour les autres gouvernorats, les frais de livraison sont de 8 TND. Le délai de livraison est généralement de 2 à 5 jours ouvrables selon la destination.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">6. Retours et échanges</h2>
            <p>En raison de la nature personnalisée de nos produits, les retours ne sont pas acceptés sauf en cas de défaut de fabrication ou de dommage lors de la livraison. En cas de problème, contactez-nous dans les 48 heures suivant la réception avec des photos du produit. Nous proposerons un échange ou un remboursement selon le cas.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">7. Produits personnalisés</h2>
            <p>Les produits personnalisés (gravure, couleur spéciale, design sur mesure) sont fabriqués spécifiquement pour vous. Toute commande de produit personnalisé est ferme et définitive. Aucun retour ou échange n&apos;est possible sauf en cas de défaut de fabrication. Vérifiez attentivement les détails de personnalisation avant de confirmer votre commande.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">8. Contact</h2>
            <p>Pour toute question concernant ces conditions ou pour passer commande, contactez-nous par WhatsApp au +216 50 036 264 ou via le formulaire de contact sur notre site.</p>
          </section>
        </div>

        <a href="/" className="inline-flex items-center gap-2 mt-8 text-sm text-thunder-accent hover:underline">
          ← Retour à la boutique
        </a>
      </div>
    </div>
  );
}
