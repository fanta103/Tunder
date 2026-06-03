export function OrganizationJsonLd() {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Thunder 3D',
    url: 'https://thunder3d.vercel.app',
    logo: 'https://res.cloudinary.com/dqj4f5dkg/image/upload/v1748790394/FlexiTiger_10_mixandmatch_jpg.jpg',
    description: 'Boutique de gadgets impression 3D en Tunisie. Porte-clés flexibles, décoration, gadgets personnalisés.',
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Nabeul',
      addressCountry: 'TN',
    },
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: '+216-50-036-264',
      contactType: 'customer service',
      availableLanguage: ['French', 'Arabic'],
    },
    sameAs: [],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

export function WebSiteJsonLd() {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: 'Thunder 3D',
    url: 'https://thunder3d.vercel.app',
    potentialAction: {
      '@type': 'SearchAction',
      target: 'https://thunder3d.vercel.app/?search={search_term_string}',
      'query-input': 'required name=search_term_string',
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

export function ProductJsonLd({ product }: { product: { id: number; name: string; description: string; price: number; image: string; slug: string; category: string } }) {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    image: product.image,
    url: `https://thunder3d.vercel.app/products/${product.slug}`,
    brand: {
      '@type': 'Brand',
      name: 'Thunder 3D',
    },
    offers: {
      '@type': 'Offer',
      price: product.price,
      priceCurrency: 'TND',
      availability: 'https://schema.org/InStock',
      seller: {
        '@type': 'Organization',
        name: 'Thunder 3D',
      },
    },
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

export function BreadcrumbJsonLd({ items }: { items: { name: string; url: string }[] }) {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: item.url,
    })),
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
