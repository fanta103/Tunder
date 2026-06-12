import { Metadata } from 'next';
import Link from 'next/link';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://thunder3d.vercel.app';

export const metadata: Metadata = {
  title: 'Politique de Confidentialité',
  description: 'Politique de confidentialité de Thunder 3D — Impression 3D Tunisie. Découvrez comment nous protégeons vos données personnelles et respectons votre vie privée.',
  alternates: {
    canonical: `${SITE_URL}/privacy`,
  },
};

export default function PrivacyPage() {
  const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'thunder3d.vercel.app';

  return (
    <div className="min-h-screen bg-background text-foreground">
      <nav className="mx-auto max-w-4xl px-3 sm:px-4 pt-20 pb-2" aria-label="Fil d'Ariane">
        <ol className="flex items-center gap-1.5 text-xs text-thunder-dimmed">
          <li><Link href="/" className="hover:text-thunder-accent transition-colors">Accueil</Link></li>
          <li className="before:content-['/'] before:mx-1.5 before:text-thunder-dimmed/50">Politique de Confidentialité</li>
        </ol>
      </nav>

      <article className="mx-auto max-w-4xl px-3 sm:px-4 py-8 sm:py-12">
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-6">Politique de Confidentialité</h1>
        <p className="text-xs text-thunder-dimmed mb-8">Dernière mise à jour : Juin 2025</p>

        <div className="space-y-6 text-sm sm:text-base text-thunder-dimmed leading-relaxed">
          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3">1. Introduction</h2>
            <p>
              Thunder 3D (&quot;nous&quot;, &quot;notre&quot;) s&apos;engage à protéger la vie privée de ses clients et visiteurs.
              Cette politique de confidentialité explique comment nous collectons, utilisons, conservons et protégeons
              vos données personnelles lorsque vous utilisez notre site web {SITE_URL} et nos services
              d&apos;impression 3D en Tunisie.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3">2. Données collectées</h2>
            <p className="mb-3">Nous collectons les données suivantes :</p>
            <ul className="list-disc pl-6 space-y-1.5">
              <li><strong>Informations de commande :</strong> nom complet, numéro de téléphone, adresse de livraison, produits commandés et montant.</li>
              <li><strong>Données de navigation :</strong> pages visitées, temps passé sur le site, navigateur et appareil utilisés (via cookies analytiques).</li>
              <li><strong>Communications :</strong> messages envoyés via WhatsApp ou formulaire de contact.</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3">3. Utilisation des données</h2>
            <p className="mb-3">Vos données sont utilisées pour :</p>
            <ul className="list-disc pl-6 space-y-1.5">
              <li>Traiter et livrer vos commandes de produits imprimés en 3D</li>
              <li>Communiquer avec vous concernant votre commande (confirmation, suivi de livraison)</li>
              <li>Améliorer notre site web et nos services</li>
              <li>Vous informer de nouvelles offres et produits (avec votre consentement)</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3">4. Protection des données</h2>
            <p>
              Nous ne vendons, ne louons et ne partageons jamais vos données personnelles avec des tiers à des fins
              commerciales. Vos informations de commande sont partagées uniquement avec nos partenaires de livraison
              (services de livraison en Tunisie) dans le cadre de l&apos;expédition de votre colis.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3">5. Cookies</h2>
            <p>
              Notre site utilise des cookies pour améliorer votre expérience de navigation et analyser le trafic
              (Google Analytics). Vous pouvez désactiver les cookies dans les paramètres de votre navigateur.
              La désactivation des cookies peut affecter certaines fonctionnalités du site.
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3">6. Vos droits</h2>
            <p className="mb-3">Conformément à la loi tunisienne sur la protection des données, vous avez le droit de :</p>
            <ul className="list-disc pl-6 space-y-1.5">
              <li>Accéder à vos données personnelles que nous détenons</li>
              <li>Demander la correction ou la suppression de vos données</li>
              <li>Vous opposer au traitement de vos données</li>
              <li>Retirer votre consentement à tout moment</li>
            </ul>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3">7. Conservation des données</h2>
            <p>
              Vos données de commande sont conservées pendant une durée maximale de 3 ans après votre dernier achat.
              Les données de navigation sont conservées pendant 26 mois (conformément aux politiques Google Analytics).
            </p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground mb-3">8. Contact</h2>
            <p>
              Pour toute question concernant cette politique de confidentialité ou pour exercer vos droits,
              contactez-nous par WhatsApp au +216 50 036 264 ou par email à contact@thunder3d.tn.
            </p>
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
