'use client';
import { createContext, useContext, useState, useCallback, useEffect, ReactNode } from 'react';

type Locale = 'fr' | 'ar';

const translations = {
  fr: {
    // Navbar
    'nav.home': 'Accueil',
    'nav.keychain': 'Porte-clés flexibles',
    'nav.homedecor': 'Maison & Décoration',
    'nav.gadgets': 'Gadgets & Accessoires',
    'nav.custom3d': '3D Personnalisé',
    'nav.surmesure': 'Sur mesure et contact',
    'nav.speciale': 'Éditions Spéciales',
    'nav.anime': 'Anime & Manga',
    'nav.contact': 'Contact',
    'nav.search': 'Rechercher...',
    'nav.cart': 'Panier',
    'nav.commander': 'Commander',
    // Sidebar
    'sidebar.categories': 'Catégories',
    'sidebar.freeDelivery': 'Livraison gratuite',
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
    'product.quality': 'Qualité garantie',
    'product.quality3D': 'Qualité 3D',
    'product.payment': 'Paiement livraison',
    'product.return7Days': 'Retour 7 jours',
    'product.reviewCount': '({rating} - {count} avis)',
    'product.reviews': 'Avis clients',
    'product.leaveReview': 'Laisser un avis',
    'product.sendReview': 'Envoyer',
    'product.cancel': 'Annuler',
    'product.yourName': 'Votre nom',
    'product.yourComment': 'Votre commentaire...',
    'product.rating': 'Note :',
    'product.stockLeft': 'Plus que {n} en stock',
    'product.inStock': '{n} en stock',
    'product.inStockGeneric': 'En stock',
    'product.outOfStockFull': 'Rupture de stock',
    'product.chooseColor': 'Veuillez choisir une couleur',
    'product.maxQty': 'Quantité max',
    'product.orderSummary': 'Résumé de la commande',
    'product.productLabel': 'Produit',
    'product.unitPrice': 'Prix unitaire',
    'product.billingDetails': 'Détails de facturation',
    'product.orderByEmail': 'Commander par email',
    'product.orderSent': 'Commande envoyée par email !',
    'product.orderSentDesc': 'Nous avons bien reçu votre commande. Nous vous contacterons bientôt.',
    'product.fillAll': 'Veuillez remplir tous les champs de facturation',
    'product.sending': 'Envoi en cours...',
    'product.sendOrder': 'Envoyer la commande',
    'product.fillNameComment': 'Veuillez remplir votre nom et commentaire',
    'product.thanksReview': 'Merci pour votre avis ! Il sera visible après modération.',
    'product.reviewError': "Erreur lors de l'envoi de l'avis",
    // Product Card
    'productCard.outOfStock': 'Rupture',
    'productCard.onlyLeft': 'Plus que',
    'productCard.inStock': 'en stock',
    'productCard.chooseColor': 'Choisissez une couleur et quantité',
    'productCard.added': 'ajouté au panier',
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
    'cart.freeDeliveryZone': 'Livraison gratuite !',
    'cart.deliveryFee': 'Frais de livraison',
    'cart.toConfirm': 'À confirmer',
    'cart.fillBilling': 'Veuillez remplir tous les champs de facturation',
    'cart.orderSuccess': 'Commande envoyée par email !',
    'cart.orderSuccessDesc': 'Votre commande a été envoyée par email avec succès. Nous vous contacterons bientôt pour confirmer.',
    'cart.cleared': 'Panier vidé',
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
    'cartpopup.noShowAgain': 'Ne plus me proposer',
    // Chatbot
    'chat.title': 'ThunderBot',
    'chat.subtitle': 'Assistant Thunder 3D',
    'chat.placeholder': 'Posez votre question...',
    'chat.loading': 'ThunderBot réfléchit...',
    'chat.send': 'Envoyer',
    'chat.greeting': 'Bonjour ! Je suis ThunderBot, l’assistant Thunder 3D. Je peux vous aider à trouver un produit, vérifier la livraison ou passer commande. Que cherchez-vous ?',
    'chat.error': 'Désolé, un problème est survenu. Réessayez ou contactez-nous sur WhatsApp.',
    'chat.quickGift': 'Idée cadeau',
    'chat.quickGiftPrompt': 'Je cherche une idée cadeau, que me conseillez-vous ?',
    'chat.quickOrder': 'Commander',
    'chat.quickOrderPrompt': 'Comment passer une commande sur Thunder 3D ?',
    'chat.quickDelivery': 'Livraison',
    'chat.quickDeliveryPrompt': 'Quels sont les frais et délais de livraison ?',
    'chat.searching': 'Recherche de produits…',
    'chat.searchComplete': 'Recherche terminée',
    'chat.productsFound': '{n} produit(s) trouvé(s)',
    'chat.lowStock': 'Stock limité',
    'chat.similarPrompt': 'Montrez-moi des produits similaires à {name}',
    'chat.askSimilar': 'Produits similaires',
    // Flash Banner
    'flash.specialOffer': 'Offre Spéciale!',
    'flash.flashLaunch': 'Offre Flash de Lancement!',
    'flash.getDiscount': 'Obtenez',
    'flash.discountOn': 'de réduction sur les',
    'flash.keychains3D': 'Porte-clés 3D',
    // Pack Speciale
    'pack.specialOffer': 'Offre Spéciale',
    'pack.freeGift': 'Cadeau Gratuit',
    'pack.title': 'Pack Spéciale',
    'pack.description': 'Choisissez 3 produits et un cadeau gratuit sera ajouté à votre panier !',
    'pack.chooseGift': 'Choisissez votre cadeau gratuit !',
    'pack.nameToCustomize': 'Nom à personnaliser sur le porte-clés *',
    'pack.nameExample': 'Ex: Liliane',
    'pack.nameHint': 'Le nom sera gravé sur votre porte-clés personnalisé',
    'pack.added': 'Ajouté !',
    'pack.addPack': 'Ajouter le pack au panier',
    'pack.max3': 'Maximum 3 produits dans le pack!',
    'pack.packAdded': 'Pack spécial ajouté au panier avec cadeau gratuit !',
    'pack.giftPersonalized': 'Cadeau Gratuit - Personnalisé avec Nom',
    'pack.giftBookmark': 'Cadeau Gratuit - Marque-pages',
    'pack.personalizedName': 'Personnalisé',
    'pack.step1': 'Choisir 3 produits',
    'pack.step2': 'Cadeau gratuit',
    'pack.step3': 'Ajouter au panier',
    'pack.selectMore': 'Sélectionner',
    'pack.giftSubtext': 'Votre cadeau sera ajouté GRATUITEMENT à votre commande !',
    'pack.startOver': 'Recommencer la sélection',
    // Contact
    'contact.title': 'Contact',
    'contact.name': 'Nom',
    'contact.namePlaceholder': 'Votre nom',
    'contact.phone': 'Téléphone',
    'contact.governorate': 'Gouvernorat',
    'contact.selectGovernorate': 'Sélectionner',
    'contact.message': 'Message',
    'contact.messagePlaceholder': 'Votre message...',
    'contact.sendWhatsApp': 'Envoyer via WhatsApp',
    'contact.contactUs': 'Nous contacter',
    'contact.fillAll': 'Veuillez remplir tous les champs',
    'contact.sent': 'Message envoyé via WhatsApp !',
    // Testimonials
    'testimonials.title': 'Ce que disent nos clients',
    // General
    'general.tnd': 'TND',
    'general.inStock': 'en stock',
    'general.onlyLeft': 'Plus que',
    'general.rupture': 'Rupture',
    'general.previous': 'Précédent',
    'general.next': 'Suivant',
    'general.loadMore': 'Charger plus',
    // Carousel
    'carousel.from': 'Dès',
    'carousel.products': 'produits',
    'carousel.product': 'produit',
    'carousel.deliveryTunisia': 'Livraison en Tunisie',
    'carousel.discover': 'Découvrir',
    'carousel.category': 'Catégorie',
    // Category badges
    'badge.keychain': 'FABRIQUÉ EN TUNISIE',
    'badge.homedecor': 'COLLECTION DESIGN',
    'badge.gadgets': 'ANTI-STRESS & FUN',
    'badge.custom3d': 'VOTRE IDÉE, NOTRE IMPRESSION',
    'badge.anime': 'FIGURINES MANGA',
    'badge.cupholder': 'CRÉATIF & ORIGINAL',
    'badge.mobile': 'MECHA DESIGN',
    'badge.speciale': 'OFFRES EXCLUSIVES',
    'badge.default': 'IMPRESSION 3D TUNISIE',
    // Reels
    'reels.title': 'Reels',
    'reels.count': '{n} reels',
    'reels.previous': 'Reels précédents',
    'reels.next': 'Reels suivants',
    'reels.label': 'Reel',
    // Search page
    'search.title': 'Recherche',
    'search.clear': 'Effacer la recherche',
    'search.resultsCount': '{n} produits trouvés pour',
    'search.noResultsFor': 'Aucun produit trouvé pour "{q}"',
    'search.noResults': 'Aucun résultat pour "{q}"',
    'search.tryOther': 'Essayez d\'autres mots-clés ou découvrez nos recherches populaires',
    'search.popular': 'Populaire',
    'search.startSearching': 'Recherchez un produit',
    'search.startSearchingDesc': 'Tapez un mot-clé pour trouver votre produit idéal',
    'search.backHome': 'Retour à l\'accueil',
    'search.allCategories': 'Toutes les catégories',
    'search.sortDefault': 'Tri par défaut',
    'search.sortPriceAsc': 'Prix croissant',
    'search.sortPriceDesc': 'Prix décroissant',
    'search.sortNameAsc': 'Nom (A-Z)',
  },
  ar: {
    // Navbar
    'nav.home': 'الرئيسية',
    'nav.keychain': 'مفاتيح مرنة',
    'nav.homedecor': 'منزل و ديكور',
    'nav.gadgets': 'إكسسوارات و ألعاب',
    'nav.custom3d': '3D مخصص',
    'nav.surmesure': 'حسب الطلب واتصال',
    'nav.speciale': 'إصدارات خاصة',
    'nav.anime': 'أنمي و مانغا',
    'nav.contact': 'اتصل بنا',
    'nav.search': 'بحث...',
    'nav.cart': 'السلة',
    'nav.commander': 'اطلب',
    // Sidebar
    'sidebar.categories': 'الفئات',
    'sidebar.freeDelivery': 'توصيل مجاني',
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
    'product.quality': 'جودة مضمونة',
    'product.quality3D': 'جودة 3D',
    'product.payment': 'الدفع عند الاستلام',
    'product.return7Days': 'إرجاع 7 أيام',
    'product.reviewCount': '({rating} - {count} آراء)',
    'product.reviews': 'آراء العملاء',
    'product.leaveReview': 'اترك رأيك',
    'product.sendReview': 'إرسال',
    'product.cancel': 'إلغاء',
    'product.yourName': 'اسمك',
    'product.yourComment': 'تعليقك...',
    'product.rating': 'التقييم :',
    'product.stockLeft': 'باقي فقط {n}',
    'product.inStock': '{n} متوفر',
    'product.inStockGeneric': 'متوفر',
    'product.outOfStockFull': 'نفذ المخزون',
    'product.chooseColor': 'يرجى اختيار لون',
    'product.maxQty': 'الكمية القصوى',
    'product.orderSummary': 'ملخص الطلب',
    'product.productLabel': 'المنتج',
    'product.unitPrice': 'سعر الوحدة',
    'product.billingDetails': 'بيانات الفوترة',
    'product.orderByEmail': 'اطلب عبر البريد',
    'product.orderSent': 'تم إرسال الطلب بالبريد!',
    'product.orderSentDesc': 'تلقينا طلبك. سنتواصل معك قريباً.',
    'product.fillAll': 'يرجى ملء جميع حقول الفوترة',
    'product.sending': 'جاري الإرسال...',
    'product.sendOrder': 'إرسال الطلب',
    'product.fillNameComment': 'يرجى ملء اسمك وتعليقك',
    'product.thanksReview': 'شكراً لرأيك! سيظهر بعد المراجعة.',
    'product.reviewError': 'خطأ في إرسال الرأي',
    // Product Card
    'productCard.outOfStock': 'نفذ',
    'productCard.onlyLeft': 'باقي فقط',
    'productCard.inStock': 'متوفر',
    'productCard.chooseColor': 'اختر لوناً وكمية',
    'productCard.added': 'أضيف إلى السلة',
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
    'cart.freeDeliveryZone': 'توصيل مجاني!',
    'cart.deliveryFee': 'رسوم التوصيل',
    'cart.toConfirm': 'للتأكيد',
    'cart.fillBilling': 'يرجى ملء جميع حقول الفوترة',
    'cart.orderSuccess': 'تم إرسال الطلب بالبريد!',
    'cart.orderSuccessDesc': 'تم إرسال طلبك بنجاح بالبريد. سنتواصل معك قريباً للتأكيد.',
    'cart.cleared': 'تم تفريغ السلة',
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
    'cartpopup.noShowAgain': 'لا تعرض لي مرة أخرى',
    // Chatbot
    'chat.title': 'ثندربوت',
    'chat.subtitle': 'مساعد ثندر 3D',
    'chat.placeholder': 'اطرح سؤالك...',
    'chat.loading': 'ثندربوت يفكر...',
    'chat.send': 'إرسال',
    'chat.greeting': 'مرحباً! أنا ثندربوت، مساعد ثندر 3D. يمكنني مساعدتك في إيجاد منتج، معلومات التوصيل، أو الطلب. ماذا تبحث عن؟',
    'chat.error': 'عذراً، حدثت مشكلة. أعد المحاولة أو تواصل معنا عبر واتساب.',
    'chat.quickGift': 'فكرة هدية',
    'chat.quickGiftPrompt': 'أبحث عن فكرة هدية، ماذا تنصحني؟',
    'chat.quickOrder': 'طلب',
    'chat.quickOrderPrompt': 'كيف أطلب من ثندر 3D؟',
    'chat.quickDelivery': 'توصيل',
    'chat.quickDeliveryPrompt': 'ما هي رسوم ومدة التوصيل؟',
    'chat.searching': 'جاري البحث عن المنتجات…',
    'chat.searchComplete': 'اكتمل البحث',
    'chat.productsFound': 'تم العثور على {n} منتج',
    'chat.lowStock': 'مخزون محدود',
    'chat.similarPrompt': 'أرني منتجات مشابهة لـ {name}',
    'chat.askSimilar': 'منتجات مشابهة',
    // Flash Banner
    'flash.specialOffer': 'عرض خاص!',
    'flash.flashLaunch': 'عرض إطلاق فلاش!',
    'flash.getDiscount': 'احصل على',
    'flash.discountOn': 'خصم على',
    'flash.keychains3D': 'مفاتيح ثلاثية الأبعاد',
    // Pack Speciale
    'pack.specialOffer': 'عرض خاص',
    'pack.freeGift': 'هدية مجانية',
    'pack.title': 'باقة خاصة',
    'pack.description': 'اختر 3 منتجات وستضاف هدية مجانية إلى سلتك!',
    'pack.chooseGift': 'اختر هديتك المجانية!',
    'pack.nameToCustomize': 'الاسم المراد تخصيصه على المفتاح *',
    'pack.nameExample': 'مثال: ليلى',
    'pack.nameHint': 'سيتم نقش الاسم على مفتاحك المخصص',
    'pack.added': 'تمت الإضافة!',
    'pack.addPack': 'أضف الباقة إلى السلة',
    'pack.max3': 'الحد الأقصى 3 منتجات في الباقة!',
    'pack.packAdded': 'تمت إضافة الباقة الخاصة إلى السلة مع هدية مجانية!',
    'pack.giftPersonalized': 'هدية مجانية - مخصص باسم',
    'pack.giftBookmark': 'هدية مجانية - إشارة مرجعية',
    'pack.personalizedName': 'مخصص',
    'pack.step1': 'اختر 3 منتجات',
    'pack.step2': 'هدية مجانية',
    'pack.step3': 'أضف إلى السلة',
    'pack.selectMore': 'اختر',
    'pack.giftSubtext': 'ستُضاف هديتك مجانًا إلى طلبك!',
    'pack.startOver': 'إعادة الاختيار',
    // Contact
    'contact.title': 'اتصل بنا',
    'contact.name': 'الاسم',
    'contact.namePlaceholder': 'اسمك',
    'contact.phone': 'الهاتف',
    'contact.governorate': 'الولاية',
    'contact.selectGovernorate': 'اختر',
    'contact.message': 'الرسالة',
    'contact.messagePlaceholder': 'رسالتك...',
    'contact.sendWhatsApp': 'أرسل عبر واتساب',
    'contact.contactUs': 'تواصل معنا',
    'contact.fillAll': 'يرجى ملء جميع الحقول',
    'contact.sent': 'تم إرسال الرسالة عبر واتساب!',
    // Testimonials
    'testimonials.title': 'ما يقوله عملاؤنا',
    // General
    'general.tnd': 'د.ت',
    'general.inStock': 'متوفر',
    'general.onlyLeft': 'باقي فقط',
    'general.rupture': 'نفذ',
    'general.previous': 'السابق',
    'general.next': 'التالي',
    'general.loadMore': 'تحميل المزيد',
    // Carousel
    'carousel.from': 'ابتداءً من',
    'carousel.products': 'منتجات',
    'carousel.product': 'منتج',
    'carousel.deliveryTunisia': 'توصيل في تونس',
    'carousel.discover': 'اكتشف',
    'carousel.category': 'الفئة',
    // Category badges
    'badge.keychain': 'صنع في تونس',
    'badge.homedecor': 'مجموعة ديزاين',
    'badge.gadgets': 'ألعاب و ترفيه',
    'badge.custom3d': 'فكرتك، طباعتنا',
    'badge.anime': 'مجسمات أنمي',
    'badge.cupholder': 'إبداعي و أصلي',
    'badge.mobile': 'تصميم ميكا',
    'badge.speciale': 'عروض حصرية',
    'badge.default': 'طباعة 3D تونس',
    // Reels
    'reels.title': 'ريلز',
    'reels.count': '{n} ريل',
    'reels.previous': 'الريلز السابقة',
    'reels.next': 'الريلز التالية',
    'reels.label': 'ريل',
    // Search page
    'search.title': 'بحث',
    'search.clear': 'مسح البحث',
    'search.resultsCount': '{n} منتجات موجودة لـ',
    'search.noResultsFor': 'لا يوجد منتج لـ "{q}"',
    'search.noResults': 'لا توجد نتائج لـ "{q}"',
    'search.tryOther': 'جرب كلمات أخرى أو اكتشف عمليات البحث الشائعة',
    'search.popular': 'شائع',
    'search.startSearching': 'ابحث عن منتج',
    'search.startSearchingDesc': 'اكتب كلمة للعثور على منتجك المثالي',
    'search.backHome': 'العودة للرئيسية',
    'search.allCategories': 'كل الفئات',
    'search.sortDefault': 'الترتيب الافتراضي',
    'search.sortPriceAsc': 'السعر تصاعدي',
    'search.sortPriceDesc': 'السعر تنازلي',
    'search.sortNameAsc': 'الاسم (أ-ي)',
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
    document.cookie = `lang=${newLocale}; path=/; max-age=${60 * 60 * 24 * 365}`;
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

/**
 * Helper to get the localized version of a database field.
 * Usage: tDb(product, 'name') → returns product.nameAr if locale is 'ar' and nameAr exists, else product.name
 * Works for any object with field + fieldAr pattern (name/nameAr, desc/descAr, badge/badgeAr)
 */
export function useTDb() {
  const { locale } = useI18n();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return function tDb(obj: any, field: string): string {
    if (locale === 'ar') {
      const arField = field + 'Ar';
      const arValue = obj?.[arField] as string | null | undefined;
      if (arValue && arValue.trim()) return arValue;
    }
    return (obj?.[field] as string) || '';
  };
}
