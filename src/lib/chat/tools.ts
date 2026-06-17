import type { ChatProduct } from './types';
import {
  detectDirectSearchIntent,
  directSearchIntro,
  getProductBySlug,
  getProductsByPriceSort,
  runDirectSearchIntent,
  searchByBadge,
  searchByCategory,
  searchByPriceRange,
  searchGiftIdeas,
  searchProducts,
  searchProductsUI,
  searchSimilarProductsUI,
} from './search';
import { getStoreInfo, type StoreTopic } from './store-info';

export {
  detectDirectSearchIntent,
  directSearchIntro,
  runDirectSearchIntent,
  searchProductsUI,
  searchSimilarProductsUI,
};

interface CompactProduct {
  n: string;
  na?: string;
  p: number;
  op?: number;
  cat: string;
  slug: string;
  ok: boolean;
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

export interface ToolResult {
  content: string;
  products?: ChatProduct[];
}

function productsResult(products: ChatProduct[]): ToolResult {
  if (!products.length) return { content: '{"c":0}' };
  return {
    content: JSON.stringify({ c: products.length, items: products.map(toCompact) }),
    products,
  };
}

export async function executeTool(name: string, args: Record<string, unknown>): Promise<ToolResult> {
  try {
    if (name === 'product_lookup') {
      const limit = typeof args.limit === 'number' ? Math.min(args.limit, 5) : 4;
      const sort =
        args.sort === 'price_asc' || args.sort === 'price_desc' ? args.sort : 'relevance';

      const products = await searchProducts({
        query: args.query ? String(args.query) : undefined,
        category: args.category ? String(args.category) : undefined,
        badge: args.badge ? String(args.badge) : undefined,
        minPrice: typeof args.min_price === 'number' ? args.min_price : undefined,
        maxPrice: typeof args.max_price === 'number' ? args.max_price : undefined,
        sort,
        limit,
      });
      return productsResult(products);
    }

    if (name === 'list_by_price') {
      const sort = args.sort === 'price_asc' ? 'price_asc' : 'price_desc';
      const limit = typeof args.limit === 'number' ? Math.min(args.limit, 5) : 4;
      return productsResult(await getProductsByPriceSort(sort, limit));
    }

    if (name === 'search_by_category') {
      const limit = typeof args.limit === 'number' ? Math.min(args.limit, 5) : 4;
      return productsResult(await searchByCategory(String(args.category ?? ''), limit));
    }

    if (name === 'filter_by_price') {
      const limit = typeof args.limit === 'number' ? Math.min(args.limit, 5) : 4;
      return productsResult(
        await searchByPriceRange(
          typeof args.min_price === 'number' ? args.min_price : undefined,
          typeof args.max_price === 'number' ? args.max_price : undefined,
          limit
        )
      );
    }

    if (name === 'search_by_badge') {
      const limit = typeof args.limit === 'number' ? Math.min(args.limit, 5) : 4;
      return productsResult(await searchByBadge(String(args.badge ?? ''), limit));
    }

    if (name === 'get_product') {
      const product = await getProductBySlug(String(args.slug ?? ''));
      if (!product) return { content: '{"found":false}' };
      return { content: JSON.stringify({ found: true, item: toCompact(product) }), products: [product] };
    }

    if (name === 'gift_ideas') {
      const limit = typeof args.limit === 'number' ? Math.min(args.limit, 5) : 4;
      return productsResult(await searchGiftIdeas(limit));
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
  /produit|product|cadeau|gift|renard|fox|prix|price|catalogue|acheter|buy|commander|order|porte.?cl|d[eé]cor|gadget|chaise|chair|table|similar|semblable|pareil|cher|cheap|expensive|budget|valentin|anime|manga|fidget|هدية|منتج|سعر|شراء|مشابه|اغلى|ارخص/i;

export async function prefetchStoreContext(message: string): Promise<string | null> {
  if (PRODUCT_HINT.test(message) || detectDirectSearchIntent(message)) return null;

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
  return PRODUCT_HINT.test(message) || Boolean(detectDirectSearchIntent(message));
}
