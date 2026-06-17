import { db } from '@/lib/db';
import type { ChatProduct } from './types';

const DEFAULT_LIMIT = 4;

function capStock(stock: number): number {
  return stock > 4 ? 4 : stock;
}

function toChatProduct(product: {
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

interface CompactProduct {
  n: string;
  na?: string;
  p: number;
  op?: number;
  cat: string;
  slug: string;
  ok: boolean;
  badge?: string;
  custom?: boolean;
  d?: string;
}

function toCompact(product: ChatProduct): CompactProduct {
  const item: CompactProduct = {
    n: product.name,
    p: product.price,
    cat: product.category,
    slug: product.slug,
    ok: product.inStock,
  };
  if (product.nameAr) item.na = product.nameAr;
  if (product.originalPrice) item.op = product.originalPrice;
  return item;
}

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
  personalizable: true,
} as const;

function scoreProducts(
  products: Array<{
    name: string;
    nameAr: string | null;
    desc: string;
    descAr: string | null;
    cat: string;
    slug: string;
    price: number;
    originalPrice: number | null;
    img: string;
    stock: number;
    badge: string | null;
    personalizable: boolean;
  }>,
  query: string,
  limit: number
): ChatProduct[] {
  const q = query.trim().toLowerCase();
  const terms = q.split(/\s+/).filter(Boolean);

  return products
    .map((product) => {
      const haystack = [product.name, product.nameAr, product.desc, product.descAr, product.cat]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      let score = 0;
      for (const term of terms) {
        if (haystack.includes(term)) score += 1;
      }
      if (product.name.toLowerCase().includes(q)) score += 3;
      if (product.cat.toLowerCase().includes(q)) score += 2;

      return { product, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ product }) => toChatProduct(product));
}

export async function searchProductsUI(query: string, limit = DEFAULT_LIMIT): Promise<ChatProduct[]> {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const products = await db.product.findMany({
    orderBy: [{ order: 'asc' }, { id: 'asc' }],
    select: productSelect,
  });

  return scoreProducts(products, q, limit);
}

export async function searchSimilarProductsUI(slug: string, limit = DEFAULT_LIMIT): Promise<ChatProduct[]> {
  const source = await db.product.findUnique({
    where: { slug },
    select: { name: true, nameAr: true, cat: true, desc: true, descAr: true },
  });
  if (!source) return [];

  const products = await db.product.findMany({
    where: { slug: { not: slug } },
    orderBy: [{ order: 'asc' }, { id: 'asc' }],
    select: productSelect,
  });

  const terms = [
    ...source.name.toLowerCase().split(/\s+/),
    ...(source.nameAr?.split(/\s+/) ?? []),
    source.cat.toLowerCase(),
  ].filter((t) => t.length > 2);

  const scored = products
    .map((product) => {
      const haystack = [product.name, product.nameAr, product.desc, product.descAr, product.cat]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();

      let score = 0;
      if (product.cat === source.cat) score += 6;
      for (const term of terms) {
        if (haystack.includes(term)) score += 1;
      }

      return { product, score };
    })
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, limit);

  if (scored.length > 0) {
    return scored.map(({ product }) => toChatProduct(product));
  }

  return products
    .filter((p) => p.cat === source.cat)
    .slice(0, limit)
    .map(toChatProduct);
}

type StoreTopic = 'delivery' | 'payment' | 'contact' | 'ordering' | 'returns';

export async function getStoreInfo(topic: StoreTopic): Promise<string> {
  const settings = await db.siteSetting.findFirst({ where: { id: 1 } });

  const freeZones = settings?.freeZones
    ? settings.freeZones.split(',').map((z) => z.trim()).filter(Boolean).join(', ')
    : 'Nabeul Centre, Soliman, Grombalia';

  const fee = settings?.deliveryFee ?? 8;
  const email = settings?.email || 'zitounalab1997@gmail.com';

  const lines: Record<StoreTopic, string> = {
    delivery: `Fee ${fee} TND; free ${freeZones}; 1-2d GT/Nabeul, 2-4d elsewhere`,
    payment: 'Cash on delivery only',
    contact: `WhatsApp on site; ${email}`,
    ordering: 'Browse thunder3d.tn → add to cart → checkout → pay on delivery',
    returns: 'Damaged on arrival: contact within 48h; defect exchange possible',
  };

  return lines[topic];
}

export interface ToolResult {
  content: string;
  products?: ChatProduct[];
}

export async function executeTool(name: string, args: Record<string, unknown>): Promise<ToolResult> {
  try {
    if (name === 'product_lookup') {
      const query = String(args.query ?? '');
      const limit = typeof args.limit === 'number' ? Math.min(args.limit, 5) : DEFAULT_LIMIT;
      const products = await searchProductsUI(query, limit);
      if (products.length === 0) return { content: '{"c":0}' };
      return {
        content: JSON.stringify({ c: products.length, items: products.map(toCompact) }),
        products,
      };
    }

    if (name === 'get_store_info') {
      const topic = (args.topic as StoreTopic) ?? 'delivery';
      const info = await getStoreInfo(topic);
      return { content: JSON.stringify({ [topic]: info }) };
    }

    return { content: '{"err":"unknown"}' };
  } catch {
    return { content: '{"err":"tool"}' };
  }
}

const PRODUCT_HINT =
  /produit|product|cadeau|gift|renard|fox|prix|price|catalogue|acheter|buy|commander|order|porte.?cl|d[eé]cor|gadget|chaise|chair|table|similar|semblable|pareil|هدية|منتج|سعر|شراء|مشابه/i;

export async function prefetchStoreContext(message: string): Promise<string | null> {
  if (PRODUCT_HINT.test(message)) return null;

  const n = message.toLowerCase();

  if (/(livraison|delivery|توصيل|شحن|frais)/i.test(n)) {
    return await getStoreInfo('delivery');
  }
  if (/(paiement|payment|payer|دفع|cash)/i.test(n)) {
    return await getStoreInfo('payment');
  }
  if (/(contact|whatsapp|email|t[eé]l|واتساب|تواصل)/i.test(n)) {
    return await getStoreInfo('contact');
  }
  if (/(commander|commande|order|acheter|طلب|شراء)/i.test(n)) {
    return await getStoreInfo('ordering');
  }
  if (/(retour|rembourse|échange|returns|استرجاع)/i.test(n)) {
    return await getStoreInfo('returns');
  }

  return null;
}

export function isProductQuery(message: string): boolean {
  return PRODUCT_HINT.test(message);
}
