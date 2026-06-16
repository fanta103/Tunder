// ProductModal — reviews are NOT added to local state after submission (moderation workflow)
'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Minus, Plus, ShoppingCart, Mail, Truck, Shield, CreditCard, ChevronLeft, ChevronRight, ZoomIn, MessageCircle, Film, Loader2, CheckCircle, User, Phone, MapPin, Building, Hash, MailOpen, Star, Send } from 'lucide-react';
import { Product } from '@/lib/data';
import { useStore } from '@/lib/store';
import { useSiteData, type ProductWithRelations } from '@/lib/use-data';
import { trackViewContent, trackAddToCart, trackInitiateCheckout, trackPurchase } from '@/lib/tracking';
import { toast } from 'sonner';
import { useI18n, useTDb } from '@/lib/i18n';
import { getProductModalUrl, getThumbnailUrl } from '@/lib/cloudinary';

// Convert API product to component-friendly format
function toProduct(p: ProductWithRelations): Product {
  // Sort media: videos first, then images — makes video content more discoverable
  const mediaSorted = [...(p.media || [])].sort((a, b) => {
    if (a.type === 'video' && b.type !== 'video') return -1;
    if (a.type !== 'video' && b.type === 'video') return 1;
    return 0;
  });
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    nameAr: p.nameAr ?? undefined,
    cat: p.cat,
    price: p.price,
    originalPrice: p.originalPrice ?? undefined,
    img: p.img,
    badge: p.badge || '',
    badgeAr: p.badgeAr ?? undefined,
    desc: p.desc || '',
    descAr: p.descAr ?? undefined,
    stock: p.stock,
    colors: p.colors.map((c) => ({ id: c.colorId, name: c.name, nameAr: c.nameAr ?? undefined, img: c.img })),
    media: mediaSorted.map((m) => ({ type: m.type as 'image' | 'video', url: m.url })),
  };
}

interface BillingDetails {
  firstName: string;
  lastName: string;
  city: string;
  region: string;
  postalCode: string;
  street: string;
  phone: string;
  email: string;
}

const emptyBilling: BillingDetails = {
  firstName: '',
  lastName: '',
  city: '',
  region: '',
  postalCode: '',
  street: '',
  phone: '',
  email: '',
};

