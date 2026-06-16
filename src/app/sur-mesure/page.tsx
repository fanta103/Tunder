import { Metadata } from 'next';
import { CustomOrderClient } from './client';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://thunder3d.vercel.app';

export const metadata: Metadata = {
  title: 'Commande sur Mesure — Impression 3D Personnalisée Tunisie | Thunder 3D',
  description:
    'Commandez votre pièce 3D personnalisée sur mesure en Tunisie. Porte-clés, décoration, figurines, pièces fonctionnelles. Devis gratuit, estimation prix instantanée. Livraison partout en Tunisie.',
  keywords: [
    'impression 3D sur mesure Tunisie',
    'pièce personnalisée 3D',
    'commande sur mesure 3D',
    'personnalisation impression 3D',
    'objet imprimé 3D personnalisé',
    'devis impression 3D Tunisie',
    'Thunder 3D sur mesure',
  ],
  alternates: {
    canonical: `${SITE_URL}/sur-mesure`,
  },
  openGraph: {
    title: 'Commande sur Mesure — Impression 3D Personnalisée Tunisie | Thunder 3D',
    description:
      'Commandez votre pièce 3D personnalisée sur mesure. Devis gratuit, estimation prix instantanée, livraison partout en Tunisie.',
    url: `${SITE_URL}/sur-mesure`,
    siteName: 'Thunder 3D',
    type: 'website',
    locale: 'fr_TN',
  },
};

export default function SurMesurePage() {
  return <CustomOrderClient />;
}
