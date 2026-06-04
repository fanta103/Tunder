'use client';

import { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { ArrowLeft, ShoppingCart, Minus, Plus, Check, Star, Truck, Shield, RotateCcw, Share2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { useStore } from '@/lib/store';
import { toast } from 'sonner';
import { motion } from 'framer-motion';
import { useI18n, useTDb } from '@/lib/i18n';
import { getProductModalUrl, getThumbnailUrl, isCloudinaryUrl } from '@/lib/cloudinary';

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
  const [selectedColor, setSelectedColor] = useState<ProductColorDB | null>(
    product.colors?.[0] || null
  );
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState(0);

  const isOutOfStock = product.stock <= 0;
  const hasPromo = product.originalPrice && product.originalPrice > product.price;
  const discount = hasPromo
    ? Math.round(((product.originalPrice! - product.price) / product.originalPrice!) * 100)
    : 0;

  // Build image gallery
  const images: { url: string; type: string }[] = [];
  if (selectedColor?.img) {
    images.push({ url: selectedColor.img, type: 'image' });
  } else if (product.img) {
    images.push({ url: product.img, type: 'image' });
  }
  if (product.media) {
    for (const m of product.media) {
      if (m.type === 'image' && !images.find(i => i.url === m.url)) {
        images.push({ url: m.url, type: m.type });
      }
    }
  }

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
    }, quantity);
    toast.success(`"${tDb(product, 'name')}" (x${quantity}) ${t('productCard.added')}`);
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

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-7xl px-3 sm:px-4 pt-20 pb-12">
        {/* Breadcrumb */}
        <nav className="flex items-center gap-2 text-sm text-thunder-dimmed mb-4 sm:mb-6" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-thunder-accent transition-colors">{t('nav.home')}</Link>
          <span>/</span>
          <Link href={`/?cat=${product.cat}`} className="hover:text-thunder-accent transition-colors">{product.cat}</Link>
          <span>/</span>
          <span className="text-foreground font-medium truncate">{product.name}</span>
        </nav>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 sm:gap-10">
          {/* Image Gallery */}
          <div className="space-y-3">
            {/* Main Image */}
            <div className="relative aspect-square rounded-xl overflow-hidden bg-thunder-surface border border-border">
              {images[activeImage]?.url ? (
                <Image
                  src={getProductModalUrl(images[activeImage].url)}
                  alt={product.name}
                  fill
                  className="object-cover"
                  priority
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  unoptimized={isCloudinaryUrl(images[activeImage].url)}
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
            {images.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {images.map((img, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveImage(idx)}
                    className={`relative w-16 h-16 sm:w-20 sm:h-20 rounded-lg overflow-hidden border-2 flex-shrink-0 transition-colors ${
                      activeImage === idx ? 'border-thunder-accent' : 'border-border hover:border-thunder-accent/40'
                    }`}
                  >
                    <Image src={getThumbnailUrl(img.url)} alt="" fill className="object-cover" sizes="80px" unoptimized={isCloudinaryUrl(img.url)} />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product Info */}
          <div className="flex flex-col gap-4 sm:gap-5">
            {/* Category */}
            <Link href={`/?cat=${product.cat}`} className="text-sm text-thunder-accent hover:underline w-fit">
              {product.cat}
            </Link>

            {/* Name */}
            <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-foreground leading-tight">
              {product.name}
            </h1>

            {/* Rating */}
            {(() => {
              const reviewCount = product._count?.reviews ?? product.reviews?.length ?? 0;
              if (reviewCount === 0) return null;
              const reviews = product.reviews ?? [];
              const avgRating = reviews.length > 0
                ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
                : 0;
              const displayRating = Math.round(avgRating * 10) / 10;
              return (
                <div className="flex items-center gap-2">
                  <div className="flex gap-0.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star key={star} className={`h-4 w-4 ${star <= Math.round(avgRating) ? 'text-amber-400 fill-amber-400' : 'text-amber-400/30'}`} />
                    ))}
                  </div>
                  <span className="text-sm text-thunder-dimmed">
                    {t('product.reviewCount').replace('{rating}', String(displayRating)).replace('{count}', String(reviewCount))}
                  </span>
                </div>
              );
            })()}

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