export function ProductModal() {
  const { products: rawProducts, categories, settings, deliveryZones, isLoading } = useSiteData();
  const { selectedProductId, setSelectedProductId, addToCart, getStock, setCartOpen } = useStore();
  const { t } = useI18n();
  const tDb = useTDb();

  // Fetch full product details (with media, desc) on demand when modal opens
  const [fullProduct, setFullProduct] = useState<ProductWithRelations | null>(null);
  const [fullProductLoading, setFullProductLoading] = useState(false);

  useEffect(() => {
    if (selectedProductId === null) {
      setFullProduct(null);
      return;
    }
    // Find the slim product from the list first
    const slimProduct = rawProducts.find((p) => p.id === selectedProductId);
    if (!slimProduct) return;

    // If slim product already has media (full data), use it directly
    if (slimProduct.media && slimProduct.media.length > 0) {
      setFullProduct(slimProduct);
      return;
    }

    // Otherwise fetch full product details on demand
    setFullProductLoading(true);
    fetch(`/api/products/${selectedProductId}`)
      .then((res) => res.json())
      .then((data) => setFullProduct(data))
      .catch(() => setFullProduct(slimProduct)) // fallback to slim data
      .finally(() => setFullProductLoading(false));
  }, [selectedProductId, rawProducts]);

  const product: Product | undefined = useMemo(() => {
    const raw = fullProduct || rawProducts.find((p) => p.id === selectedProductId);
    return raw ? toProduct(raw) : undefined;
  }, [fullProduct, rawProducts, selectedProductId]);

  const [selectedColor, setSelectedColor] = useState<string>('');
  const [quantity, setQuantity] = useState(1);
  const [mediaIndex, setMediaIndex] = useState(0);
  const [isZoomed, setIsZoomed] = useState(false);
  const [customization, setCustomization] = useState('');

  // Review state
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewName, setReviewName] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviews, setReviews] = useState<{ id: number; name: string; rating: number; comment: string; createdAt: string }[]>([]);
  const [reviewsLoaded, setReviewsLoaded] = useState(false);

  // Email order form state
  const [showEmailForm, setShowEmailForm] = useState(false);
  const [billing, setBilling] = useState<BillingDetails>(emptyBilling);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  // Sync state when product changes
  const [prevId, setPrevId] = useState<number | null>(null);
  if (product && product.id !== prevId) {
    setPrevId(product.id);
    setSelectedColor(product.colors?.[0]?.id ?? 'default');
    setQuantity(1);
    setMediaIndex(0);
    setIsZoomed(false);
    setCustomization('');
    setShowReviewForm(false);
    setReviewName('');
    setReviewRating(5);
    setReviewComment('');
    setReviews([]);
    setReviewsLoaded(false);
    setShowEmailForm(false);
    setEmailSent(false);
    setBilling(emptyBilling);
    // Track view content event
    trackViewContent({ id: product.id, name: product.name, price: product.price, category: product.cat });
  }

  // Keyboard navigation for media
  useEffect(() => {
    if (!product) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        setMediaIndex((i) => Math.min(i + 1, (product.media?.length ?? 1) - 1));
      } else if (e.key === 'ArrowLeft') {
        setMediaIndex((i) => Math.max(i - 1, 0));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [product]);

  if (!product) return null;

  const stock = getStock(product.id);
  const isOutOfStock = stock <= 0;
  const currentColor = product.colors?.find((c) => c.id === selectedColor);
  const currentImg = currentColor?.img ?? (product.media?.length ? product.media[Math.min(mediaIndex, product.media.length - 1)]?.url : null) ?? product.img;
  const catName = tDb(categories.find((c) => c.id === product.cat) || { name: product.cat, nameAr: null }, 'name');
  const colorName = tDb(currentColor || { name: 'Standard', nameAr: null }, 'name');
  const itemTotal = product.price * quantity;
  const deliveryFee = deliveryZones.find(z => z.name === billing.city)?.type === 'free' ? 0 : (settings?.deliveryFee ?? 8);

  const isBillingValid =
    billing.firstName.trim() &&
    billing.lastName.trim() &&
    billing.city.trim() &&
    billing.region.trim() &&
    billing.postalCode.trim() &&
    billing.street.trim() &&
    billing.phone.trim() &&
    billing.email.trim();

  const updateBilling = (field: keyof BillingDetails, value: string) => {
    setBilling({ ...billing, [field]: value });
  };

  const loadReviews = async () => {
    if (reviewsLoaded || !product) return;
    try {
      const res = await fetch(`/api/reviews?productId=${product.id}`);
      if (res.ok) {
        const data = await res.json();
        setReviews(data);
      }
    } catch {}
    setReviewsLoaded(true);
  };

  const handleSubmitReview = async () => {
    if (!reviewName.trim() || !reviewComment.trim()) {
      toast.error(t('product.fillNameComment'));
      return;
    }
    setReviewSubmitting(true);
    try {
      const res = await fetch('/api/reviews', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId: product.id,
          name: reviewName.trim(),
          rating: reviewRating,
          comment: reviewComment.trim(),
        }),
      });
      if (!res.ok) throw new Error('Erreur');
      // Note: the review is saved with published=false (pending moderation).
      // We do NOT add it to the local `reviews` state — it will appear
      // only after the admin approves it.
      setReviewName('');
      setReviewComment('');
      setReviewRating(5);
      setShowReviewForm(false);
      toast.success(t('product.thanksReview'));
    } catch {
      toast.error(t('product.reviewError'));
    } finally {
      setReviewSubmitting(false);
    }
  };

  const handleAddToCart = () => {
    if (isOutOfStock) return;
    if (product.colors && product.colors.length > 0 && !selectedColor) {
      toast.error(t('product.chooseColor'));
      return;
    }
    if (quantity > stock) {
      toast.error(`${t('product.maxQty')} : ${stock}`);
      return;
    }
    const colorObj = product.colors?.find((c) => c.id === selectedColor);
    const cn = tDb(colorObj || { name: 'Standard', nameAr: null }, 'name');
    addToCart({
      id: product.id,
      name: product.name,
      nameAr: product.nameAr,
      color: cn,
      price: product.price,
      img: colorObj?.img ?? product.img,
      customization: customization || undefined,
    }, quantity);
    // Track add to cart event
    trackAddToCart({ id: product.id, name: product.name, price: product.price, quantity });
    toast.success(`${quantity}× "${tDb(product, 'name')}" (${cn})${customization ? ` — "${customization}"` : ''} ${t('productCard.added')}`);
    setSelectedProductId(null);
  };

  const handleWhatsAppOrder = () => {
    const customText = customization ? `\n• ${t('product.customization')}: ${customization}` : '';
    const message = `Bonjour ! Je souhaite commander :\n\n• ${tDb(product, 'name')}\n• ${t('product.color')}: ${colorName}\n• ${t('product.quantity')}: ${quantity}\n• ${t('product.unitPrice')}: ${product.price} ${t('general.tnd')}\n• ${t('cart.total')}: ${itemTotal} ${t('general.tnd')}${customText}\n\nMerci !`;
    const whatsappUrl = settings?.whatsappUrl || `https://wa.me/21650036264`;
    window.open(`${whatsappUrl}?text=${encodeURIComponent(message)}`, '_blank');
  };

  const handleEmailOrderClick = () => {
    if (isOutOfStock) return;
    // Track initiate checkout event
    trackInitiateCheckout(itemTotal, quantity);
    setShowEmailForm(true);
    setEmailSent(false);
  };

  const handleSendEmailOrder = async () => {
    if (!isBillingValid) {
      toast.error(t('product.fillAll'));
      return;
    }

    setSendingEmail(true);
    try {
      const customerAddress = `${billing.street}, ${billing.city}, ${billing.region} ${billing.postalCode}`;

      const res = await fetch('/api/send-order-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: `${billing.firstName} ${billing.lastName}`,
          customerPhone: billing.phone.trim(),
          customerEmail: billing.email.trim(),
          customerAddress,
          customerCity: billing.city.trim(),
          customerRegion: billing.region.trim(),
          customerPostalCode: billing.postalCode.trim(),
          customerStreet: billing.street.trim(),
          customerZone: billing.city,
          items: [{
            name: tDb(product, 'name'),
            color: colorName,
            quantity,
            price: product.price,
            total: itemTotal,
          }],
          subtotal: itemTotal,
          deliveryFee: billing.city ? deliveryFee : 0,
          total: billing.city ? itemTotal + deliveryFee : itemTotal,
          source: 'product',
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Erreur lors de l\'envoi');
      }

      setEmailSent(true);
      // Track purchase event
      if (data.orderId) {
        trackPurchase(String(data.orderId), billing.city ? itemTotal + deliveryFee : itemTotal);
      }
      toast.success(t('product.orderSent'));
    } catch (err: any) {
      toast.error(err.message || 'Erreur lors de l\'envoi de la commande');
    } finally {
      setSendingEmail(false);
    }
  };

  const badgeColors: Record<string, string> = {
    // French badges
    'Populaire': 'bg-thunder-accent/20 text-thunder-accent-light border-thunder-accent/30',
    'Nouveau': 'bg-green-500/20 text-green-400 border-green-500/30',
    'Best-seller': 'bg-amber-500/20 text-amber-400 border-amber-500/30',
    'Édition limitée': 'bg-rose-500/20 text-rose-400 border-rose-500/30',
    'Promo': 'bg-red-500/20 text-red-400 border-red-500/30',
    'Flash': 'bg-orange-500/20 text-orange-400 border-orange-500/30',
    // Arabic badges
    'شائع': 'bg-thunder-accent/20 text-thunder-accent-light border-thunder-accent/30',
    'جديد': 'bg-green-500/20 text-green-400 border-green-500/30',
    'الأكثر مبيعاً': 'bg-amber-500/20 text-amber-400 border-amber-500/30',
    'إصدار محدود': 'bg-rose-500/20 text-rose-400 border-rose-500/30',
    'تخفيض': 'bg-red-500/20 text-red-400 border-red-500/30',
    'فلاش': 'bg-orange-500/20 text-orange-400 border-orange-500/30',
  };

  return (
    <Dialog open={selectedProductId !== null} onOpenChange={(open) => !open && setSelectedProductId(null)}>
      <DialogContent className="sm:max-w-4xl max-h-[95vh] sm:max-h-[90vh] overflow-y-auto p-0 gap-0 w-[98vw] sm:w-auto" showCloseButton={true}>
        <DialogTitle className="sr-only">{tDb(product, 'name')}</DialogTitle>
        <div className="flex flex-col md:flex-row">
          {/* Left: Media */}
          <div className="md:w-1/2 p-3 sm:p-4 bg-thunder-surface/50">
            {/* Loading indicator while fetching full product media */}
            {fullProductLoading && (
              <div className="relative aspect-square rounded-lg overflow-hidden bg-card mb-3 flex items-center justify-center">
                <Loader2 className="h-8 w-8 animate-spin text-thunder-accent" />
                <span className="sr-only">Chargement...</span>
              </div>
            )}
            {/* Main media display */}
            {!fullProductLoading && (
            <div className="relative aspect-square rounded-lg overflow-hidden bg-card mb-3">
              {(() => {
                const hasMedia = product.media && product.media.length > 0;
                const safeIndex = hasMedia ? Math.min(mediaIndex, product.media.length - 1) : 0;
                const currentMedia = hasMedia ? product.media[safeIndex] : null;
                const isVideo = currentMedia?.type === 'video' || currentMedia?.url?.match(/\.(mp4|webm|ogg|mov)(\?|$)/i);
                const displayImg = currentImg || product.img || '';
                if (isVideo) {
                  return (
                    <video
                      src={currentMedia?.url}
                      controls
                      className="h-full w-full object-contain bg-black"
                      autoPlay={false}
                    />
                  );
                }
                return (
                  <img
                    src={getProductModalUrl(displayImg)}
                    alt={tDb(product, 'name')}
                    className={`h-full w-full object-cover transition-transform duration-300 cursor-zoom-in ${isZoomed ? 'scale-150' : ''}`}
                    onClick={() => setIsZoomed(!isZoomed)}
                    loading="lazy"
                    decoding="async"
                    onError={(e) => {
                      const target = e.target as HTMLImageElement;
                      target.src = product.img || '';
                    }}
                  />
                );
              })()}
              {isZoomed && (() => { const m = product.media?.[Math.min(mediaIndex, (product.media?.length ?? 1) - 1)]; return m?.type !== 'video'; })() && (
                <div className="absolute top-2 right-2">
                  <ZoomIn className="h-4 w-4 text-white/60" />
                </div>
              )}
              {/* Video badge when current media is video */}
              {(() => { const m = product.media?.[Math.min(mediaIndex, (product.media?.length ?? 1) - 1)]; return m?.type === 'video'; })() && (
                <div className="absolute top-2 left-2 bg-black/60 backdrop-blur-sm text-white text-[10px] font-medium px-2 py-0.5 rounded-full flex items-center gap-1">
                  <Film className="h-3 w-3" /> Video
                </div>
              )}
              {/* Navigation arrows for media */}
              {(product.media && product.media.length > 0) && product.media.length > 1 && (
                <>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="absolute left-1 top-1/2 -translate-y-1/2 h-7 w-7 bg-black/40 text-white hover:bg-black/60"
                    onClick={() => setMediaIndex((i) => Math.max(i - 1, 0))}
                    disabled={mediaIndex === 0}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 bg-black/40 text-white hover:bg-black/60"
                    onClick={() => setMediaIndex((i) => Math.min(i + 1, (product.media?.length ?? 1) - 1))}
                    disabled={Math.min(mediaIndex, (product.media?.length ?? 1) - 1) >= (product.media?.length ?? 1) - 1}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </>
              )}
            </div>
            )}
            {/* Thumbnails — larger and more visible */}
            {product.media && product.media.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {product.media.map((m, i) => (
                  <button
                    key={i}
                    onClick={() => { setMediaIndex(i); setIsZoomed(false); }}
                    className={`shrink-0 h-12 w-12 rounded-md overflow-hidden border-2 transition-all relative ${
                      i === mediaIndex ? 'border-thunder-accent ring-1 ring-thunder-accent/30' : 'border-transparent opacity-60 hover:opacity-100'
                    }`}
                  >
                    {m.type === 'video' ? (
                      <div className="h-full w-full bg-black/80 flex items-center justify-center">
                        <Film className="h-5 w-5 text-thunder-accent" />
                      </div>
                    ) : (
                      <img src={getThumbnailUrl(m.url)} alt={`${product.name} - image ${i + 1}`} className="h-full w-full object-cover" loading="lazy" decoding="async" onError={(e) => { const t = e.target as HTMLImageElement; t.src = product.img || ''; }} />
                    )}
                  </button>
                ))}
              </div>
            )}
            {/* Color thumbnails */}
            {product.colors && product.colors.length > 1 && (
              <div className="flex gap-1.5 overflow-x-auto pb-1">
                {product.colors.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => { setSelectedColor(c.id); setIsZoomed(false); }}
                    className={`shrink-0 h-8 w-8 rounded-md overflow-hidden border-2 transition-all ${
                      selectedColor === c.id ? 'border-thunder-accent' : 'border-transparent opacity-60 hover:opacity-100'
                    }`}
                  >
                    <img src={getThumbnailUrl(c.img)} alt={c.name} className="h-full w-full object-cover" loading="lazy" decoding="async" onError={(e) => { const t = e.target as HTMLImageElement; t.src = product.img || ''; }} />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Details */}
          <div className="md:w-1/2 p-4 sm:p-6 flex flex-col gap-3">
            {/* Badge */}
            {product.badge && (
              <Badge variant="outline" className={`w-fit text-xs ${badgeColors[product.badge] || ''}`}>
                {tDb(product, 'badge')}
              </Badge>
            )}

            <h2 className="text-lg sm:text-xl font-bold text-foreground">{tDb(product, 'name')}</h2>

            <div className="flex items-center gap-2 text-xs text-thunder-dimmed">
              <span>{catName}</span>
              <span>•</span>
              <span className={isOutOfStock ? 'text-destructive' : stock <= 3 ? 'text-amber-500' : 'text-thunder-green'}>
                {isOutOfStock
                  ? t('product.outOfStockFull')
                  : stock <= 3
                    ? t('product.stockLeft').replace('{n}', String(stock))
                    : t('product.inStockGeneric')}
              </span>
            </div>

            {/* Price */}
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-thunder-accent">
                {product.price} <span className="text-sm font-normal text-thunder-dimmed">{t('general.tnd')}</span>
              </span>
              {product.originalPrice && product.originalPrice > product.price && (
                <>
                  <span className="text-base text-thunder-dimmed line-through">
                    {product.originalPrice} {t('general.tnd')}
                  </span>
                  <Badge className="bg-red-500/20 text-red-400 border-red-500/30 text-[10px] border" variant="outline">
                    -{Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)}%
                  </Badge>
                </>
              )}
            </div>

            {/* Color selector */}
            {product.colors && product.colors.length > 1 && (
              <div className="space-y-2">
                <span className="text-xs font-medium text-thunder-dimmed">{t('product.color')}</span>
                <div className="flex gap-2">
                  {product.colors.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => { setSelectedColor(c.id); setIsZoomed(false); }}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                        selectedColor === c.id
                          ? 'bg-thunder-accent text-white'
                          : 'bg-card border border-border text-thunder-dimmed hover:border-thunder-accent/40'
                      }`}
                    >
                      {tDb(c, 'name')}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Customization input — shown for custom3d products and products with customizable description */}
            {(product.cat === 'custom3d' || product.desc.toLowerCase().includes('personnali') || product.desc.toLowerCase().includes('sur mesure') || product.desc.toLowerCase().includes('custom') || product.desc.toLowerCase().includes('grav') || tDb(product, 'name').includes('شخص') || product.name.toLowerCase().includes('personnali')) && (
              <div className="space-y-2">
                <Label className="text-xs font-medium text-thunder-dimmed flex items-center gap-1">
                  ✏️ {t('product.customization')}
                </Label>
                <Input
                  placeholder={t('product.customizationPlaceholder')}
                  value={customization}
                  onChange={(e) => setCustomization(e.target.value)}
                  className="h-9 text-sm bg-card border-thunder-accent/20 focus:border-thunder-accent"
                  maxLength={50}
                />
                <p className="text-[10px] text-thunder-dimmed">{t('product.customizationHint')}</p>
              </div>
            )}

            {/* Quantity */}
            <div className="space-y-2">
              <span className="text-xs font-medium text-thunder-dimmed">{t('product.quantity')}</span>
              <div className="flex items-center gap-3">
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1}
                >
                  <Minus className="h-3 w-3" />
                </Button>
                <span className="w-8 text-center font-semibold text-sm">{quantity}</span>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => setQuantity((q) => Math.min(stock, q + 1))}
                  disabled={quantity >= stock}
                >
                  <Plus className="h-3 w-3" />
                </Button>
              </div>
            </div>

            {/* Description */}
            <p className="text-sm text-thunder-dimmed leading-relaxed">{tDb(product, 'desc')}</p>

            {/* Reviews Section — more prominent */}
            <div className="space-y-3 pt-2 border-t border-border">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <MessageCircle className="h-4 w-4 text-thunder-accent" />
                  <span className="text-sm font-semibold text-foreground">{t('product.reviews')}</span>
                  {reviews.length > 0 && (
                    <span className="text-xs text-thunder-dimmed">({reviews.length})</span>
                  )}
                </div>
                <button
                  onClick={() => { loadReviews(); setShowReviewForm(!showReviewForm); }}
                  className="flex items-center gap-1.5 text-xs font-semibold text-thunder-accent hover:underline bg-thunder-accent/10 px-2.5 py-1 rounded-full"
                >
                  <Star className="h-3.5 w-3.5" />
                  {t('product.leaveReview')}
                </button>
              </div>

              {/* Review Form */}
              {showReviewForm && (
                <div className="rounded-lg border border-thunder-accent/30 bg-thunder-accent/5 p-3 space-y-2">
                  <Input
                    placeholder={t('product.yourName')}
                    value={reviewName}
                    onChange={(e) => setReviewName(e.target.value)}
                    className="h-8 text-xs bg-card"
                  />
                  <div className="flex items-center gap-1">
                    <span className="text-xs text-thunder-dimmed mr-1">{t('product.rating')}</span>
                    {[1, 2, 3, 4, 5].map((s) => (
                      <button
                        key={s}
                        onClick={() => setReviewRating(s)}
                        className="focus:outline-none"
                      >
                        <Star
                          className={`h-5 w-5 transition-colors ${s <= reviewRating ? 'text-amber-400 fill-amber-400' : 'text-muted-foreground/30'}`}
                        />
                      </button>
                    ))}
                  </div>
                  <textarea
                    placeholder={t('product.yourComment')}
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    className="w-full h-16 text-xs bg-card border border-input rounded-md px-3 py-2 resize-none focus:outline-none focus:ring-1 focus:ring-thunder-accent"
                    maxLength={500}
                  />
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      className="h-7 text-xs bg-thunder-accent hover:bg-thunder-accent-light text-white gap-1"
                      onClick={handleSubmitReview}
                      disabled={reviewSubmitting}
                    >
                      {reviewSubmitting ? <Loader2 className="h-3 w-3 animate-spin" /> : <Send className="h-3 w-3" />}
                      {t('product.sendReview')}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 text-xs text-thunder-dimmed"
                      onClick={() => setShowReviewForm(false)}
                    >
                      {t('product.cancel')}
                    </Button>
                  </div>
                </div>
              )}

              {/* Reviews List */}
              {reviews.length > 0 && (
                <div className="space-y-2 max-h-40 overflow-y-auto">
                  {reviews.map((r) => (
                    <div key={r.id} className="rounded-md border border-border bg-card/30 p-2.5">
                      <div className="flex items-center justify-between mb-1">
                        <span className="text-xs font-medium text-foreground">{r.name}</span>
                        <div className="flex gap-0.5">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`h-3 w-3 ${s <= r.rating ? 'text-amber-400 fill-amber-400' : 'text-muted-foreground/20'}`}
                            />
                          ))}
                        </div>
                      </div>
                      <p className="text-xs text-thunder-dimmed leading-relaxed">{r.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Email Order Form */}
            {showEmailForm && !emailSent && (
              <div className="rounded-lg border border-thunder-accent/30 bg-thunder-accent/5 p-4 space-y-3">
                <div className="flex items-center gap-2 text-sm font-semibold text-thunder-accent">
                  <Mail className="h-4 w-4" />
                  {t('product.orderByEmail')}
                </div>

                {/* Order summary */}
                <div className="rounded-md bg-card border border-border p-3 text-xs space-y-1">
                  <div className="flex justify-between"><span className="text-thunder-dimmed">{t('product.productLabel')}</span><span className="font-medium">{tDb(product, 'name')}</span></div>
                  <div className="flex justify-between"><span className="text-thunder-dimmed">{t('product.color')}</span><span>{colorName}</span></div>
                  <div className="flex justify-between"><span className="text-thunder-dimmed">{t('product.quantity')}</span><span>{quantity}</span></div>
                  <div className="flex justify-between"><span className="text-thunder-dimmed">{t('product.unitPrice')}</span><span>{product.price} {t('general.tnd')}</span></div>
                  <div className="flex justify-between font-bold text-thunder-accent pt-1 border-t border-border"><span>{t('cart.total')}</span><span>{itemTotal} {t('general.tnd')}</span></div>
                </div>

                {/* Billing details */}
                <div className="space-y-2">
                  <Label className="text-xs font-semibold text-foreground flex items-center gap-1">
                    <User className="h-3 w-3" /> {t('product.billingDetails')}
                  </Label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <Label className="text-xs">{t('cart.firstName')} *</Label>
                      <Input
                        placeholder={t('cart.firstName')}
                        value={billing.firstName}
                        onChange={(e) => updateBilling('firstName', e.target.value)}
                        className="h-9 text-sm bg-card"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs">{t('cart.lastName')} *</Label>
                      <Input
                        placeholder={t('cart.lastName')}
                        value={billing.lastName}
                        onChange={(e) => updateBilling('lastName', e.target.value)}
                        className="h-9 text-sm bg-card"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <Label className="text-xs flex items-center gap-1"><Building className="h-3 w-3" /> {t('cart.city')} *</Label>
                      <select
                        value={billing.city}
                        onChange={(e) => updateBilling('city', e.target.value)}
                        className="w-full h-9 text-sm bg-card border border-input rounded-md px-2"
                      >
                        <option value="">{t('cart.selectCity')}</option>
                        {deliveryZones.map((z) => (
                          <option key={z.name} value={z.name}>{z.name}</option>
                        ))}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs flex items-center gap-1"><MapPin className="h-3 w-3" /> {t('cart.region')} *</Label>
                      <Input
                        placeholder={t('cart.region')}
                        value={billing.region}
                        onChange={(e) => updateBilling('region', e.target.value)}
                        className="h-9 text-sm bg-card"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <div className="space-y-1">
                      <Label className="text-xs flex items-center gap-1"><Hash className="h-3 w-3" /> {t('cart.postalCode')} *</Label>
                      <Input
                        placeholder={t('cart.postalCode')}
                        value={billing.postalCode}
                        onChange={(e) => updateBilling('postalCode', e.target.value)}
                        className="h-9 text-sm bg-card"
                      />
                    </div>
                    <div className="space-y-1">
                      <Label className="text-xs flex items-center gap-1"><Phone className="h-3 w-3" /> {t('cart.phone')} *</Label>
                      <Input
                        placeholder={t('cart.phone')}
                        type="tel"
                        value={billing.phone}
                        onChange={(e) => updateBilling('phone', e.target.value)}
                        className="h-9 text-sm bg-card"
                      />
                    </div>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs flex items-center gap-1"><MapPin className="h-3 w-3" /> {t('cart.street')} *</Label>
                    <Input
                      placeholder={t('cart.street')}
                      value={billing.street}
                      onChange={(e) => updateBilling('street', e.target.value)}
                      className="h-9 text-sm bg-card"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs flex items-center gap-1"><MailOpen className="h-3 w-3" /> {t('cart.email')} *</Label>
                    <Input
                      placeholder={t('cart.email')}
                      type="email"
                      value={billing.email}
                      onChange={(e) => updateBilling('email', e.target.value)}
                      className="h-9 text-sm bg-card"
                    />
                  </div>

                  {billing.city && (
                    <div className={`text-xs rounded-md px-3 py-1.5 ${
                      deliveryZones.find(z => z.name === billing.city)?.type === 'free'
                        ? 'bg-green-500/10 text-green-500' : 'bg-amber-500/10 text-amber-500'
                    }`}>
                      {deliveryZones.find(z => z.name === billing.city)?.type === 'free'
                        ? t('cart.freeDeliveryZone') : `${t('cart.deliveryFee')}: ${settings?.deliveryFee ?? 8} ${t('general.tnd')}`}
                    </div>
                  )}
                </div>

                <div className="flex gap-2">
                  <Button
                    className="flex-1 bg-thunder-accent hover:bg-thunder-accent-light text-white gap-2"
                    onClick={handleSendEmailOrder}
                    disabled={sendingEmail || !isBillingValid}
                  >
                    {sendingEmail ? <Loader2 className="h-4 w-4 animate-spin" /> : <Mail className="h-4 w-4" />}
                    {sendingEmail ? t('product.sending') : t('product.sendOrder')}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setShowEmailForm(false)}
                    className="text-thunder-dimmed"
                  >
                    {t('product.cancel')}
                  </Button>
                </div>
              </div>
            )}

            {/* Email sent confirmation */}
            {emailSent && (
              <div className="rounded-lg border border-green-500/30 bg-green-500/5 p-4 text-center space-y-2">
                <div className="h-12 w-12 rounded-full bg-green-500/15 flex items-center justify-center mx-auto">
                  <CheckCircle className="h-6 w-6 text-green-500" />
                </div>
                <p className="text-sm font-semibold text-green-600">{t('product.orderSent')}</p>
                <p className="text-xs text-thunder-dimmed">{t('product.orderSentDesc')}</p>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => { setEmailSent(false); setShowEmailForm(false); }}
                  className="mt-1"
                >
                  {t('cart.close')}
                </Button>
              </div>
            )}

            {/* Actions */}
            {!showEmailForm && (
              <div className="flex flex-col gap-2 mt-2">
                <Button
                  className="w-full bg-thunder-accent hover:bg-thunder-accent-light text-white gap-2"
                  onClick={handleAddToCart}
                  disabled={isOutOfStock}
                >
                  <ShoppingCart className="h-4 w-4" />
                  {isOutOfStock ? t('product.outOfStock') : t('product.addToCart')}
                </Button>
                <Button
                  variant="outline"
                  className="w-full border-green-600/30 text-green-600 hover:bg-green-600/10 gap-2"
                  onClick={handleWhatsAppOrder}
                >
                  <MessageCircle className="h-4 w-4" />
                  {t('product.orderWhatsApp')}
                </Button>
                <Button
                  variant="outline"
                  className="w-full border-thunder-accent/30 text-thunder-accent hover:bg-thunder-accent/10 gap-2"
                  onClick={handleEmailOrderClick}
                  disabled={isOutOfStock}
                >
                  <Mail className="h-4 w-4" />
                  {t('product.orderEmail')}
                </Button>
              </div>
            )}

            {/* Footer features */}
            <div className="grid grid-cols-3 gap-2 mt-2 pt-3 border-t border-border">
              <div className="flex flex-col items-center gap-1 text-center">
                <Truck className="h-4 w-4 text-thunder-accent" />
                <span className="text-[10px] text-thunder-dimmed">{t('product.delivery')}</span>
              </div>
              <div className="flex flex-col items-center gap-1 text-center">
                <Shield className="h-4 w-4 text-thunder-accent" />
                <span className="text-[10px] text-thunder-dimmed">{t('product.quality')}</span>
              </div>
              <div className="flex flex-col items-center gap-1 text-center">
                <CreditCard className="h-4 w-4 text-thunder-accent" />
                <span className="text-[10px] text-thunder-dimmed">{t('product.payment')}</span>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
