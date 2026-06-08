'use client';

import { useEffect } from 'react';
import Link from 'next/link';

export default function ProductError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Product page error:', error);
  }, [error]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="text-center max-w-md">
        <h1 className="text-2xl font-bold text-foreground mb-4">Produit non disponible</h1>
        <p className="text-thunder-dimmed mb-6">
          Ce produit n&apos;est pas disponible actuellement. Il a peut-être été retiré ou le lien est incorrect.
        </p>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            onClick={reset}
            className="inline-flex items-center gap-2 px-6 py-3 bg-thunder-accent text-white rounded-lg font-semibold hover:bg-thunder-accent/90 transition-colors"
          >
            Réessayer
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-6 py-3 border border-thunder-accent text-thunder-accent rounded-lg font-semibold hover:bg-thunder-accent/10 transition-colors"
          >
            Retour à l&apos;accueil
          </Link>
        </div>
      </div>
    </div>
  );
}
