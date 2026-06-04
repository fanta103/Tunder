const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://thunder3d.vercel.app';

export function OrganizationJsonLd() {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Thunder 3D',
    url: SITE_URL,
    logo: 'https://res.cloudinary.com/dqj4f5dkg/image/upload/v1748790394/FlexiTiger_10_mixandmatch_jpg.jpg',
    description: 'Impression 3D Tunisie — Thunder 3D, la boutique N°1 de gadgets imprimés en 3D en Tunisie. Porte-clés flexibles, décoration, fidgets et produits personnalisés.',
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Nabeul',
      addressRegion: 'Nabeul',
      addressCountry: 'TN',
    },
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: '+216-50-036-264',
      contactType: 'customer service',
      availableLanguage: ['French', 'Arabic'],
      areaServed: {
        '@type': 'Country',
        name: 'Tunisia',
      },
    },
    sameAs: [
      'https://www.facebook.com/thunder3d.tn',
      'https://www.instagram.com/thunder3d.tn',
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}

export function LocalBusinessJsonLd() {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'Store',
    name: 'Thunder 3D — Impression 3D Tunisie',
    description: 'Boutique d\'impression 3D en Tunisie. Porte-clés flexibles, décoration 3D, fidgets, supports et produits personnalisés. Livraison partout en Tunisie.',
    url: SITE_URL,
    image: 'https://res.cloudinary.com/dqj4f5dkg/image/upload/v1748790394/FlexiTiger_10_mixandmatch_jpg.jpg',
    telephone: '+21650036264',
    address: {
      '@type': 'PostalAddress',
      streetAddress: 'Nabeul',
      addressLocality: 'Nabeul',
      addressRegion: 'Nabeul',
      postalCode: '8000',
      addressCountry: 'TN',
    },
    geo: {
      '@type': 'GeoCoordinates',
      latitude: 36.4513,
      longitude: 10.7357,
    },
    openingHoursSpecification: [
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
        opens: '09:00',
        closes: '20:00',
      },
    ],
    priceRange: '$$',
    currenciesAccepted: 'TND',
    paymentAccepted: 'Cash',
    areaServed: {
      '@type': 'Country',
      name: 'Tunisia',
    },
    // aggregateRating removed — was hardcoded which violates Google structured data guidelines.
    // Will be dynamically populated from real reviews when available.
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
    name: 'Thunder 3D — Impression 3D Tunisie',
    url: SITE_URL,
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${SITE_URL}/?q={search_term_string}`,
      },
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
    url: `${SITE_URL}/products/${product.slug}`,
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

export function FAQJsonLd({ faqs }: { faqs: { question: string; answer: string }[] }) {
  const data = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map((faq) => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
