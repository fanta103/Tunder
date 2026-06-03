import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Thunder 3D — Impression 3D Tunisie',
    short_name: 'Thunder 3D',
    description: 'Boutique N°1 de gadgets impression 3D en Tunisie. Porte-clés flexibles, décoration, fidgets et produits personnalisés.',
    start_url: '/',
    display: 'standalone',
    background_color: '#0a0a0a',
    theme_color: '#f97316',
    orientation: 'portrait-primary',
    lang: 'fr',
    categories: ['shopping', 'business'],
    icons: [
      {
        src: 'https://res.cloudinary.com/dqj4f5dkg/image/upload/v1748790394/FlexiTiger_10_mixandmatch_jpg.jpg',
        sizes: '192x192',
        type: 'image/jpeg',
      },
      {
        src: 'https://res.cloudinary.com/dqj4f5dkg/image/upload/v1748790394/FlexiTiger_10_mixandmatch_jpg.jpg',
        sizes: '512x512',
        type: 'image/jpeg',
      },
    ],
  };
}
