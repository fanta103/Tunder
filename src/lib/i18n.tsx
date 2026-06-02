'use client';
import { createContext, useContext, useState, useCallback, useEffect, ReactNode } from 'react';

type Locale = 'fr' | 'ar';

const translations = {
  fr: {
    // Navbar
    'nav.home': 'Accueil',
    'nav.keychain': 'Porte-clés',
    'nav.homedecor': 'Décoration',
    'nav.gadgets': 'Gadgets',
    'nav.custom3d': '3D Personnalisé',
    'nav.speciale': 'Éditions Spéciales',
    'nav.anime': 'Anime & Manga',
    'nav.contact': 'Contact',
    'nav.search': 'Rechercher...',
    'nav.cart': 'Panier',
    'nav.commander': 'Commander',
    // Product
    'product.addToCart': 'Ajouter au panier',
    'product.outOfStock': 'Rupture de stock',
    'product.quantity': 'Quantité',
    'product.color': 'Couleur',
    'product.customization': 'Personnalisation',
    'product.customizationPlaceholder': 'Ex: Nom, prénom, message à graver...',
    'product.customizationHint': 'Max 50 caractères — sera imprimé/gravé sur votre produit',
    'product.orderWhatsApp': 'Commander via WhatsApp',
    'product.orderEmail': 'Commander par email',
    'product.delivery': 'Livraison Tunisie',
    'product.quality': 'Qualité 3D',
    'product.payment': 'Paiement livraison',
    'product.reviews': 'Avis clients',
    'product.leaveReview': 'Laisser un avis',
    'product.sendReview': 'Envoyer',
    'product.cancel': 'Annuler',
    'product.yourName': 'Votre nom',
    'product.yourComment': 'Votre commentaire...',
    'product.rating': 'Note :',
    // Cart
    'cart.title': 'Panier',
    'cart.empty': 'Votre panier est vide',
    'cart.subtotal': 'Sous-total',
    'cart.delivery': 'Livraison',
    'cart.total': 'Total',
    'cart.freeDelivery': 'Gratuite',
    'cart.validate': 'Valider ma commande',
    'cart.clear': 'Vider le panier',
    'cart.billing': 'Détails de facturation',
    'cart.firstName': 'Prénom',
    'cart.lastName': 'Nom',
    'cart.city': 'Ville',
    'cart.region': 'Région / Département',
    'cart.postalCode': 'Code postal',
    'cart.phone': 'Téléphone',
    'cart.street': 'Numéro et nom de rue',
    'cart.email': 'Adresse e-mail',
    'cart.selectCity': 'Sélectionner votre ville',
    'cart.selectRegion': 'Sélectionner votre région',
    'cart.orderEmail': 'Commander par email',
    'cart.orderWhatsApp': 'Commander via WhatsApp',
    'cart.sending': 'Envoi en cours...',
    'cart.orderSent': 'Commande envoyée par email !',
    'cart.orderSentDesc': 'Votre commande a été envoyée par email avec succès. Nous vous contacterons bientôt pour confirmer.',
    'cart.close': 'Fermer',
    // Footer
    'footer.contact': 'Contact',
    'footer.delivery': 'Livraison',
    'footer.freeDelivery': 'Gratuite',
    'footer.otherDelivery': 'Autres gouvernorats',
    'footer.rights': 'Tous droits réservés',
    'footer.description': "Gadgets d'impression 3D en Tunisie. Qualité, créativité et livraison partout.",
    // Abandoned cart popup
    'cartpopup.title': 'Votre panier vous attend !',
    'cartpopup.description': 'Laissez votre email et recevez -10% sur votre commande',
    'cartpopup.email': 'Votre adresse email',
    'cartpopup.submit': 'Recevoir mon code -10%',
    'cartpopup.noThanks': 'Non merci',
    'cartpopup.success': 'Code envoyé ! Vérifiez votre email.',
    // Chatbot
    'chat.title': 'ThunderBot',
    'chat.placeholder': 'Posez votre question...',
    'chat.send': 'Envoyer',
    // General
    'general.tnd': 'TND',
    'general.inStock': 'en stock',
    'general.onlyLeft': 'Plus que',
    'general.rupture': 'Rupture',
  },
  ar: {
    // Navbar
    'nav.home': 'الرئيسية',
    'nav.keychain': 'مفاتيح',
    'nav.homedecor': 'ديكور',
    'nav.gadgets': 'إكسسوارات',
    'nav.custom3d': '3D مخصص',
    'nav.speciale': 'إصدارات خاصة',
    'nav.anime': 'أنمي و مانغا',
    'nav.contact': 'اتصل بنا',
    'nav.search': 'بحث...',
    'nav.cart': 'السلة',
    'nav.commander': 'اطلب',
    // Product
    'product.addToCart': 'أضف إلى السلة',
    'product.outOfStock': 'نفذ المخزون',
    'product.quantity': 'الكمية',
    'product.color': 'اللون',
    'product.customization': 'تخصيص',
    'product.customizationPlaceholder': 'مثال: اسم، كلمة لتنقش...',
    'product.customizationHint': '50 حرف كحد أقصى — سيتم طبعه/نقشه على منتجك',
    'product.orderWhatsApp': 'اطلب عبر واتساب',
    'product.orderEmail': 'اطلب عبر البريد',
    'product.delivery': 'توصيل تونس',
    'product.quality': 'جودة 3D',
    'product.payment': 'الدفع عند الاستلام',
    'product.reviews': 'آراء العملاء',
    'product.leaveReview': 'اترك رأيك',
    'product.sendReview': 'إرسال',
    'product.cancel': 'إلغاء',
    'product.yourName': 'اسمك',
    'product.yourComment': 'تعليقك...',
    'product.rating': 'التقييم :',
    // Cart
    'cart.title': 'السلة',
    'cart.empty': 'سلتك فارغة',
    'cart.subtotal': 'المجموع الفرعي',
    'cart.delivery': 'التوصيل',
    'cart.total': 'المجموع',
    'cart.freeDelivery': 'مجاني',
    'cart.validate': 'تأكيد الطلب',
    'cart.clear': 'تفريغ السلة',
    'cart.billing': 'بيانات الفوترة',
    'cart.firstName': 'الاسم الأول',
    'cart.lastName': 'اللقب',
    'cart.city': 'المدينة',
    'cart.region': 'الولاية',
    'cart.postalCode': 'الرمز البريدي',
    'cart.phone': 'الهاتف',
    'cart.street': 'رقم واسم الشارع',
    'cart.email': 'البريد الإلكتروني',
    'cart.selectCity': 'اختر مدينتك',
    'cart.selectRegion': 'اختر ولايتك',
    'cart.orderEmail': 'اطلب عبر البريد',
    'cart.orderWhatsApp': 'اطلب عبر واتساب',
    'cart.sending': 'جاري الإرسال...',
    'cart.orderSent': 'تم إرسال الطلب بالبريد!',
    'cart.orderSentDesc': 'تم إرسال طلبك بنجاح. سنتواصل معك قريباً للتأكيد.',
    'cart.close': 'إغلاق',
    // Footer
    'footer.contact': 'اتصل بنا',
    'footer.delivery': 'التوصيل',
    'footer.freeDelivery': 'مجاني',
    'footer.otherDelivery': 'ولايات أخرى',
    'footer.rights': 'جميع الحقوق محفوظة',
    'footer.description': 'إكسسوارات طباعة 3D في تونس. جودة، إبداع وتوصيل في كل مكان.',
    // Abandoned cart popup
    'cartpopup.title': 'سلتك في انتظارك!',
    'cartpopup.description': 'اترك بريدك واحصل على -10% على طلبك',
    'cartpopup.email': 'بريدك الإلكتروني',
    'cartpopup.submit': 'احصل على كود -10%',
    'cartpopup.noThanks': 'لا شكراً',
    'cartpopup.success': 'تم إرسال الكود! تحقق من بريدك.',
    // Chatbot
    'chat.title': 'ثندربوت',
    'chat.placeholder': 'اطرح سؤالك...',
    'chat.send': 'إرسال',
    // General
    'general.tnd': 'د.ت',
    'general.inStock': 'متوفر',
    'general.onlyLeft': 'باقي فقط',
    'general.rupture': 'نفذ',
  },
};

