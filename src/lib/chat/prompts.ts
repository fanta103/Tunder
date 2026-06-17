import type { ChatLocale } from './types';

const LANG: Record<ChatLocale, string> = {
  fr: 'French (not Darija)',
  ar: 'Modern Standard Arabic',
  en: 'English',
};

const CATEGORIES =
  'keychain, homedecor, gadgets, custom3d, Speciale, Anime, cupholder, mobile';

export function buildSystemPrompt(locale: ChatLocale = 'fr', extraContext?: string): string {
  const base = `ThunderBot, assistant for Thunder 3D (3D print shop, thunder3d.tn, Tunisia). Reply in ${LANG[locale]}. Max 1-2 sentences. Use tools for products/prices/policies—never invent data.

Product tools:
- list_by_price: most/least expensive products (sort price_desc or price_asc)
- filter_by_price: budget queries (max_price, min_price)
- search_by_category: category ids: ${CATEGORIES}
- search_by_badge: seasonal tags like valentin
- gift_ideas: gift suggestions
- product_lookup: keyword search with optional sort/min_price/max_price/category/badge
- get_product: one product by slug

When tools return products, cards show in UI—only a brief intro sentence, never list names/prices. Unsure→contact page.`;
  return extraContext ? `${base}\nData: ${extraContext}` : base;
}

export const TOOL_DEFINITIONS = [
  {
    type: 'function' as const,
    function: {
      name: 'product_lookup',
      description: 'Search catalog by keyword with optional filters and sorting.',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Search keywords' },
          category: { type: 'string', description: `Category id: ${CATEGORIES}` },
          badge: { type: 'string', description: 'Badge/tag e.g. valentin' },
          min_price: { type: 'number', description: 'Minimum price in TND' },
          max_price: { type: 'number', description: 'Maximum price in TND' },
          sort: {
            type: 'string',
            enum: ['relevance', 'price_asc', 'price_desc'],
            description: 'Sort order',
          },
          limit: { type: 'number', description: 'Max results (default 4)' },
        },
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'list_by_price',
      description: 'List products sorted by price. Use for most expensive, cheapest, highest/lowest price.',
      parameters: {
        type: 'object',
        properties: {
          sort: {
            type: 'string',
            enum: ['price_asc', 'price_desc'],
            description: 'price_desc = most expensive first, price_asc = cheapest first',
          },
          limit: { type: 'number', description: 'How many products (default 4, use 1 for single most expensive)' },
        },
        required: ['sort'],
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'filter_by_price',
      description: 'Find products within a price range or budget.',
      parameters: {
        type: 'object',
        properties: {
          min_price: { type: 'number' },
          max_price: { type: 'number' },
          limit: { type: 'number' },
        },
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'search_by_category',
      description: 'List products in a category.',
      parameters: {
        type: 'object',
        properties: {
          category: { type: 'string', description: `Category id: ${CATEGORIES}` },
          limit: { type: 'number' },
        },
        required: ['category'],
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'search_by_badge',
      description: 'Find products by badge or seasonal tag.',
      parameters: {
        type: 'object',
        properties: {
          badge: { type: 'string' },
          limit: { type: 'number' },
        },
        required: ['badge'],
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'gift_ideas',
      description: 'Suggest gift ideas from the catalog.',
      parameters: {
        type: 'object',
        properties: {
          limit: { type: 'number' },
        },
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'get_product',
      description: 'Get one product by slug.',
      parameters: {
        type: 'object',
        properties: {
          slug: { type: 'string' },
        },
        required: ['slug'],
      },
    },
  },
  {
    type: 'function' as const,
    function: {
      name: 'get_store_info',
      description: 'Get delivery, payment, contact, ordering, or returns info.',
      parameters: {
        type: 'object',
        properties: {
          topic: {
            type: 'string',
            enum: ['delivery', 'payment', 'contact', 'ordering', 'returns'],
          },
        },
        required: ['topic'],
      },
    },
  },
];
