import { db } from '@/lib/db';
import { categorySEOMap } from '@/lib/category-seo';
import type { ChatLocale, ChatProduct } from './types';

const DEFAULT_LIMIT = 4;
const MAX_LIMIT = 5;

const productSelect = {
  name: true,
  nameAr: true,
  slug: true,
  cat: true,
  price: true,
  originalPrice: true,
  desc: true,
  descAr: true,
  img: true,
  stock: true,
  badge: true,
  badgeAr: true,
  personalizable: true,
  isGift: true,
} as const;

type DbProduct = {
  name: string;
  nameAr: string | null;
  slug: string;
  cat: string;
  price: number;
  originalPrice: number | null;
  desc: string;
  descAr: string | null;
  img: string;
  stock: number;
  badge: string | null;
  badgeAr: string | null;
  personalizable: boolean;
  isGift?: boolean;
};

export interface ProductSearchOptions {
  query?: string;
  category?: string;
  badge?: string;
  minPrice?: number;
  maxPrice?: number;
  sort?: 'relevance' | 'price_asc' | 'price_desc';
  limit?: number;
  inStockOnly?: boolean;
}

export interface DirectSearchIntent {
  kind: 'price_sort' | 'price_range' | 'category' | 'badge' | 'gift' | 'keyword';
  sort?: 'price_asc' | 'price_desc';
  minPrice?: number;
  maxPrice?: number;
  categoryId?: string;
  badge?: string;
  query?: string;
  limit: number;
}

const SYNONYMS: Record<string, string[]> = {
  valentin: ['valentine', 'saint-valentin', 'saint valentin', 'coeur', 'cœur', 'amour', 'love', 'romantique'],
  cadeau: ['gift', 'hadiya', 'هدية', 'present', 'offrir', 'anniversaire'],
  renard: ['fox', 'tiger', 'tigre', 'lion', 'dragon', 'animal'],
  porte: ['keychain', 'porte-cles', 'porte-clés', 'cle', 'clé', 'key'],
  fidget: ['anti-stress', 'antistress', 'pop', 'clicker', 'spinner'],
  anime: ['manga', 'naruto', 'one piece', 'dragon ball', 'figurine'],
  deco: ['décoration', 'decoration', 'maison', 'vase', 'fleur'],
  cher: ['expensive', 'premium', 'luxe'],
  pascher: ['cheap', 'budget', 'economique', 'économique', 'abordable'],
};

function capStock(stock: number): number {
  return stock > 4 ? 4 : stock;
}

export function toChatProduct(product: {
  name: string;
  nameAr?: string | null;
  slug: string;
  cat: string;
  price: number;
  originalPrice?: number | null;
  img: string;
  stock: number;
}): ChatProduct {
  const stock = capStock(product.stock);
  return {
    name: product.name,
    nameAr: product.nameAr,
    slug: product.slug,
    category: product.cat,
    price: product.price,
    originalPrice: product.originalPrice,
    img: product.img,
    stock,
    inStock: stock > 0,
    lowStock: stock > 0 && stock <= 3,
  };
}