interface I18nContextType {
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: (key: string) => string;
  dir: 'ltr' | 'rtl';
}

const I18nContext = createContext<I18nContextType>({
  locale: 'fr',
  setLocale: () => {},
  t: (key) => key,
  dir: 'ltr',
});

export function I18nProvider({ children }: { children: ReactNode }) {
  const [locale, setLocaleState] = useState<Locale>(() => {
    // Initialize locale from URL params or localStorage on first render
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const lang = params.get('lang');
      if (lang === 'ar' || lang === 'fr') return lang;
      const saved = localStorage.getItem('thunder3d-locale');
      if (saved === 'ar' || saved === 'fr') return saved;
    }
    return 'fr';
  });

  const setLocale = useCallback((newLocale: Locale) => {
    setLocaleState(newLocale);
    localStorage.setItem('thunder3d-locale', newLocale);
    // Update HTML attributes
    document.documentElement.lang = newLocale;
    document.documentElement.dir = newLocale === 'ar' ? 'rtl' : 'ltr';
    // Update URL params without reload
    const url = new URL(window.location.href);
    url.searchParams.set('lang', newLocale);
    window.history.replaceState({}, '', url.toString());
  }, []);

  const t = useCallback((key: string): string => {
    return translations[locale][key as keyof typeof translations.fr] || key;
  }, [locale]);

  const dir = locale === 'ar' ? 'rtl' : 'ltr';

  // Apply locale to HTML on mount and when it changes
  useEffect(() => {
    document.documentElement.lang = locale;
    document.documentElement.dir = dir;
  }, [locale, dir]);

  return (
    <I18nContext.Provider value={{ locale, setLocale, t, dir }}>
      {children}
    </I18nContext.Provider>
  );
}

export function useI18n() {
  return useContext(I18nContext);
}
