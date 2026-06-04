import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Politique de confidentialité',
  description: 'Politique de confidentialité de Thunder 3D — Impression 3D Tunisie. Comment nous protégeons vos données personnelles.',
  alternates: { canonical: '/privacy' },
};

export default function PrivacyPage() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-3xl px-4 py-16">
        <h1 className="text-2xl sm:text-3xl font-bold mb-8">Politique de confidentialité</h1>
        <p className="text-sm text-thunder-dimmed mb-4">Dernière mise à jour : Juin 2025</p>

        <div className="prose prose-sm dark:prose-invert max-w-none space-y-6 text-thunder-dimmed">
          <section>
            <h2 className="text-lg font-semibold text-foreground">1. Collecte des données</h2>
            <p>Thunder 3D collecte les données personnelles nécessaires au traitement de vos commandes : nom, prénom, adresse de livraison, numéro de téléphone et adresse e-mail. Ces informations sont recueillies uniquement lors de votre passage de commande et ne sont jamais partagées avec des tiers à des fins commerciales.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">2. Utilisation des données</h2>
            <p>Vos données personnelles sont utilisées exclusivement pour : le traitement et la livraison de vos commandes, la communication relative à votre commande (confirmation, suivi), l&apos;amélioration de nos services, et le respect de nos obligations légales. Nous n&apos;envoyons pas de newsletters sans votre consentement explicite.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">3. Protection des données</h2>
            <p>Nous mettons en œuvre des mesures de sécurité techniques et organisationnelles pour protéger vos données contre tout accès non autorisé, modification, divulgation ou destruction. Les données de paiement ne sont jamais stockées sur nos serveurs. Le paiement se fait exclusivement à la livraison (COD).</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">4. Cookies</h2>
            <p>Notre site utilise des cookies techniques nécessaires au fonctionnement du site (panier, préférences de langue et de thème). Nous utilisons également des cookies analytiques (Google Analytics) pour comprendre l&apos;utilisation du site et améliorer l&apos;expérience utilisateur. Vous pouvez désactiver les cookies dans les paramètres de votre navigateur.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">5. Vos droits</h2>
            <p>Conformément à la loi tunisienne sur la protection des données personnelles, vous disposez d&apos;un droit d&apos;accès, de rectification, de suppression et de portabilité de vos données. Pour exercer ces droits, contactez-nous à l&apos;adresse e-mail indiquée sur notre site.</p>
          </section>

          <section>
            <h2 className="text-lg font-semibold text-foreground">6. Contact</h2>
            <p>Pour toute question relative à la protection de vos données personnelles, vous pouvez nous contacter via le formulaire de contact sur notre site ou directement par WhatsApp au +216 50 036 264.</p>
          </section>
        </div>

        <a href="/" className="inline-flex items-center gap-2 mt-8 text-sm text-thunder-accent hover:underline">
          ← Retour à la boutique
        </a>
      </div>
    </div>
  );
}
