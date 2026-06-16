import { Metadata } from 'next';
import { SearchClient } from './client';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://thunder3d.vercel.app';

interface PageProps {
  searchParams: Promise<{ q?: string }>;
}

// Generate metadata based on the search query (SEO)
export async function generateMetadata({ searchParams }: PageProps): Promise<Metadata> {
  const { q } = await searchParams;
  const query = q?.trim() || '';

  if (!query) {
    return {
      title: 'Recherche | Thunder 3D',
      description: 'Recherchez parmi nos produits d\'impression 3D : porte-clés, décoration, gadgets, figurines et plus.',
      robots: { index: false, follow: true }, // Don't index empty search pages
    };
  }

  return {
    title: `Recherche: ${query} | Thunder 3D`,
    description: `Résultats de recherche pour "${query}" — produits d'impression 3D Thunder 3D Tunisie.`,
    robots: { index: false, follow: true }, // Don't index search result pages (Google guideline)
    alternates: {
      canonical: `${SITE_URL}/search?q=${encodeURIComponent(query)}`,
    },
  };
}

export default async function SearchPage({ searchParams }: PageProps) {
  const { q } = await searchParams;
  const query = q?.trim() || '';

  return <SearchClient initialQuery={query} />;
}
