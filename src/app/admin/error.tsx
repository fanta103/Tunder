'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function AdminError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error('Admin page error:', error);
  }, [error]);

  return (
    <div className="min-h-screen bg-background flex items-center justify-center px-4">
      <div className="text-center max-w-md">
        <div className="flex items-center justify-center gap-2 mb-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-thunder-accent">
            <span className="text-white font-bold text-lg">&#9889;</span>
          </div>
          <span className="text-xl font-bold">
            <span className="text-thunder-accent">Thunder</span>
            <span className="text-foreground">3D</span>
          </span>
        </div>

        <h1 className="text-2xl font-bold text-thunder-accent mb-4">Erreur Admin</h1>
        <p className="text-thunder-dimmed mb-2">
          Une erreur s&apos;est produite dans le panneau d&apos;administration.
        </p>
        <p className="text-xs text-thunder-dimmed/60 mb-6">
          {error?.message || 'Erreur inconnue'}
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <Button
            onClick={reset}
            className="bg-thunder-accent hover:bg-thunder-accent-light text-white"
          >
            Recharger
          </Button>
          <Link href="/admin">
            <Button variant="outline" className="border-thunder-accent text-thunder-accent">
              Retour Admin
            </Button>
          </Link>
          <Link href="/">
            <Button variant="ghost" className="text-thunder-dimmed">
              Accueil
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
