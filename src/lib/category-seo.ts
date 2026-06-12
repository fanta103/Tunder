export interface CategorySEO {
  id: string;
  slug: string;
  name: string;
  nameAr: string;
  h1: string;
  metaTitle: string;
  metaDescription: string;
  keywords: string[];
  contentHeading: string;
  contentParagraphs: string[];
  ogImage: string;
}

export const categorySEOMap: Record<string, CategorySEO> = {
  keychain: {
    id: 'keychain',
    slug: 'porte-cles-flexible',
    name: 'Porte-clés Flexible',
    nameAr: 'مفتاح باب مرن',
    h1: 'Porte-clés Flexible Impression 3D Tunisie',
    metaTitle: 'Porte-clés Flexible Impression 3D Tunisie',
    metaDescription: 'Achetez des porte-clés flexibles imprimés en 3D en Tunisie. Renards, lions, tigres, dragons et plus. À partir de 8 TND. Livraison rapide partout en Tunisie. Paiement à la livraison.',
    keywords: ['porte clé flexible', 'porte clé impression 3d Tunisie', 'porte clé flexible personnalisé', 'porte clé prénom 3D', 'porte clé TPU Tunisie', 'keychain 3D Tunisie', 'porte clé flexible pas cher'],
    contentHeading: 'Porte-clés Flexibles — Le Spécialiste en Tunisie',
    contentParagraphs: [
      'Thunder 3D est la boutique de référence pour les porte-clés flexibles imprimés en 3D en Tunisie. Nos porte-clés sont fabriqués en matériau TPU flexible, ce qui les rend incroyablement résistants et agréables au toucher. Contrairement aux porte-clés rigides qui se cassent, nos modèles flexibles absorbent les chocs et durent dans le temps.',
      'Notre collection propose des dizaines de designs uniques : animaux (renards, lions, tigres, éléphants, dragons), personnages, formes géométriques et modèles personnalisables avec votre prénom ou message. Chaque porte-clé est imprimé avec précision pour garantir des détails nets et une finition professionnelle.',
      'Commandez votre porte-clé flexible en ligne et recevez-le chez vous partout en Tunisie. Livraison gratuite à Nabeul Centre, Soliman et Grombalia. Paiement à la livraison disponible. Prix à partir de 8 TND seulement.',
    ],
    ogImage: 'https://res.cloudinary.com/dqj4f5dkg/image/upload/v1748790394/FlexiTiger_10_mixandmatch_jpg.jpg',
  },
  homedecor: {
    id: 'homedecor',
    slug: 'decoration-3d',
    name: 'Décoration 3D',
    nameAr: 'ديكور ثلاثي الأبعاد',
    h1: 'Décoration Impression 3D Tunisie — Objets Design',
    metaTitle: 'Décoration Impression 3D Tunisie | Vases, Fleurs, Tableaux',
    metaDescription: 'Découvrez notre collection de décoration imprimée en 3D en Tunisie. Fleurs articulées, vases design, tableaux islamiques, luminaires et objets décoratifs modernes. Livraison partout en Tunisie.',
    keywords: ['décoration impression 3d Tunisie', 'fleur articulée 3D', 'vase impression 3d', 'tableau islamique 3D', 'luminaire 3D Tunisie', 'objet déco impression 3d', 'décoration moderne Tunisie'],
    contentHeading: 'Décoration 3D — Transformez Votre Intérieur',
    contentParagraphs: [
      'La décoration en impression 3D révolutionne le design d\'intérieur en Tunisie. Thunder 3D propose une collection unique d\'objets décoratifs imprimés en 3D qui allient esthétique moderne et savoir-faire technologique. Des fleurs articulées aux tableaux islamiques, chaque pièce est une œuvre d\'art fonctionnelle.',
      'Nos fleurs articulées sont le produit phare de notre collection décoration. Imprimées en une seule pièce, elles s\'ouvrent et se ferment comme de vraies fleurs, créant un effet visuel saisissant. Disponibles en plusieurs couleurs et tailles, elles apportent une touche d\'originalité à tout espace.',
      'Explorez également nos vases design, sous-tasses originales, porte-cotons-tiges et autres accessoires du quotidien repensés grâce à l\'impression 3D. Chaque objet est conçu pour être à la fois beau et utile, avec des détails impossibles à obtenir par des méthodes de fabrication traditionnelles.',
    ],
    ogImage: 'https://res.cloudinary.com/dqj4f5dkg/image/upload/v1748790394/FlexiTiger_10_mixandmatch_jpg.jpg',
  },
  gadgets: {
    id: 'gadgets',
    slug: 'gadgets-fidgets',
    name: 'Gadgets & Fidgets',
    nameAr: 'أدوات و ألعاب مضادة للتوتر',
    h1: 'Gadgets & Fidgets Impression 3D Tunisie',
    metaTitle: 'Fidgets & Gadgets Impression 3D Tunisie | Anti-Stress',
    metaDescription: 'Achetez des fidgets et gadgets anti-stress imprimés en 3D en Tunisie. Clickers, pop-its, spinners et jouets sensoriels. Parfait pour la concentration et le stress. Livraison rapide.',
    keywords: ['fidget toy impression 3d Tunisie', 'fidget anti stress', 'pop it 3D Tunisie', 'clicker 3D', 'spinner impression 3d', 'jouet anti stress Tunisie', 'gadget 3D pas cher'],
    contentHeading: 'Fidgets & Gadgets — Anti-Stress et Divertissement',
    contentParagraphs: [
      'Les fidgets et gadgets imprimés en 3D sont devenus les accessoires incontournables pour la concentration et la gestion du stress. Thunder 3D propose une large gamme de fidgets en Tunisie, des clickers satisfaisants aux pop-its sensoriels, en passant par les spinners et les jouets mécaniques imprimés en place.',
      'Nos fidgets sont conçus pour offrir une expérience sensorielle optimale. Le TPU flexible utilisé pour nos pop-its crée une sensation de pression agréable, tandis que nos clickers produisent un son satisfaisant qui aide à la concentration. Chaque modèle est testé pour garantir durabilité et confort d\'utilisation.',
      'Que vous cherchiez un fidget pour le bureau, l\'école ou la maison, notre collection a tout ce qu\'il faut. Prix abordables à partir de 5 TND. Livraison disponible partout en Tunisie avec paiement à la livraison.',
    ],
    ogImage: 'https://res.cloudinary.com/dqj4f5dkg/image/upload/v1748790394/FlexiTiger_10_mixandmatch_jpg.jpg',
  },
  custom3d: {
    id: 'custom3d',
    slug: 'piece-personnalisee',
    name: '3D Personnalisé',
    nameAr: 'قطعة مخصصة',
    h1: 'Pièce Personnalisée Impression 3D Tunisie — Sur Mesure',
    metaTitle: 'Pièce Personnalisée Impression 3D Tunisie | Sur Mesure',
    metaDescription: 'Commandez votre pièce personnalisée en impression 3D en Tunisie. Gravure de nom, design sur mesure, pièce de remplacement. Prototypage rapide et fabrication sur demande. Devis gratuit.',
    keywords: ['pièce personnalisée impression 3d Tunisie', 'pièce sur mesure 3D', 'gravure nom 3D', 'impression 3d personnalisée Tunisie', 'prototype 3D Tunisie', 'pièce de remplacement impression 3d', 'création objet 3d sur demande'],
    contentHeading: '3D Personnalisé — Votre Idée, Notre Impression',
    contentParagraphs: [
      'Thunder 3D vous offre la possibilité de créer des objets uniques et personnalisés grâce à l\'impression 3D en Tunisie. Que vous ayez besoin d\'une pièce de remplacement introuvable, d\'un objet avec un nom gravé, ou d\'un prototype pour votre projet, nous transformons vos idées en réalité.',
      'Notre service de personnalisation couvre un large éventail de besoins : gravure de prénom sur porte-clés et médailles, création de pièces mécaniques sur mesure, reproduction d\'objets cassés, prototypage rapide pour entreprises et créateurs. Nous travaillons avec précision pour garantir un résultat professionnel.',
      'Le processus est simple : envoyez-nous votre idée ou votre fichier 3D, nous vous envoyons un devis gratuit, et nous fabriquons votre pièce avec soin. Délais rapides, prix compétitifs et livraison partout en Tunisie. Contactez-nous par WhatsApp pour discuter de votre projet.',
    ],
    ogImage: 'https://res.cloudinary.com/dqj4f5dkg/image/upload/v1748790394/FlexiTiger_10_mixandmatch_jpg.jpg',
  },
  Speciale: {
    id: 'Speciale',
    slug: 'editions-speciales',
    name: 'Éditions Spéciales',
    nameAr: 'إصدارات خاصة',
    h1: 'Éditions Spéciales — Produits Impression 3D Limités',
    metaTitle: 'Éditions Spéciales Impression 3D Tunisie | Offres Limitées',
    metaDescription: 'Découvrez nos éditions spéciales en impression 3D en Tunisie. Offres limitées, packs exclusifs et produits saisonniers. Ne manquez pas nos promotions. Livraison rapide en Tunisie.',
    keywords: ['édition spéciale impression 3d Tunisie', 'offre spéciale 3D', 'pack impression 3d Tunisie', 'promotion 3D Tunisie', 'cadeau original Tunisie', 'impression 3d pas cher Tunisie'],
    contentHeading: 'Éditions Spéciales — Offres Exclusives et Limitées',
    contentParagraphs: [
      'Les éditions spéciales de Thunder 3D regroupent nos offres les plus exclusives et nos promotions les plus avantageuses. Des packs complets à prix réduit aux produits saisonniers en édition limitée, chaque offre est une opportunité à ne pas manquer pour les amateurs d\'impression 3D en Tunisie.',
      'Nos packs spéciaux combinent plusieurs produits complémentaires à un prix inférieur à l\'achat individuel. C\'est la solution idéale pour offrir un cadeau complet ou découvrir notre gamme à moindre coût. Chaque pack est pensé pour offrir le meilleur rapport qualité-prix.',
      'Revenez régulièrement pour découvrir nos nouvelles offres. Les éditions spéciales sont disponibles en quantité limitée — une fois le stock épuisé, le produit disparaît de la boutique. Livraison partout en Tunisie avec paiement à la livraison.',
    ],
    ogImage: 'https://res.cloudinary.com/dqj4f5dkg/image/upload/v1748790394/FlexiTiger_10_mixandmatch_jpg.jpg',
  },
  Anime: {
    id: 'Anime',
    slug: 'figurines-anime-manga',
    name: 'Anime & Manga',
    nameAr: 'أنمي و مانغا',
    h1: 'Figurines Anime & Manga Impression 3D Tunisie',
    metaTitle: 'Figurines Anime Impression 3D Tunisie | Manga 3D',
    metaDescription: 'Achetez des figurines anime et manga imprimées en 3D en Tunisie. One Piece, Naruto, Dragon Ball, Demon Slayer et plus. Qualité haute définition. Livraison rapide partout en Tunisie.',
    keywords: ['figurine anime impression 3d Tunisie', 'figurine manga 3D', 'figurine One Piece 3D', 'figurine Naruto impression 3d', 'figurine Dragon Ball 3D', 'figurine 3D pas cher Tunisie', 'anime 3D Tunisie'],
    contentHeading: 'Figurines Anime & Manga — Votre Collection en 3D',
    contentParagraphs: [
      'Thunder 3D propose une collection exceptionnelle de figurines anime et manga imprimées en 3D en Tunisie. De One Piece à Naruto, en passant par Dragon Ball et Demon Slayer, retrouvez vos personnages préférés avec un niveau de détail impressionnant grâce à la précision de l\'impression 3D.',
      'Chaque figurine est imprimée avec soin pour capturer les détails emblématiques de chaque personnage : expressions faciales, postures iconiques, et accessoires signature. Notre technologie d\'impression permet des finitions qui rivalisent avec les figurines collectibles bien plus chères.',
      'Commencez ou complétez votre collection dès aujourd\'hui. Nos figurines sont disponibles à des prix accessibles à partir de 10 TND. Livraison partout en Tunisie avec paiement à la livraison. Nouveaux personnages ajoutés régulièrement.',
    ],
    ogImage: 'https://res.cloudinary.com/dqj4f5dkg/image/upload/v1748790394/FlexiTiger_10_mixandmatch_jpg.jpg',
  },
  cupholder: {
    id: 'cupholder',
    slug: 'supports-tasses',
    name: 'Supports de Tasses',
    nameAr: 'حامل أكواب',
    h1: 'Supports de Tasses Impression 3D Tunisie',
    metaTitle: 'Supports de Tasses Impression 3D Tunisie | Originaux',
    metaDescription: 'Achetez des supports de tasses imprimés en 3D en Tunisie. Pieuvres articulées, designs créatifs et originaux. Parfaits pour le bureau et la maison. Livraison rapide partout en Tunisie.',
    keywords: ['support tasse impression 3d Tunisie', 'support tasse 3D', 'pieuvre articulée 3D', 'sous-tasse 3D Tunisie', 'accessoire bureau 3D', 'coaster impression 3d', 'support tasse original Tunisie'],
    contentHeading: 'Supports de Tasses — Design et Originalité',
    contentParagraphs: [
      'Thunder 3D propose des supports de tasses imprimés en 3D uniques en Tunisie. Nos supports combinent design créatif et fonctionnalité, transformant un objet du quotidien en une pièce de décoration originale. De la pieuvre articulée aux designs géométriques, chaque support est une conversation starter.',
      'Nos supports de tasses sont imprimés avec précision pour garantir une surface stable et résistante à la chaleur. Les modèles articulés comme la pieuvre offrent un effet visuel saisissant tout en restant parfaitement fonctionnels. Plusieurs couleurs disponibles pour s\'adapter à votre intérieur.',
      'Commandez votre support de tasses 3D et ajoutez une touche d\'originalité à votre bureau ou votre table. Livraison disponible partout en Tunisie avec paiement à la livraison.',
    ],
    ogImage: 'https://res.cloudinary.com/dqj4f5dkg/image/upload/v1748790394/FlexiTiger_10_mixandmatch_jpg.jpg',
  },
  mobile: {
    id: 'mobile',
    slug: 'supports-smartphone',
    name: 'Supports Smartphone',
    nameAr: 'حامل هاتف',
    h1: 'Supports Smartphone Impression 3D Tunisie',
    metaTitle: 'Supports Smartphone Impression 3D Tunisie | Mecha & Design',
    metaDescription: 'Achetez des supports smartphone imprimés en 3D en Tunisie. Supports robot mecha, inclinables et miniature. Design créatif, compatible tous téléphones. Livraison rapide en Tunisie.',
    keywords: ['support smartphone impression 3d Tunisie', 'support téléphone 3D', 'support mecha 3D Tunisie', 'stand téléphone impression 3d', 'support portable original', 'accessoire téléphone 3D Tunisie', 'support inclinable 3D'],
    contentHeading: 'Supports Smartphone — Design et Fonctionnalité',
    contentParagraphs: [
      'Thunder 3D propose une gamme de supports smartphone imprimés en 3D en Tunisie, alliant design créatif et fonctionnalité au quotidien. Du support robot mecha au design inclinable en forme d\'engrenage, chaque modèle est pensé pour être à la fois utile et esthétique sur votre bureau.',
      'Nos supports sont conçus pour être compatibles avec tous les smartphones, offrant une stabilité optimale grâce à leur base large et leur structure renforcée. Le support robot mecha avec rangement câble intégré est notre best-seller, tandis que le support inclinable permet d\'ajuster l\'angle de vision parfait.',
      'Retrouvez notre collection de supports smartphone à des prix accessibles dès 18 TND. Livraison disponible partout en Tunisie avec paiement à la livraison. Chaque support est imprimé avec soin pour garantir durabilité et finition professionnelle.',
    ],
    ogImage: 'https://res.cloudinary.com/dqj4f5dkg/image/upload/v1748790394/FlexiTiger_10_mixandmatch_jpg.jpg',
  },
};

// Get all category slugs for static generation
export function getAllCategorySlugs(): string[] {
  return Object.values(categorySEOMap).map(c => c.slug);
}

// Get category ID from slug (for DB queries)
export function getCategoryIdBySlug(slug: string): string | undefined {
  const entry = Object.values(categorySEOMap).find(c => c.slug === slug);
  return entry?.id;
}

// Get SEO data from category ID (case-insensitive to handle DB inconsistencies like "Speciale" vs "speciale")
export function getCategorySEOById(id: string): CategorySEO | undefined {
  // Try exact match first
  if (categorySEOMap[id]) return categorySEOMap[id];
  // Fallback: case-insensitive match
  const lowerId = id.toLowerCase();
  return Object.values(categorySEOMap).find(c => c.id.toLowerCase() === lowerId);
}
