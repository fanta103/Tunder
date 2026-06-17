'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, ShoppingCart, Minus, Plus, Check, Star, Truck, Shield, RotateCcw, Share2, Film, MessageCircle, Send, Loader2, PenLine, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useStore } from '@/lib/store';
import { trackViewContent } from '@/lib/tracking';
import { toast } from 'sonner';
import { useI18n, useTDb } from '@/lib/i18n';
import { getProductModalUrl, getThumbnailUrl, isCloudinaryUrl } from '@/lib/cloudinary';
import { getCategorySEOById } from '@/lib/category-seo';
import { useChatStore } from '@/lib/chat-store';

interface ProductColorDB {
  id: number;
  colorId: string;
  name: string;
  img: string;
}

interface ProductMediaDB {
  id: number;
  type: string;
  url: string;
  order: number;
}

interface ProductReviewDB {
  id: number;
  productId: number;
  name: string;
  rating: number;
  comment: string;
  createdAt: string;
}

interface ProductDB {
  id: number;
  name: string;
  nameAr?: string;
  slug: string;
  cat: string;
  price: number;
  originalPrice: number | null;
  img: string;
  badge: string | null;
  desc: string;
  stock: number;
  colors: ProductColorDB[];
  media: ProductMediaDB[];
  reviews?: ProductReviewDB[];
  _count?: { reviews?: number };
}

interface ProductDetailClientProps {
  product: ProductDB;
}

const badgeColors: Record<string, string> = {
  'Populaire': 'bg-thunder-accent/20 text-thunder-accent-light border-thunder-accent/30',
  'Nouveau': 'bg-green-500/20 text-green-400 border-green-500/30',
  'Best-seller': 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  'Édition limitée': 'bg-rose-500/20 text-rose-400 border-rose-500/30',
  'Promo': 'bg-red-500/20 text-red-400 border-red-500/30',
  'Flash': 'bg-orange-500/20 text-orange-400 border-orange-500/30',
};

