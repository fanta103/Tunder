import { Metadata } from 'next';
import Link from 'next/link';
import { Zap, Home, ShoppingBag } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Page non trouvée | Thunder 3D',
  description: 'La page que vous cherchez n\'existe pas. Découvrez nos produits d\'impression 3D en Tunisie — porte-clés, gadgets et objets personnalisés.',
  robots: { index: false, follow: false },
};

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground px-4">
      <div className="text-center max-w-md">
        <div className="flex items-center justify-center gap-2 mb-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-thunder-accent">
            <Zap className="h-6 w-6 text-white" />
          </div>
          <span className="text-xl font-bold">
            <span className="text-thunder-accent">Thunder</span>
            <span className="text-foreground">3D</span>
          </span>
        </div>

        <h1 className="text-7xl font-bold text-thunder-accent mb-4">404</h1>
        <h2 className="text-2xl font-semibold mb-4">Page non trouvée</h2>
        <p className="text-thunder-dimmed mb-8">
          Oups ! La page que vous cherchez n&apos;existe pas ou a été déplacée.
          Découvrez nos produits d&apos;impression 3D en Tunisie — porte-clés,
          gadgets et objets personnalisés livrés partout en Tunisie.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-6 py-3 bg-thunder-accent text-white rounded-lg font-semibold hover:bg-thunder-accent/90 transition-colors"
          >
            <Home className="h-4 w-4" />
            Retour à l&apos;accueil
          </Link>
          <Link
            href="/categories/porte-cles-flexible"
            className="inline-flex items-center gap-2 px-6 py-3 border border-thunder-accent text-thunder-accent rounded-lg font-semibold hover:bg-thunder-accent/10 transition-colors"
          >
            <ShoppingBag className="h-4 w-4" />
            Voir nos produits
          </Link>
        </div>

        <p className="mt-8 text-xs text-thunder-dimmed">
          Thunder 3D — Impression 3D Tunisie
        </p>
      </div>
    </div>
  );
}
