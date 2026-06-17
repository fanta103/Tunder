'use client';

import { useState, useRef, useCallback, useEffect, useMemo } from 'react';
import { Plus, Tag } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Product } from '@/lib/data';
import { useStore } from '@/lib/store';
import { useI18n, useTDb } from '@/lib/i18n';
import { getProductCardUrl, isCloudinaryUrl } from '@/lib/cloudinary';
import { toast } from 'sonner';

interface ProductCardProps {
  product: Product;
  /** If true, this card's image is an LCP candidate — use fetchPriority=high instead of loading=lazy */
  priority?: boolean;
  /** Optional search query — when provided, matching keywords in the product name are highlighted */
  searchQuery?: string;
}

const badgeColors: Record<string, string> = {
  // French badges
  'Populaire': 'bg-thunder-accent/20 text-thunder-accent-light border-thunder-accent/30',
  'Nouveau': 'bg-green-500/20 text-green-400 border-green-500/30',
  'Best-seller': 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  'Édition limitée': 'bg-rose-500/20 text-rose-400 border-rose-500/30',
  'Promo': 'bg-red-500/20 text-red-400 border-red-500/30',
  'Flash': 'bg-orange-500/20 text-orange-400 border-orange-500/30',
  // Arabic badges — same styling with Arabic text
  'شائع': 'bg-thunder-accent/20 text-thunder-accent-light border-thunder-accent/30',
  'جديد': 'bg-green-500/20 text-green-400 border-green-500/30',
  'الأكثر مبيعاً': 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  'إصدار محدود': 'bg-rose-500/20 text-rose-400 border-rose-500/30',
  'تخفيض': 'bg-red-500/20 text-red-400 border-red-500/30',
  'فلاش': 'bg-orange-500/20 text-orange-400 border-orange-500/30',
};

