'use client';

import { useEffect } from 'react';
import Link from 'next/link';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  // TODO: Integrate Sentry for production error monitoring (QAL-11)
  useEffect(() => {
    console.error('Application error:', error);
  }, [error]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="text-center max-w-md">
        <div className="flex items-center justify-center gap-2 mb-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-thunder-accent">
            <span className="text-white font-bold text-lg">⚡</span>
          </div>
          <span className="text-xl font-bold">
            <span className="text-thunder-accent">Thunder</span>
            <span className="text-foreground">3D</span>
          </span>
        </div>

        <h1 className="text-4xl font-bold text-thunder-accent mb-4">Oups !</h1>
        <p className="text-thunder-dimmed mb-6">
          Une erreur inattendue s&apos;est produite. Veuillez réessayer ou retourner à l&apos;accueil.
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
