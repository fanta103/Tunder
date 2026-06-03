import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-background text-foreground px-4">
      <div className="text-center max-w-md">
        <h1 className="text-6xl font-bold text-thunder-accent mb-4">404</h1>
        <h2 className="text-2xl font-semibold mb-4">Page non trouvée</h2>
        <p className="text-thunder-dimmed mb-8">
          Oups ! La page que vous cherchez n&apos;existe pas ou a été déplacée.
          Retournez à notre boutique d&apos;impression 3D en Tunisie.
        </p>
        <Link
          href="/"
          className="inline-flex items-center gap-2 px-6 py-3 bg-thunder-accent text-white rounded-lg font-semibold hover:bg-thunder-accent/90 transition-colors"
        >
          ← Retour à Thunder 3D
        </Link>
      </div>
    </div>
  );
}
