import type { ChatLocale, ChatProduct } from './types';

const intro: Record<ChatLocale, (name: string, count: number) => string> = {
  fr: (name, count) =>
    count > 0
      ? `Voici une sélection de produits similaires à ${name}.`
      : `Je n'ai pas trouvé de produits similaires à ${name}. Parcourez le catalogue pour découvrir nos autres articles.`,
  ar: (name, count) =>
    count > 0
      ? `إليك مجموعة من المنتجات المشابهة لـ ${name}.`
      : `لم أجد منتجات مشابهة لـ ${name}. تصفح الكتالوج لاكتشاف منتجاتنا الأخرى.`,
  en: (name, count) =>
    count > 0
      ? `Here is a selection of products similar to ${name}.`
      : `I couldn't find products similar to ${name}. Browse the catalog to discover more items.`,
};

export function summarizeSimilarProducts(
  products: ChatProduct[],
  productName: string,
  locale: ChatLocale
): string {
  return intro[locale](productName, products.length);
}
