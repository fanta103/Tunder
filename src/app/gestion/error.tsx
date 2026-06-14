'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { Zap } from 'lucide-react';

export default function GestionError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Gestion page error:', error);
  }, [error]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="text-center max-w-md">
        <div className="flex items-center justify-center gap-2 mb-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary">
            <Zap className="h-5 w-5 text-primary-foreground" />
          </div>
          <span className="text-xl font-bold">
            <span className="text-thunder-accent">Thunder</span>
            <span className="text-foreground">3D</span>
          </span>
        </div>

        <h1 className="text-2xl font-bold text-thunder-accent mb-3">Erreur de chargement</h1>
        <p className="text-sm text-muted-foreground mb-6">
          La page de gestion n&apos;a pas pu se charger correctement. Cela peut être dû à un problème de connexion ou une erreur temporaire.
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

        {error.message && (
          <details className="mt-6 text-left">
            <summary className="text-xs text-muted-foreground cursor-pointer">Détails de l&apos;erreur</summary>
            <pre className="mt-2 text-[10px] text-muted-foreground bg-muted p-3 rounded-lg overflow-auto max-h-32">
              {error.message}
            </pre>
          </details>
        )}
      </div>
    </div>
  );
}
