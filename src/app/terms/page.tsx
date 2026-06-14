import { Metadata } from 'next';
import Link from 'next/link';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://thunder3d.vercel.app';

export const metadata: Metadata = {
  title: 'Conditions Générales de Vente',
  description: 'Conditions générales de vente de Thunder 3D — Impression 3D Tunisie. Informations sur les commandes, la livraison, les retours et le paiement à la livraison.',
  alternates: {
    canonical: `${SITE_URL}/terms`,
  },
};

export default function TermsPage() {
  const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'thunder3d.vercel.app';

  return (
    <div className="min-h-screen bg-background text-foreground">
      <nav className="mx-auto max-w-4xl px-3 sm:px-4 pt-20 pb-2" aria-label="Fil d'Ariane">
        <ol className="flex items-center gap-1.5 text-xs text-thunder-dimmed">
          <li><Link href="/" className="hover:text-thunder-accent transition-colors">Accueil</Link></li>
          <li className="before:content-['/'] before:mx-1.5 before:text-thunder-dimmed/50">Conditions Générales de Vente</li>
        </ol>
      </nav>

      <article className="mx-auto max-w-4xl px-3 sm:px-4 py-8 sm:py-12">
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-6">Conditions Générales de Vente</h1>
        <p className="text-xs text-thunder-dimmed mb-8">Dernière mise à jour : Juin 2025</p>

        <div className="space-y-6 text-sm sm:text-base text-thunder-dimmed leading-relaxed">
          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3">1. Objet</h2>
            <p>
              Les présentes conditions générales de vente (&quot;CGV&quot;) régissent les ventes de produits imprimés en 3D
              effectuées par Thunder 3D via son site web {SITE_URL}. Toute commande implique l&apos;acceptation
              sans réserve des présentes CGV.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3">2. Produits</h2>
            <p>
              Thunder 3D propose des produits imprimés en 3D fabriqués en Tunisie : porte-clés flexibles (TPU),
              décoration 3D, gadgets et fidgets anti-stress, figurines anime et manga, pièces personnalisées sur
              mesure, et éditions spéciales limitées. Les photos et descriptions des produits sont aussi fidèles que
              possible, mais des variations mineures de couleur et de finition peuvent exister en raison du processus
              d&apos;impression 3D.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3">3. Prix</h2>
            <p>
              Tous les prix sont affichés en Dinars Tunisiens (TND) TTC. Thunder 3D se réserve le droit de modifier
              les prix à tout moment. Les produits sont facturés sur la base des tarifs en vigueur au moment de la
              validation de la commande.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3">4. Commande</h2>
            <p>
              Le client passe commande via le site web en sélectionnant les produits, les options de personnalisation
              le cas échéant, et en remplissant ses coordonnées de livraison. Thunder 3D se réserve le droit de
              refuser ou d&apos;annuler toute commande en cas de litige antérieur, de données erronées, ou de
              stock insuffisant.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3">5. Paiement</h2>
            <p>
              Le paiement s&apos;effectue à la livraison (Cash On Delivery — COD). Le client règle le montant total
              de la commande au livreur lors de la réception du colis. Aucun paiement en ligne n&apos;est requis
              lors de la passation de commande.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3">6. Livraison</h2>
            <ul className="list-disc pl-6 space-y-1.5 mb-3">
              <li><strong>Livraison gratuite :</strong> Nabeul Centre, Soliman et Grombalia</li>
              <li><strong>Livraison payante :</strong> 8 TND pour les autres gouvernorats tunisiens</li>
              <li><strong>Délai de livraison :</strong> 2 à 5 jours ouvrables selon la destination</li>
              <li><strong>Zone de livraison :</strong> Tous les gouvernorats de Tunisie</li>
            </ul>
            <p>
              Thunder 3D ne peut être tenu responsable des retards de livraison imputables aux services de livraison
              tiers ou à des cas de force majeure.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3">7. Produits personnalisés</h2>
            <p>
              Les produits personnalisés (gravure de nom, design sur mesure, pièces de remplacement) sont fabriqués
              sur demande. Le client doit valider le design ou la description avant fabrication. Une fois la fabrication
              commencée, aucune annulation ou modification n&apos;est possible pour les produits personnalisés.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3">8. Retours et échanges</h2>
            <p>
              En raison de la nature personnalisée des produits imprimés en 3D, les retours ne sont acceptés que
              en cas de produit défectueux ou ne correspondant pas à la description. Le client doit signaler tout
              problème dans les 48 heures suivant la réception, avec photos à l&apos;appui, via WhatsApp au
              +216 50 036 264. Les produits personnalisés avec gravure ou design spécifique ne sont ni repris
              ni échangés, sauf défaut de fabrication.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3">9. Garantie</h2>
            <p>
              Nos produits imprimés en 3D sont garantis contre les défauts de fabrication. La garantie ne couvre
              pas les dommages causés par une utilisation inappropriée, une exposition prolongée à la chaleur
              excessive ou à la lumière directe du soleil, ou l&apos;usure normale du produit.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3">10. Propriété intellectuelle</h2>
            <p>
              Tous les designs, modèles et fichiers 3D utilisés par Thunder 3D sont protégés par le droit
              d&apos;auteur. La reproduction, la distribution ou la commercialisation de ces designs sans
              autorisation écrite est strictement interdite.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3">11. Responsabilité</h2>
            <p>
              Thunder 3D ne saurait être tenu responsable des dommages indirects résultant de l&apos;utilisation
              de ses produits. Notre responsabilité est limitée au montant de la commande.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3">12. Droit applicable</h2>
            <p>
              Les présentes CGV sont soumises au droit tunisien. En cas de litige, les tribunaux de Nabeul
              seront seuls compétents.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3">13. Contact</h2>
            <p>
              Pour toute question relative à ces conditions générales de vente, contactez-nous :
            </p>
            <ul className="list-disc pl-6 space-y-1.5 mt-2">
              <li>WhatsApp : +216 50 036 264</li>
              <li>Facebook : @thunder3d.tn</li>
              <li>Instagram : @thunder3d.tn</li>
            </ul>
          </section>
        </div>

        <div className="mt-10 pt-6 border-t border-border">
          <Link href="/" className="text-sm text-thunder-accent hover:underline">
            ← Retour à la boutique Thunder 3D
          </Link>
        </div>
      </article>
    </div>
  );
}
