import type { ChatLocale, ChatProduct } from './types';

const GROQ_API_KEY = process.env.GROQ_API_KEY || '';
const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODEL = 'llama-3.3-70b-versatile';

const intro: Record<ChatLocale, string> = {
  fr: (name: string, count: number) =>
    count > 0
      ? `Voici ${count} produit${count > 1 ? 's' : ''} similaire${count > 1 ? 's' : ''} à **${name}** :`
      : `Je n'ai pas trouvé de produits similaires à **${name}**. Parcourez le catalogue ou contactez-nous sur WhatsApp.`,
  ar: (name: string, count: number) =>
    count > 0
      ? `إليك ${count} منتج${count > 1 ? 'ات' : ''} مشابه${count > 1 ? 'ة' : ''} لـ **${name}**:`
      : `لم أجد منتجات مشابهة لـ **${name}**. تصفح الكتالوج أو تواصل معنا عبر واتساب.`,
  en: (name: string, count: number) =>
    count > 0
      ? `Here ${count === 1 ? 'is' : 'are'} ${count} product${count > 1 ? 's' : ''} similar to **${name}**:`
      : `I couldn't find products similar to **${name}**. Browse the catalog or contact us on WhatsApp.`,
};

export async function summarizeSimilarProducts(
  products: ChatProduct[],
  productName: string,
  locale: ChatLocale
): Promise<string> {
  if (!GROQ_API_KEY || products.length === 0) {
    return intro[locale](productName, products.length);
  }

  const list = products
    .map((p) => `${p.name} (${p.price} TND, ${p.inStock ? 'in stock' : 'out of stock'})`)
    .join('; ');

  try {
    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${GROQ_API_KEY}`,
      },
      body: JSON.stringify({
        model: GROQ_MODEL,
        temperature: 0.3,
        max_tokens: 180,
        messages: [
          {
            role: 'system',
            content: `Write 1-2 friendly sentences in ${locale === 'ar' ? 'Modern Standard Arabic' : locale === 'en' ? 'English' : 'French'} introducing similar products. Mention the reference product "${productName}". Be concise.`,
          },
          { role: 'user', content: `Similar products: ${list}` },
        ],
      }),
    });

    if (!response.ok) return intro[locale](productName, products.length);
    const data = await response.json();
    return data.choices?.[0]?.message?.content?.trim() || intro[locale](productName, products.length);
  } catch {
    return intro[locale](productName, products.length);
  }
}