export function ProductDetailClient({ product }: ProductDetailClientProps) {
  const { addToCart } = useStore();
  const { t } = useI18n();
  const tDb = useTDb();
  const openWithSimilar = useChatStore((s) => s.openWithSimilar);
  const [selectedColor, setSelectedColor] = useState<ProductColorDB | null>(
    product.colors?.[0] || null
  );
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState(0);
  const [customization, setCustomization] = useState('');

  // Check if product is personalizable
  const isPersonalizable = product.cat === 'custom3d'
    || product.name.toLowerCase().includes('personnali')
    || (product as any).personalizable === true
    || product.desc?.toLowerCase().includes('personnali')
    || product.desc?.toLowerCase().includes('sur mesure')
    || product.desc?.toLowerCase().includes('custom')
    || product.desc?.toLowerCase().includes('grav');

  // Fire ViewContent analytics event on mount
  useEffect(() => {
    if (product?.id) {
      trackViewContent({
        id: product.id,
        name: product.name,
        price: product.price,
        category: product.cat,
      });
    }
  }, [product?.id]);

  // Reviews state
  const [reviews, setReviews] = useState<ProductReviewDB[]>(product.reviews ?? []);
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [reviewName, setReviewName] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);

  const isOutOfStock = product.stock <= 0;
  const hasPromo = product.originalPrice && product.originalPrice > product.price;
  const discount = hasPromo
    ? Math.round(((product.originalPrice! - product.price) / product.originalPrice!) * 100)
    : 0;

  // Build media gallery (images + videos)
  const mediaItems: { url: string; type: string }[] = [];
  if (selectedColor?.img) {
    mediaItems.push({ url: selectedColor.img, type: 'image' });
  } else if (product.img) {
    mediaItems.push({ url: product.img, type: 'image' });
  }
  if (product.media) {
    for (const m of product.media) {
      if (!mediaItems.find(i => i.url === m.url)) {
        mediaItems.push({ url: m.url, type: m.type });
      }
    }
  }

  // Review stats
  const reviewCount = reviews.length;
  const avgRating = reviewCount > 0
    ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviewCount
    : 0;
  const displayRating = Math.round(avgRating * 10) / 10;

  const handleAddToCart = () => {
    if (isOutOfStock) return;
    const colorName = selectedColor?.name || 'Standard';
    const colorImg = selectedColor?.img || product.img;
    
    addToCart({
      id: product.id,
      name: product.name,
      nameAr: product.nameAr,
      color: colorName,
      price: product.price,
      img: colorImg,
      customization: customization || undefined,
    }, quantity);
    toast.success(`"${tDb(product, 'name')}" (x${quantity})${customization ? ` — "${customization}"` : ''} ${t('productCard.added')}`);
  };

  const handleShare = async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: product.name,
          text: `Découvre ${product.name} sur Thunder 3D !`,
          url,
        });
      } catch {}
    } else {
      await navigator.clipboard.writeText(url);
      toast.success('Lien copié !');
    }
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

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-7xl px-3 sm:px-4 pt-20 pb-12">
        {/* Breadcrumb */}
        <nav aria-label="Breadcrumb">
          <ol className="flex items-center gap-2 text-sm text-muted-foreground">
            <li><Link href="/" className="hover:text-thunder-accent transition-colors">{t('nav.home')}</Link></li>
            <li>/</li>
            <li><Link href={`/categories/${getCategorySEOById(product.cat)?.slug || product.cat}`} className="hover:text-thunder-accent transition-colors">{product.cat}</Link></li>
            <li>/</li>
            <li aria-current="page" className="text-foreground font-medium truncate">{product.name}</li>
          </ol>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-10">
          {/* Image Gallery */}
          <div className="space-y-3">
            {/* Main Image / Video */}
            <div className="relative aspect-square rounded-xl overflow-hidden bg-thunder-surface border border-border">
              {mediaItems[activeImage]?.type === 'video' ? (
                <video
                  src={mediaItems[activeImage].url}
                  controls
                  className="h-full w-full object-contain bg-black"
                  autoPlay={false}
                />
              ) : mediaItems[activeImage]?.url ? (
                <Image
                  src={getProductModalUrl(mediaItems[activeImage].url)}
                  alt={product.name}
                  fill
                  className="object-cover"
                  priority
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  unoptimized={isCloudinaryUrl(mediaItems[activeImage].url)}
                />
              ) : (
                <div className="flex items-center justify-center h-full text-5xl">🖨️</div>
              )}
              
              {/* Badges */}
              {hasPromo && (
                <Badge className="absolute top-3 right-3 text-sm font-bold bg-red-500/90 text-white border-0 px-3">
                  -{discount}%
                </Badge>
              )}
              {product.badge && (
                <Badge variant="outline" className={`absolute top-3 left-3 text-xs font-semibold ${badgeColors[product.badge] || 'bg-thunder-accent/20 text-thunder-accent-light'}`}>
                  {product.badge}
                </Badge>
              )}
              {isOutOfStock && (
                <div className="absolute inset-0 bg-background/70 flex items-center justify-center">
                  <span className="text-sm font-bold text-destructive bg-destructive/20 px-4 py-2 rounded-full">
                    {t('product.outOfStock')}
                  </span>
                </div>
              )}
            </div>

            {/* Thumbnail Gallery */}
            {mediaItems.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {mediaItems.map((item, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveImage(idx)}
                    className={`relative w-16 h-16 sm:w-20 sm:h-20 rounded-lg overflow-hidden border-2 flex-shrink-0 transition-colors ${
                      activeImage === idx ? 'border-thunder-accent' : 'border-border hover:border-thunder-accent/40'
                    }`}
                  >
                    {item.type === 'video' ? (
                      <div className="h-full w-full bg-black/80 flex items-center justify-center">
                        <Film className="h-5 w-5 text-white/70" />
                      </div>
                    ) : (
                      <Image src={getThumbnailUrl(item.url)} alt="" fill className="object-cover" sizes="80px" unoptimized={isCloudinaryUrl(item.url)} />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Info */}
          <div className="flex flex-col gap-4 sm:gap-5">
            {/* Category */}
            <Link href={`/categories/${getCategorySEOById(product.cat)?.slug || product.cat}`} className="text-sm text-thunder-accent hover:underline w-fit">
              {product.cat}
            </Link>

            {/* Name */}
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-foreground leading-tight">
              {product.name}
            </h1>

            {/* Rating */}
            {reviewCount > 0 && (
              <div className="flex items-center gap-2">
                <div className="flex gap-0.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star key={star} className={`h-4 w-4 ${star <= Math.round(avgRating) ? 'text-amber-400 fill-amber-400' : 'text-amber-400/30'}`} />
                  ))}
                </div>
                <span className="text-sm text-thunder-dimmed">
                  {displayRating}/5 ({reviewCount} {reviewCount > 1 ? 'avis' : 'avis'})
                </span>
              </div>
            )}

            {/* Price */}
            <div className="flex items-baseline gap-3">
              <span className="text-3xl sm:text-4xl font-bold text-thunder-accent">
                {product.price} TND
              </span>
              {hasPromo && (
                <>
                  <span className="text-lg text-thunder-dimmed line-through">
                    {product.originalPrice} TND
                  </span>
                  <Badge className="bg-red-500/20 text-red-400 border-red-500/30 text-xs">
                    Économisez {product.originalPrice! - product.price} TND
                  </Badge>
                </>
              )}
            </div>

            {/* Description */}
            {product.desc && (
              <div className="text-sm sm:text-base text-thunder-dimmed leading-relaxed whitespace-pre-line">
                {product.desc}
              </div>
            )}

            {/* Color Selection */}
            {product.colors && product.colors.length > 1 && (
              <div className="space-y-2">
                <h3 className="text-sm font-semibold">{t('product.color')} : <span className="text-thunder-accent">{selectedColor?.name || t('product.chooseColor')}</span></h3>
                <div className="flex gap-2 flex-wrap">
                  {product.colors.map((color) => (
                    <button
                      key={color.id}
                      onClick={() => {
                        setSelectedColor(color);
                        setActiveImage(0);
                      }}
                      className={`relative w-14 h-14 sm:w-16 sm:h-16 rounded-lg overflow-hidden border-2 transition-all ${
                        selectedColor?.id === color.id
                          ? 'border-thunder-accent ring-2 ring-thunder-accent/30'
                          : 'border-border hover:border-thunder-accent/40'
                      }`}
                    >
                      <Image src={getThumbnailUrl(color.img)} alt={color.name} fill className="object-cover" sizes="64px" unoptimized={isCloudinaryUrl(color.img)} />
                      {selectedColor?.id === color.id && (
                        <div className="absolute inset-0 bg-thunder-accent/20 flex items-center justify-center">
                          <Check className="h-4 w-4 text-white" />
                        </div>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Customization / Personalization */}
            {isPersonalizable && (
              <div className="space-y-2 rounded-xl border border-thunder-accent/30 bg-thunder-accent/5 p-3 sm:p-4">
                <Label className="text-sm font-semibold text-foreground flex items-center gap-1.5">
                  <PenLine className="h-4 w-4 text-thunder-accent" />
                  {t('product.customization') || 'Personnalisation'}
                </Label>
                <Input
                  placeholder={t('product.customizationPlaceholder') || 'Ex: Nom, entreprise, texte à graver...'}
                  value={customization}
                  onChange={(e) => setCustomization(e.target.value)}
                  className="h-11 text-sm sm:text-base bg-card border-thunder-accent/20 focus:border-thunder-accent"
                  maxLength={50}
                />
                <p className="text-[11px] text-thunder-dimmed">{t('product.customizationHint') || 'Entrez le texte à personnaliser (nom, entreprise, etc.)'}</p>
              </div>
            )}

            {/* Quantity */}
            <div className="flex items-center gap-3">
              <span className="text-sm font-semibold">{t('product.quantity')} :</span>
              <div className="flex items-center border border-border rounded-lg">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="px-3 py-2 hover:bg-thunder-surface transition-colors rounded-l-lg"
                  aria-label="Diminuer quantité"
                >
                  <Minus className="h-4 w-4" />
                </button>
                <span className="px-4 py-2 font-semibold text-center min-w-[3rem]">{quantity}</span>
                <button
                  onClick={() => setQuantity(Math.min(product.stock, quantity + 1))}
                  className="px-3 py-2 hover:bg-thunder-surface transition-colors rounded-r-lg"
                  aria-label="Augmenter quantité"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </div>
              {product.stock > 0 && product.stock <= 5 && (
                <span className="text-xs text-amber-500 font-medium">{t('product.stockLeft').replace('{n}', String(product.stock))}</span>
              )}
            </div>

            {/* Add to Cart + Share */}
            <div className="flex gap-3 pt-2">
              <Button
                onClick={handleAddToCart}
                disabled={isOutOfStock}
                className="flex-1 h-12 sm:h-14 text-base font-bold bg-thunder-accent hover:bg-thunder-accent-light text-white rounded-xl transition-all"
                size="lg"
              >
                <ShoppingCart className="h-5 w-5 mr-2" />
                {isOutOfStock ? t('product.outOfStock') : t('product.addToCart')}
              </Button>
              <Button
                variant="outline"
                onClick={handleShare}
                className="h-12 sm:h-14 w-12 sm:w-14 rounded-xl border-border"
                size="icon"
                aria-label="Partager"
              >
                <Share2 className="h-5 w-5" />
              </Button>
            </div>

            <Button
              variant="outline"
              onClick={() =>
                openWithSimilar({
                  slug: product.slug,
                  name: product.name,
                  nameAr: product.nameAr,
                })
              }
              className="w-full h-11 gap-2 rounded-xl border-thunder-accent/30 text-thunder-accent hover:bg-thunder-accent/10 hover:text-thunder-accent"
            >
              <Sparkles className="h-4 w-4" />
              {t('chat.askSimilar')}
            </Button>

            {/* Trust badges */}
            <div className="grid grid-cols-3 gap-3 pt-2">
              <div className="flex flex-col items-center gap-1 text-center p-3 rounded-lg bg-thunder-surface border border-border">
                <Truck className="h-5 w-5 text-thunder-accent" />
                <span className="text-[10px] sm:text-xs text-thunder-dimmed">{t('product.delivery')}</span>
              </div>
              <div className="flex flex-col items-center gap-1 text-center p-3 rounded-lg bg-thunder-surface border border-border">
                <Shield className="h-5 w-5 text-thunder-accent" />
                <span className="text-[10px] sm:text-xs text-thunder-dimmed">{t('product.quality')}</span>
              </div>
              <div className="flex flex-col items-center gap-1 text-center p-3 rounded-lg bg-thunder-surface border border-border">
                <RotateCcw className="h-5 w-5 text-thunder-accent" />
                <span className="text-[10px] sm:text-xs text-thunder-dimmed">{t('product.return7Days')}</span>
              </div>
            </div>
          </div>
        </div>

        {/* ========== REVIEWS SECTION ========== */}
        <div className="mt-10 sm:mt-14 border-t border-border pt-8">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <MessageCircle className="h-6 w-6 text-thunder-accent" />
              <h2 className="text-xl sm:text-2xl font-bold text-foreground">
                Avis clients
              </h2>
              {reviewCount > 0 && (
                <span className="text-xs text-thunder-accent bg-thunder-accent/10 px-2 py-0.5 rounded-full">
                  {reviewCount}
                </span>
              )}
            </div>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowReviewForm(!showReviewForm)}
              className="gap-1.5 border-thunder-accent/30 text-thunder-accent hover:bg-thunder-accent/10"
            >
              <Star className="h-3.5 w-3.5" />
              {t('product.leaveReview')}
            </Button>
          </div>

          {/* Review summary */}
          {reviewCount > 0 && (
            <div className="flex items-center gap-4 mb-6 p-4 rounded-xl bg-thunder-surface/50 border border-border">
              <div className="text-center">
                <div className="text-3xl font-bold text-thunder-accent">{displayRating}</div>
                <div className="flex gap-0.5 mt-1 justify-center">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star key={star} className={`h-3.5 w-3.5 ${star <= Math.round(avgRating) ? 'text-amber-400 fill-amber-400' : 'text-amber-400/30'}`} />
                  ))}
                </div>
                <div className="text-xs text-thunder-dimmed mt-1">{reviewCount} avis</div>
              </div>
              {/* Rating distribution */}
              <div className="flex-1 space-y-1">
                {[5, 4, 3, 2, 1].map((stars) => {
                  const count = reviews.filter(r => r.rating === stars).length;
                  const pct = reviewCount > 0 ? (count / reviewCount) * 100 : 0;
                  return (
                    <div key={stars} className="flex items-center gap-2 text-xs">
                      <span className="w-3 text-thunder-dimmed">{stars}</span>
                      <Star className="h-3 w-3 text-amber-400 fill-amber-400" />
                      <div className="flex-1 h-2 rounded-full bg-thunder-surface overflow-hidden">
                        <div className="h-full rounded-full bg-amber-400 transition-all" style={{ width: `${pct}%` }} />
                      </div>
                      <span className="w-6 text-right text-thunder-dimmed">{count}</span>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {/* Review form */}
          {showReviewForm && (
            <div className="rounded-xl border border-thunder-accent/30 bg-thunder-accent/5 p-4 sm:p-5 space-y-3 mb-6">
              <h3 className="text-sm font-semibold text-thunder-accent flex items-center gap-1.5">
                <Star className="h-4 w-4" />
                Laisser votre avis
              </h3>
              <Input
                placeholder={t('product.yourName')}
                value={reviewName}
                onChange={(e) => setReviewName(e.target.value)}
                className="h-9 text-sm bg-card border-thunder-accent/20 focus:border-thunder-accent"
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
              <Input
                placeholder={t('product.yourComment')}
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
                className="h-9 text-sm bg-card border-thunder-accent/20 focus:border-thunder-accent"
              />
              <div className="flex gap-2">
                <Button
                  size="sm"
                  className="h-8 text-xs bg-thunder-accent hover:bg-thunder-accent-light text-white gap-1"
                  onClick={handleSubmitReview}
                  disabled={reviewSubmitting}
                >
                  {reviewSubmitting ? <Loader2 className="h-3 w-3 animate-spin" /> : <Send className="h-3 w-3" />}
                  {t('product.sendReview')}
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-8 text-xs text-thunder-dimmed"
                  onClick={() => setShowReviewForm(false)}
                >
                  {t('product.cancel')}
                </Button>
              </div>
            </div>
          )}

          {/* Reviews list */}
          {reviewCount > 0 ? (
            <div className="space-y-3">
              {reviews.map((r) => (
                <div key={r.id} className="rounded-xl border border-border bg-card/50 p-4">
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <div className="h-8 w-8 rounded-full bg-thunder-accent/20 flex items-center justify-center text-xs font-bold text-thunder-accent">
                        {r.name.charAt(0).toUpperCase()}
                      </div>
                      <span className="text-sm font-medium text-foreground">{r.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="flex gap-0.5">
                        {[1, 2, 3, 4, 5].map((s) => (
                          <Star
                            key={s}
                            className={`h-3 w-3 ${s <= r.rating ? 'text-amber-400 fill-amber-400' : 'text-muted-foreground/20'}`}
                          />
                        ))}
                      </div>
                      <span className="text-[10px] text-thunder-dimmed">
                        {new Date(r.createdAt).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}
                      </span>
                    </div>
                  </div>
                  <p className="text-sm text-thunder-dimmed leading-relaxed">{r.comment}</p>
                </div>
              ))}
            </div>
          ) : (
            <div className="text-center py-10 rounded-xl border border-dashed border-border bg-thunder-surface/30">
              <MessageCircle className="h-10 w-10 text-thunder-dimmed/30 mx-auto mb-3" />
              <p className="text-sm text-thunder-dimmed mb-2">Aucun avis pour le moment</p>
              <p className="text-xs text-thunder-dimmed/70">Soyez le premier à donner votre avis sur ce produit !</p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowReviewForm(true)}
                className="mt-3 gap-1.5 border-thunder-accent/30 text-thunder-accent hover:bg-thunder-accent/10"
              >
                <Star className="h-3.5 w-3.5" />
                Laisser un avis
              </Button>
            </div>
          )}
        </div>

        {/* Back to shop */}
        <div className="mt-8 sm:mt-12">
          <Link href="/#explorer">
            <Button variant="outline" className="rounded-xl border-border">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Retour à la boutique
            </Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
