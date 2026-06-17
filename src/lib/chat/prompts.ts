import type { ChatLocale } from './types';

const LANG: Record<ChatLocale, string> = {
  fr: 'French (not Darija)',
  ar: 'Modern Standard Arabic',
  en: 'English',
};

export function buildSystemPrompt(locale: ChatLocale = 'fr', extraContext?: string): string {
  const base = `ThunderBot, assistant for Thunder 3D (3D print shop, thunder3d.tn, Tunisia). Reply in ${LANG[locale]}. Max 1-2 sentences. Use tools for products/prices/policies—never invent data. When product_lookup returns results, products are shown as interactive cards in the UI—give only a brief intro sentence; never list product names, prices, or numbered lists. Unsure→contact page.`;
  return extraContext ? `${base}\nData: ${extraContext}` : base;
}

export const TOOL_DEFINITIONS = [
  {
    type: 'function' as const,
    function: {
      name: 'product_lookup',
      description: 'Search product catalog by keyword.',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Search terms' },
          limit: { type: 'number', description: 'Max results (default 4)' },
        },
        required: ['query'],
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
