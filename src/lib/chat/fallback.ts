import type { ChatLocale } from './types';

type Rule = { keywords: string[]; responses: Record<ChatLocale, string> };

const rules: Rule[] = [
  {
    keywords: ['livraison', 'delivery', 'shipping', 'توصيل', 'شحن'],
    responses: {
      fr: 'Livraison 8 TND partout en Tunisie. Gratuite à Nabeul Centre, Soliman et Grombalia. Délai : 1-2 jours (Grand Tunis/Nabeul), 2-4 jours ailleurs. Paiement à la livraison uniquement.',
      ar: 'التوصيل 8 دينار في جميع أنحاء تونس. مجاني في نابل المركز وسوليمان وقرمبالية. المدة: 1-2 يوم (تونس الكبرى/نابل)، 2-4 أيام في المناطق الأخرى. الدفع عند الاستلام فقط.',
      en: 'Delivery is 8 TND nationwide. Free in Nabeul Centre, Soliman, and Grombalia. ETA: 1-2 days (Greater Tunis/Nabeul), 2-4 days elsewhere. Cash on delivery only.',
    },
  },
  {
    keywords: ['prix', 'price', 'combien', '9adeh', 'كم', 'سعر'],
    responses: {
      fr: 'Les prix varient selon le produit. Dites-moi ce que vous cherchez (cadeau, porte-clés, décoration…) et je consulte le catalogue pour vous donner des prix réels.',
      ar: 'تختلف الأسعار حسب المنتج. أخبرني بما تبحث عنه (هدية، ميدالية مفاتيح، ديكور…) وسأتحقق من الكتالوج لأعطيك أسعاراً دقيقة.',
      en: 'Prices vary by product. Tell me what you are looking for (gift, keychain, decor…) and I will check the catalog for real prices.',
    },
  },
  {
    keywords: ['cadeau', 'gift', 'hadiya', 'هدية', 'anniversaire'],
    responses: {
      fr: 'Je peux vous suggérer des idées cadeau depuis notre catalogue. Dites-moi pour qui c’est (enfant, couple, collègue…) et votre budget approximatif.',
      ar: 'يمكنني اقتراح أفكار هدايا من كتالوجنا. أخبرني لمن الهدية (طفل، زوجين، زميل…) وميزانيتك التقريبية.',
      en: 'I can suggest gift ideas from our catalog. Tell me who it is for (child, couple, colleague…) and your approximate budget.',
    },
  },
  {
    keywords: ['commander', 'commande', 'order', 'acheter', 'buy', 'طلب', 'شراء'],
    responses: {
      fr: 'Pour commander : choisissez un produit sur thunder3d.tn → ajoutez au panier → remplissez vos infos → validez. Paiement à la livraison. Besoin d’aide ? Contactez-nous sur WhatsApp.',
      ar: 'للطلب: اختر منتجاً على thunder3d.tn ← أضف إلى السلة ← أدخل معلوماتك ← أكد الطلب. الدفع عند الاستلام. للمساعدة تواصل معنا عبر واتساب.',
      en: 'To order: pick a product on thunder3d.tn → add to cart → enter your details → confirm. Pay on delivery. Need help? Contact us on WhatsApp.',
    },
  },
  {
    keywords: ['paiement', 'payment', 'payer', 'khlas', 'دفع'],
    responses: {
      fr: 'Nous acceptons uniquement le paiement en espèces à la livraison. Simple et sans risque.',
      ar: 'نقبل الدفع نقداً عند الاستلام فقط. بسيط وآمن.',
      en: 'We only accept cash on delivery. Simple and risk-free.',
    },
  },
  {
    keywords: ['contact', 'whatsapp', 'email', 'téléphone', 'واتساب', 'تواصل'],
    responses: {
      fr: 'Contactez-nous via le bouton WhatsApp vert sur le site ou par email : zitounalab1997@gmail.com',
      ar: 'تواصل معنا عبر زر واتساب الأخضر على الموقع أو بالبريد: zitounalab1997@gmail.com',
      en: 'Reach us via the green WhatsApp button on the site or email: zitounalab1997@gmail.com',
    },
  },
  {
    keywords: ['bonjour', 'salut', 'hello', 'hi', 'salem', 'مرحبا', 'السلام'],
    responses: {
      fr: 'Bonjour ! Je suis ThunderBot, l’assistant Thunder 3D. Je peux vous aider à trouver un produit, vérifier la livraison ou passer commande. Que cherchez-vous ?',
      ar: 'مرحباً! أنا ثندربوت، مساعد ثندر 3D. يمكنني مساعدتك في إيجاد منتج، معلومات التوصيل، أو الطلب. ماذا تبحث عن؟',
      en: 'Hello! I am ThunderBot, Thunder 3D’s assistant. I can help you find products, delivery info, or place an order. What are you looking for?',
    },
  },
  {
    keywords: ['merci', 'thank', 'شكر'],
    responses: {
      fr: 'Avec plaisir ! N’hésitez pas si vous avez d’autres questions.',
      ar: 'على الرحب والسعة! لا تتردد إن كان لديك أسئلة أخرى.',
      en: 'You are welcome! Feel free to ask if you need anything else.',
    },
  },
];

function normalize(text: string): string {
  return text.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
}

export function findRuleResponse(message: string, locale: ChatLocale = 'fr'): string | null {
  const lower = normalize(message);
  let best: string | null = null;
  let bestScore = 0;

  for (const rule of rules) {
    let score = 0;
    for (const keyword of rule.keywords) {
      if (lower.includes(normalize(keyword))) {
        score += keyword.split(' ').length;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      best = rule.responses[locale];
    }
  }

  return best;
}

export function defaultResponse(locale: ChatLocale): string {
  const responses: Record<ChatLocale, string> = {
    fr: 'Je n’ai pas bien compris. Je peux vous aider avec les produits, la livraison, les prix ou la commande. Sinon, contactez-nous sur WhatsApp.',
    ar: 'لم أفهم جيداً. يمكنني مساعدتك في المنتجات، التوصيل، الأسعار أو الطلب. أو تواصل معنا عبر واتساب.',
    en: 'I did not quite understand. I can help with products, delivery, pricing, or ordering. You can also contact us on WhatsApp.',
  };
  return responses[locale];
}

export function errorResponse(locale: ChatLocale): string {
  const responses: Record<ChatLocale, string> = {
    fr: 'Désolé, un problème est survenu. Réessayez dans un instant ou contactez-nous sur WhatsApp.',
    ar: 'عذراً، حدثت مشكلة. أعد المحاولة أو تواصل معنا عبر واتساب.',
    en: 'Sorry, something went wrong. Please try again or contact us on WhatsApp.',
  };
  return responses[locale];
}