export function ProductCard({ product, priority = false, searchQuery }: ProductCardProps) {
  const { setSelectedProductId, addToCart, getStock } = useStore();
  const { t } = useI18n();
  const tDb = useTDb();
  // Use product.stock as initial value to avoid hydration mismatch, then sync with store
  const [stock, setStock] = useState(product.stock ?? 0);
  useEffect(() => {
    setStock(getStock(product.id));
  }, [product.id, getStock]);
  const isOutOfStock = stock <= 0;
  const hasPromo = product.originalPrice && product.originalPrice > product.price;
  const discount = hasPromo ? Math.round(((product.originalPrice! - product.price) / product.originalPrice!) * 100) : 0;

  // Highlight matching keywords in the product name when a search query is provided.
  // Renders the name as React nodes with <mark> tags around matches.
  const displayName = tDb(product, 'name');
  const highlightedName = useMemo(() => {
    if (!searchQuery || !searchQuery.trim()) return displayName;
    const q = searchQuery.trim();
    // Escape regex special characters in the query
    const escaped = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const regex = new RegExp(`(${escaped})`, 'gi');
    const parts = displayName.split(regex);
    return parts.map((part, i) =>
      regex.test(part) ? (
        <mark key={i} className="bg-thunder-accent/30 text-foreground rounded px-0.5">
          {part}
        </mark>
      ) : (
        part
      )
    );
  }, [displayName, searchQuery]);

  // Collect ALL images: main image + color images + media images for rotation on hover
  const allImages = (() => {
    const imgs: string[] = [];
    if (product.img) imgs.push(product.img);
    if (product.colors && product.colors.length > 0) {
      product.colors.forEach((c) => {
        if (c.img && c.img !== product.img && !imgs.includes(c.img)) {
          imgs.push(c.img);
        }
      });
    }
    // Also include media images (ProductMedia)
    if (product.media && product.media.length > 0) {
      product.media.forEach((m) => {
        if (m.type === 'image' && m.url && !imgs.includes(m.url)) {
          imgs.push(m.url);
        }
      });
    }
    return imgs;
  })();

  const [currentImgIndex, setCurrentImgIndex] = useState(0);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  const startRotation = useCallback(() => {
    if (allImages.length <= 1) return;
    // Clear any existing interval
    if (intervalRef.current) clearInterval(intervalRef.current);
    intervalRef.current = setInterval(() => {
      setCurrentImgIndex((prev) => (prev + 1) % allImages.length);
    }, 1000); // Rotate every 1000ms
  }, [allImages.length]);

  const stopRotation = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setCurrentImgIndex(0); // Reset to main image
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    e.preventDefault();
    if (isOutOfStock) return;
    // If product has colors, open modal for color selection
    if (product.colors && product.colors.length > 1) {
      setSelectedProductId(product.id);
      toast.info(t('productCard.chooseColor'));
      return;
    }
    const defaultColor = product.colors?.[0] ?? { id: 'default', name: 'Standard', img: product.img };
    addToCart({
      id: product.id,
      name: product.name,
      nameAr: (product as any).nameAr,
      color: defaultColor.name,
      price: product.price,
      img: defaultColor.img,
    });
    toast.success(`"${tDb(product, 'name')}" ${t('productCard.added')}`);
  };

  // Current image URL
  const currentImg = allImages[currentImgIndex] || product.img;
  const optimizedImgUrl = currentImg ? getProductCardUrl(currentImg) : '';
  const shouldUnoptimize = isCloudinaryUrl(optimizedImgUrl);

  return (
    <div
      ref={cardRef}
      className="group relative flex flex-col rounded-xl border border-border bg-card overflow-hidden hover:border-thunder-accent/40 hover:shadow-lg hover:shadow-thunder-accent/5 transition-all animate-fadeIn"
      onMouseEnter={startRotation}
      onMouseLeave={stopRotation}
    >
      {/* Link to product page for SEO and navigation */}
      <Link href={`/products/${product.slug}`} className="flex flex-col flex-1" aria-label={`Voir ${tDb(product, 'name')}`}>
        {/* Image — larger aspect ratio for more visual impact */}
        <div className="relative aspect-[4/5] overflow-hidden bg-thunder-surface">
          {optimizedImgUrl && (optimizedImgUrl.startsWith('http') || optimizedImgUrl.startsWith('/')) ? (
            <Image
              src={optimizedImgUrl}
              alt={`${tDb(product, 'name')} — Impression 3D Tunisie`}
              fill
              className="object-cover product-img-zoom transition-opacity duration-300"
              sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
              loading={priority ? 'eager' : 'lazy'}
              fetchPriority={priority ? 'high' : undefined}
              unoptimized={shouldUnoptimize}
            />
          ) : null}
          <div
            className={`h-full w-full items-center justify-center text-3xl sm:text-4xl ${optimizedImgUrl && (optimizedImgUrl.startsWith('http') || optimizedImgUrl.startsWith('/')) ? 'hidden' : 'flex'}`}
          >
            🖨️
          </div>

          {/* Image rotation dots indicator — only show when hovering and multiple images */}
          {allImages.length > 1 && (
            <div className="absolute bottom-8 left-0 right-0 flex justify-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity duration-300">
              {allImages.map((_, idx) => (
                <div
                  key={idx}
                  className={`h-1.5 rounded-full transition-all duration-300 ${
                    idx === currentImgIndex
                      ? 'w-4 bg-white'
                      : 'w-1.5 bg-white/50'
                  }`}
                />
              ))}
            </div>
          )}

          {/* Promo discount badge */}
          {hasPromo && (
            <Badge
              variant="outline"
              className="absolute top-1.5 right-1.5 sm:top-2 sm:right-2 text-[9px] sm:text-[10px] font-bold bg-red-500/90 text-white border-0 px-1.5 sm:px-2"
            >
              -{discount}%
            </Badge>
          )}

          {/* Badge */}
          {product.badge && (
            <Badge
              variant="outline"
              className={`absolute top-1.5 left-1.5 sm:top-2 sm:left-2 text-[9px] sm:text-[10px] font-semibold ${badgeColors[product.badge] || 'bg-thunder-accent/20 text-thunder-accent-light'}`}
            >
              {tDb(product, 'badge')}
            </Badge>
          )}

          {/* Color indicator */}
          {product.colors && product.colors.length > 1 && (
            <div className="absolute bottom-1.5 left-1.5 sm:bottom-2 sm:left-2 flex gap-1">
              <Badge className="text-[8px] sm:text-[9px] font-medium bg-black/50 text-white border-0 backdrop-blur-sm px-1 sm:px-1.5 py-0" variant="outline">
                🎨 {product.colors.length}
              </Badge>
            </div>
          )}

          {/* Out of stock overlay */}
          {isOutOfStock && (
            <div className="absolute inset-0 bg-background/70 flex items-center justify-center">
              <span className="text-xs sm:text-sm font-bold text-destructive bg-destructive/20 px-2 sm:px-3 py-1 rounded-full">
                {t('productCard.outOfStock')}
              </span>
            </div>
          )}

          {/* Quick add button - visible on mobile, hover on desktop */}
          {!isOutOfStock && (
            <Button
              size="icon"
              className="absolute bottom-1.5 right-1.5 sm:bottom-2 sm:right-2 h-7 w-7 sm:h-8 sm:w-8 rounded-full bg-thunder-accent hover:bg-thunder-accent-light text-white opacity-100 sm:opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
              onClick={handleAddToCart}
              aria-label={`${t('product.addToCart')} ${tDb(product, 'name')}`}
            >
              <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            </Button>
          )}
        </div>

        {/* Info */}
        <div className="flex flex-col gap-0.5 sm:gap-1 p-2 sm:p-3">
          <h3 className="text-[11px] sm:text-sm font-semibold text-foreground line-clamp-2 leading-tight">
            {highlightedName}
          </h3>
          <div className="flex items-center gap-1.5 sm:gap-2 mt-0.5 sm:mt-1">
            <span className="text-sm sm:text-base font-bold text-thunder-accent">
              {product.price} {t('general.tnd')}
            </span>
            {hasPromo && (
              <span className="text-[10px] sm:text-xs text-thunder-dimmed line-through">
                {product.originalPrice} {t('general.tnd')}
              </span>
            )}
            {stock > 0 && stock <= 3 && (
              <span className="text-[9px] sm:text-[10px] text-amber-500 font-medium ml-auto">
                +{stock}
              </span>
            )}
          </div>
          {/* Promo tag */}
          {hasPromo && (
            <div className="flex items-center gap-1 mt-0.5">
              <Tag className="h-2.5 w-2.5 sm:h-3 sm:w-3 text-red-400" />
              <span className="text-[9px] sm:text-[10px] font-medium text-red-400">
                -{product.originalPrice! - product.price} {t('general.tnd')}
              </span>
            </div>
          )}
        </div>
      </Link>
    </div>
  );
}