export function normalizeText(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/['']/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function clampLimit(limit?: number): number {
  if (!limit || limit < 1) return DEFAULT_LIMIT;
  return Math.min(Math.round(limit), MAX_LIMIT);
}

function expandTerms(query: string): string[] {
  const normalized = normalizeText(query);
  const terms = new Set(normalized.split(/\s+/).filter((t) => t.length > 1));
  terms.add(normalized);

  for (const [key, values] of Object.entries(SYNONYMS)) {
    const all = [key, ...values.map(normalizeText)];
    if (all.some((token) => normalized.includes(token))) {
      for (const token of all) terms.add(token);
    }
  }

  return [...terms];
}

function resolveCategoryId(text: string): string | undefined {
  const n = normalizeText(text);
  for (const cat of Object.values(categorySEOMap)) {
    const candidates = [
      cat.id,
      cat.slug,
      cat.name,
      cat.nameAr,
      ...cat.keywords.slice(0, 4),
    ]
      .filter(Boolean)
      .map(normalizeText);

    if (candidates.some((c) => n.includes(c) || c.includes(n))) {
      return cat.id;
    }
  }

  if (/porte.?cle|keychain|key chain/.test(n)) return 'keychain';
  if (/deco|decoration|maison|vase|fleur/.test(n)) return 'homedecor';
  if (/fidget|gadget|anti.?stress/.test(n)) return 'gadgets';
  if (/anime|manga|figurine/.test(n)) return 'Anime';
  if (/speciale|special|edition|saison/.test(n)) return 'Speciale';
  if (/support.*tel|smartphone|phone/.test(n)) return 'mobile';
  if (/tasse|cup|coaster/.test(n)) return 'cupholder';
  if (/personnalis|sur mesure|custom/.test(n)) return 'custom3d';

  return undefined;
}

function parseRequestedLimit(text: string, singularDefault = 1): number {
  const top = text.match(/top\s+(\d+)/i);
  if (top) return clampLimit(parseInt(top[1], 10));

  const n = normalizeText(text);
  if (
    /\b(les?\s+)?(plus\s+chers?|moins\s+chers?|most\s+expensive|cheapest|produits?\s+les\s+plus)\b/.test(n) &&
    !/\b(le|la|the)\s+(produit\s+)?(le\s+)?plus\s+(cher|chere)\b/.test(n) &&
    !/\b(the\s+)?most\s+expensive\s+product\b/.test(n) &&
    !/\b(le|la)\s+produit\s+(le\s+)?plus\s+(cher|chere)\b/.test(n)
  ) {
    return DEFAULT_LIMIT;
  }

  if (
    /\b(le|la|the)\s+(produit\s+)?(le\s+)?plus\s+(cher|chere)\b/.test(n) ||
    /\b(the\s+)?most\s+expensive\s+product\b/.test(n) ||
    /\b(le|la)\s+produit\s+(le\s+)?plus\s+(cher|chere)\b/.test(n) ||
    /\b(le|la|the)\s+(produit\s+)?(le\s+)?moins\s+(cher|chere)\b/.test(n) ||
    /\b(the\s+)?cheapest\s+product\b/.test(n)
  ) {
    return singularDefault;
  }

  return DEFAULT_LIMIT;
}

export function detectDirectSearchIntent(message: string): DirectSearchIntent | null {
  const n = normalizeText(message);
  const limit = parseRequestedLimit(message);

  if (
    /(plus\s+cher|plus\s+chere|most\s+expensive|highest\s+price|produit\s+le\s+plus\s+cher|aghal|اغلى|الاغلى)/i.test(n)
  ) {
    return { kind: 'price_sort', sort: 'price_desc', limit };
  }

  if (
    /(moins\s+cher|moins\s+chere|cheapest|lowest\s+price|produit\s+le\s+moins\s+cher|arkhas|ارخص|الارخص|pas\s+cher)/i.test(n)
  ) {
    return { kind: 'price_sort', sort: 'price_asc', limit };
  }

  const under = message.match(/(?:sous|moins\s+de|under|below|budget|max|jusqu.?a)\s*(\d+)\s*(?:tnd|dt|dinars?)?/i);
  if (under) {
    return { kind: 'price_range', maxPrice: parseInt(under[1], 10), limit: DEFAULT_LIMIT };
  }

  const between = message.match(/entre\s+(\d+)\s+et\s+(\d+)/i);
  if (between) {
    return {
      kind: 'price_range',
      minPrice: parseInt(between[1], 10),
      maxPrice: parseInt(between[2], 10),
      limit: DEFAULT_LIMIT,
    };
  }

  if (/(saint.?valentin|valentine|valentin)/i.test(n)) {
    return { kind: 'badge', badge: 'valentin', limit: DEFAULT_LIMIT };
  }

  if (/(idee\s+cadeau|idée\s+cadeau|gift\s+idea|cadeau|gift|hadiya|هدية)/i.test(n) && !/(comment|how|livraison|delivery)/i.test(n)) {
    return { kind: 'gift', limit: DEFAULT_LIMIT };
  }

  const categoryId = resolveCategoryId(message);
  if (categoryId && /(montre|show|liste|dans|category|categorie|catégorie|produits?\s+de)/i.test(n)) {
    return { kind: 'category', categoryId, limit: DEFAULT_LIMIT };
  }

  return null;
}

function scoreProduct(product: DbProduct, terms: string[]): number {
  const haystack = normalizeText(
    [product.name, product.nameAr, product.desc, product.descAr, product.cat, product.badge, product.badgeAr]
      .filter(Boolean)
      .join(' ')
  );

  let score = 0;
  for (const term of terms) {
    if (term.length < 2) continue;
    if (haystack.includes(term)) score += 2;
    if (normalizeText(product.name).includes(term)) score += 4;
    if (product.badge && normalizeText(product.badge).includes(term)) score += 5;
  }

  if (product.stock > 0) score += 1;
  return score;
}

async function fetchProducts(options: ProductSearchOptions): Promise<DbProduct[]> {
  const where: {
    cat?: string;
    price?: { gte?: number; lte?: number };
    stock?: { gt: number };
  } = {};

  if (options.category) where.cat = options.category;
  if (options.minPrice != null || options.maxPrice != null) {
    where.price = {};
    if (options.minPrice != null) where.price.gte = options.minPrice;
    if (options.maxPrice != null) where.price.lte = options.maxPrice;
  }
  if (options.inStockOnly) where.stock = { gt: 0 };

  const orderBy =
    options.sort === 'price_asc'
      ? [{ price: 'asc' as const }, { order: 'asc' as const }]
      : options.sort === 'price_desc'
        ? [{ price: 'desc' as const }, { order: 'asc' as const }]
        : [{ order: 'asc' as const }, { id: 'asc' as const }];

  return db.product.findMany({
    where,
    orderBy,
    select: productSelect,
  });
}

export async function searchProducts(options: ProductSearchOptions = {}): Promise<ChatProduct[]> {
  const limit = clampLimit(options.limit);
  const products = await fetchProducts(options);

  let filtered = products;

  if (options.badge) {
    const badgeTerm = normalizeText(options.badge);
    filtered = filtered.filter((p) => {
      const badgeHay = normalizeText([p.badge, p.badgeAr, p.name, p.desc].filter(Boolean).join(' '));
      return badgeHay.includes(badgeTerm);
    });
  }

  if (options.query?.trim()) {
    const terms = expandTerms(options.query);
    filtered = filtered
      .map((product) => ({ product, score: scoreProduct(product, terms) }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .map(({ product }) => product);
  }

  if (options.sort === 'price_asc' || options.sort === 'price_desc') {
    filtered = [...filtered].sort((a, b) =>
      options.sort === 'price_asc' ? a.price - b.price : b.price - a.price
    );
  }

  return filtered.slice(0, limit).map(toChatProduct);
}

export async function getProductsByPriceSort(
  sort: 'price_asc' | 'price_desc',
  limit = DEFAULT_LIMIT
): Promise<ChatProduct[]> {
  return searchProducts({ sort, limit, inStockOnly: false });
}

export async function searchByCategory(categoryId: string, limit = DEFAULT_LIMIT): Promise<ChatProduct[]> {
  return searchProducts({ category: categoryId, sort: 'relevance', limit });
}

export async function searchByPriceRange(
  minPrice?: number,
  maxPrice?: number,
  limit = DEFAULT_LIMIT
): Promise<ChatProduct[]> {
  return searchProducts({ minPrice, maxPrice, sort: 'price_asc', limit });
}

export async function searchByBadge(badge: string, limit = DEFAULT_LIMIT): Promise<ChatProduct[]> {
  const byBadge = await searchProducts({ badge, limit });
  if (byBadge.length > 0) return byBadge;
  return searchProducts({ query: badge, limit });
}

export async function searchGiftIdeas(limit = DEFAULT_LIMIT): Promise<ChatProduct[]> {
  const gifted = await db.product.findMany({
    where: { OR: [{ isGift: true }, { badge: { not: null } }] },
    orderBy: [{ order: 'asc' }, { id: 'asc' }],
    select: productSelect,
    take: 40,
  });

  const scored = gifted
    .map((product) => ({
      product,
      score:
        (product.isGift ? 5 : 0) +
        (product.badge ? 3 : 0) +
        (product.stock > 0 ? 2 : 0) +
        (product.originalPrice && product.originalPrice > product.price ? 1 : 0),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ product }) => toChatProduct(product));

  if (scored.length > 0) return scored;

  return searchProducts({ query: 'cadeau', limit });
}

export async function getProductBySlug(slug: string): Promise<ChatProduct | null> {
  const product = await db.product.findUnique({ where: { slug }, select: productSelect });
  return product ? toChatProduct(product) : null;
}

export async function runDirectSearchIntent(intent: DirectSearchIntent): Promise<ChatProduct[]> {
  switch (intent.kind) {
    case 'price_sort':
      return getProductsByPriceSort(intent.sort!, intent.limit);
    case 'price_range':
      return searchByPriceRange(intent.minPrice, intent.maxPrice, intent.limit);
    case 'category':
      return searchByCategory(intent.categoryId!, intent.limit);
    case 'badge':
      return searchByBadge(intent.badge!, intent.limit);
    case 'gift':
      return searchGiftIdeas(intent.limit);
    case 'keyword':
      return searchProducts({ query: intent.query, limit: intent.limit });
    default:
      return [];
  }
}

export function directSearchIntro(intent: DirectSearchIntent, locale: ChatLocale, count: number): string {
  const intros: Record<DirectSearchIntent['kind'], Record<ChatLocale, string>> = {
    price_sort: {
      fr:
        intent.sort === 'price_desc'
          ? count === 1
            ? 'Voici notre produit le plus cher du catalogue.'
            : `Voici nos ${count} produits les plus chers.`
          : count === 1
            ? 'Voici notre produit le moins cher du catalogue.'
            : `Voici nos ${count} produits les plus abordables.`,
      ar:
        intent.sort === 'price_desc'
          ? count === 1
            ? 'إليك أغلى منتج في الكتالوج.'
            : `إليك ${count} من أغلى منتجاتنا.`
          : count === 1
            ? 'إليك أرخص منتج في الكتالوج.'
            : `إليك ${count} من أرخص منتجاتنا.`,
      en:
        intent.sort === 'price_desc'
          ? count === 1
            ? 'Here is our most expensive product.'
            : `Here are our ${count} most expensive products.`
          : count === 1
            ? 'Here is our cheapest product.'
            : `Here are our ${count} most affordable products.`,
    },
    price_range: {
      fr: `Voici ${count} produit${count > 1 ? 's' : ''} dans votre budget.`,
      ar: `إليك ${count} منتج${count > 1 ? 'ات' : ''} ضمن ميزانيتك.`,
      en: `Here ${count === 1 ? 'is' : 'are'} ${count} product${count > 1 ? 's' : ''} within your budget.`,
    },
    category: {
      fr: `Voici ${count} produit${count > 1 ? 's' : ''} dans cette catégorie.`,
      ar: `إليك ${count} منتج${count > 1 ? 'ات' : ''} في هذه الفئة.`,
      en: `Here ${count === 1 ? 'is' : 'are'} ${count} product${count > 1 ? 's' : ''} in this category.`,
    },
    badge: {
      fr: `Voici ${count} idée${count > 1 ? 's' : ''} de notre sélection.`,
      ar: `إليك ${count} اقتراح${count > 1 ? 'ات' : ''} من مجموعتنا.`,
      en: `Here ${count === 1 ? 'is' : 'are'} ${count} pick${count > 1 ? 's' : ''} from our selection.`,
    },
    gift: {
      fr: `Voici ${count} idée${count > 1 ? 's' : ''} cadeau depuis notre catalogue.`,
      ar: `إليك ${count} فكرة${count > 1 ? 'ات' : ''} هدايا من كتالوجنا.`,
      en: `Here ${count === 1 ? 'is' : 'are'} ${count} gift idea${count > 1 ? 's' : ''} from our catalog.`,
    },
    keyword: {
      fr: `Voici ${count} produit${count > 1 ? 's' : ''} trouvé${count > 1 ? 's' : ''}.`,
      ar: `تم العثور على ${count} منتج.`,
      en: `Found ${count} product${count > 1 ? 's' : ''}.`,
    },
  };

  return intros[intent.kind][locale];
}

// Legacy export used by similar-products flow
export async function searchProductsUI(query: string, limit = DEFAULT_LIMIT): Promise<ChatProduct[]> {
  return searchProducts({ query, limit });
}

const STOP_WORDS = new Set([
  'de', 'du', 'des', 'la', 'le', 'les', 'un', 'une', 'et', 'en', 'avec', 'pour', 'sur', 'dans',
  'the', 'and', 'for', 'with', 'mini', 'grand', 'petit', 'petite', 'set', 'pack',
]);

const GENERIC_PRODUCT_WORDS = new Set([
  'flexible', 'support', 'impression', 'produit', 'article', 'design', 'decoratif', 'decorative',
  'articule', 'articulee', 'miniature', 'inclinable', 'phone', 'telephone', 'smartphone',
  'tasse', 'gadget', 'accessoire', 'edition', 'speciale', 'special', '3d', 'thunder',
]);

function tokenize(text: string): string[] {
  return normalizeText(text)
    .split(/[\s\-–—_|]+/)
    .map((t) => t.replace(/[^a-z0-9\u0600-\u06ff]/g, ''))
    .filter((t) => t.length >= 2);
}

function extractSignificantTerms(parts: string[]): { significant: string[]; generic: string[] } {
  const significant: string[] = [];
  const generic: string[] = [];

  for (const part of parts) {
    for (const token of tokenize(part)) {
      if (STOP_WORDS.has(token) || token.length < 3) continue;
      if (GENERIC_PRODUCT_WORDS.has(token)) {
        generic.push(token);
      } else {
        significant.push(token);
      }
    }
  }

  return { significant: [...new Set(significant)], generic: [...new Set(generic)] };
}

function expandSignificantTerms(terms: string[]): string[] {
  const expanded = new Set(terms);
  for (const term of terms) {
    for (const [key, values] of Object.entries(SYNONYMS)) {
      const group = [normalizeText(key), ...values.map(normalizeText)];
      if (group.includes(term)) {
        for (const token of group) expanded.add(token);
      }
    }
  }
  return [...expanded];
}

function priceSimilarityScore(sourcePrice: number, candidatePrice: number): number {
  const diff = Math.abs(sourcePrice - candidatePrice);
  const ratio = diff / Math.max(sourcePrice, 1);
  if (diff <= 5 || ratio <= 0.2) return 8;
  if (diff <= 12 || ratio <= 0.4) return 4;
  if (diff <= 20 || ratio <= 0.6) return 2;
  return 0;
}

function scoreSimilarProduct(
  source: {
    name: string;
    nameAr: string | null;
    slug: string;
    cat: string;
    price: number;
    badge: string | null;
    badgeAr: string | null;
    personalizable: boolean;
    desc: string;
    descAr: string | null;
  },
  candidate: DbProduct,
  significantTerms: string[],
  genericTerms: string[]
): number {
  let score = 0;

  if (candidate.cat === source.cat) score += 20;

  const sourceBadge = normalizeText([source.badge, source.badgeAr].filter(Boolean).join(' '));
  const candidateBadge = normalizeText([candidate.badge, candidate.badgeAr].filter(Boolean).join(' '));
  if (sourceBadge && candidateBadge && sourceBadge === candidateBadge) score += 15;
  else if (sourceBadge && candidateBadge && (candidateBadge.includes(sourceBadge) || sourceBadge.includes(candidateBadge))) {
    score += 10;
  }

  score += priceSimilarityScore(source.price, candidate.price);

  if (source.personalizable && candidate.personalizable) score += 4;
  if (candidate.stock > 0) score += 3;

  const nameHay = normalizeText([candidate.name, candidate.nameAr].filter(Boolean).join(' '));
  const fullHay = normalizeText(
    [candidate.name, candidate.nameAr, candidate.desc, candidate.descAr, candidate.slug.replace(/-/g, ' ')]
      .filter(Boolean)
      .join(' ')
  );

  for (const term of significantTerms) {
    if (nameHay.includes(term)) score += 12;
    else if (fullHay.includes(term)) score += 5;
  }

  for (const term of genericTerms) {
    if (nameHay.includes(term)) score += 1;
  }

  return score;
}

export async function searchSimilarProductsUI(slug: string, limit = DEFAULT_LIMIT): Promise<ChatProduct[]> {
  const source = await db.product.findUnique({
    where: { slug },
    select: productSelect,
  });
  if (!source) return [];

  const { significant, generic } = extractSignificantTerms([
    source.name,
    source.nameAr ?? '',
    source.slug,
    source.badge ?? '',
    source.badgeAr ?? '',
  ]);
  const significantTerms = expandSignificantTerms(significant);

  const candidates = await db.product.findMany({
    where: { slug: { not: slug } },
    select: productSelect,
  });

  const ranked = candidates
    .map((product) => ({
      product,
      score: scoreSimilarProduct(source, product, significantTerms, generic),
    }))
    .sort((a, b) => b.score - a.score || a.product.price - b.product.price);

  const strongMatches = ranked.filter(
    (entry) =>
      entry.score >= 18 ||
      (entry.product.cat === source.cat && entry.score >= 12) ||
      significantTerms.some((term) => normalizeText(entry.product.name).includes(term))
  );

  const pick = (pool: typeof ranked) => pool.slice(0, limit).map(({ product }) => toChatProduct(product));

  if (strongMatches.length >= limit) return pick(strongMatches);
  if (strongMatches.length > 0) return pick(strongMatches);

  const sameCategory = ranked
    .filter((entry) => entry.product.cat === source.cat)
    .sort(
      (a, b) =>
        priceSimilarityScore(source.price, b.product.price) -
          priceSimilarityScore(source.price, a.product.price) ||
        b.score - a.score
    );

  if (sameCategory.length >= limit) return pick(sameCategory);

  const sameBadge = ranked.filter((entry) => {
    if (!source.badge) return false;
    const badge = normalizeText([entry.product.badge, entry.product.badgeAr].filter(Boolean).join(' '));
    return badge.includes(normalizeText(source.badge));
  });

  const merged = [...sameCategory];
  for (const entry of sameBadge) {
    if (!merged.some((m) => m.product.slug === entry.product.slug)) merged.push(entry);
  }
  for (const entry of ranked) {
    if (!merged.some((m) => m.product.slug === entry.product.slug)) merged.push(entry);
  }

  return pick(merged);
}
