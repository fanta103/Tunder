'use client';

import { useState, useEffect, useCallback, useMemo } from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useSiteData } from '@/lib/use-data';
import { useStore } from '@/lib/store';
import { useI18n, useTDb } from '@/lib/i18n';
import { getHeroImageUrl } from '@/lib/cloudinary';

interface CarouselSlide {
  img: string;
  title: string;
  subtitle: string;
  cat: string;
}

interface HeroCarouselProps {
  onCategoryClick: () => void;
}

// Custom images for specific categories in the carousel
const CAROUSEL_CUSTOM_IMAGES: Record<string, string> = {
  keychain: 'https://res.cloudinary.com/dlphlsof9/image/upload/v1780361629/thunder3d/carousel/vwnaez8mzfzxdiwfx5iq.png',
  Speciale: 'https://res.cloudinary.com/dlphlsof9/image/upload/v1780361630/thunder3d/carousel/x6iu2igctbgdx1xz9oja.jpg',
  homedecor: 'https://res.cloudinary.com/dlphlsof9/image/upload/v1780361632/thunder3d/carousel/utajjetouryeodkc0kkb.png',
};

export function HeroCarousel({ onCategoryClick }: HeroCarouselProps) {
  const { categories, products, settings, isLoading } = useSiteData();
  const [current, setCurrent] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const { setSelectedCategory } = useStore();
  const { t } = useI18n();
  const tDb = useTDb();

  // Auto-generate carousel slides from categories with products
  const carouselSlides = useMemo<CarouselSlide[]>(() => {
    if (products.length === 0 || categories.length === 0) return [];

    const categoryProducts = new Map<string, typeof products>();
    products.forEach((p) => {
      const list = categoryProducts.get(p.cat) || [];
      list.push(p);
      categoryProducts.set(p.cat, list);
    });

    return categories
      .filter((c) => c.id !== 'all' && categoryProducts.has(c.id))
      .map((cat) => {
        const catProds = categoryProducts.get(cat.id) || [];
        const firstProduct = catProds[0];
        // Use custom image if defined, otherwise fall back to first product image
        const img = CAROUSEL_CUSTOM_IMAGES[cat.id] || firstProduct?.img || '';
        return {
          img,
          title: tDb(cat, 'name'),
          subtitle: '',
          cat: cat.id,
        };
      });
  }, [categories, products]);

  const total = carouselSlides.length;

  const goTo = useCallback((index: number) => {
    setCurrent((index + total) % total);
  }, [total]);

  const next = useCallback(() => goTo(current + 1), [current, goTo]);
  const prev = useCallback(() => goTo(current - 1), [current, goTo]);

  useEffect(() => {
    if (total === 0) return;
    const timer = setInterval(next, 10000);
    return () => clearInterval(timer);
  }, [next, total]);

  const handleSlideClick = (cat: string) => {
    setSelectedCategory(cat);
    onCategoryClick();
  };

  if (isLoading) {
    return (
      <div className="relative w-full overflow-hidden rounded-xl aspect-[16/7] sm:aspect-[16/6] lg:aspect-[16/5]">
        <Skeleton className="absolute inset-0" />
      </div>
    );
  }

  if (total === 0) return null;

  // Precompute optimized image URLs for all slides
  const optimizedUrls = carouselSlides.map((slide) => getHeroImageUrl(slide.img));

  return (
    <div className="relative w-full overflow-hidden rounded-xl aspect-[16/7] sm:aspect-[16/6] lg:aspect-[16/5]">
      {/* Preload the first hero image for LCP */}
      <link
        rel="preload"
        as="image"
        href={optimizedUrls[0]}
        fetchPriority="high"
      />

      {/* Current slide — CSS transition instead of framer-motion */}
      <div
        key={current}
        className="absolute inset-0 cursor-pointer animate-fadeIn"
        onClick={() => handleSlideClick(carouselSlides[current].cat)}
      >
        <img
          src={optimizedUrls[current]}
          alt={`Impression 3D Tunisie — ${carouselSlides[current].title}`}
          className="absolute inset-0 w-full h-full object-cover"
          loading={current === 0 ? 'eager' : 'lazy'}
          fetchPriority={current === 0 ? 'high' : 'auto'}
          decoding={current === 0 ? 'sync' : 'async'}
          onLoad={() => setLoaded(true)}
        />
        {/* Gradient overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/20" />
        <div className="absolute inset-0 bg-gradient-to-r from-black/50 to-transparent" />
      </div>

      {/* Content */}
      <div className="absolute inset-0 flex flex-col justify-end p-4 sm:p-6 lg:p-8 pointer-events-none">
        <div className="max-w-lg pointer-events-auto" onClick={() => handleSlideClick(carouselSlides[current].cat)}>
          <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-white">
            {carouselSlides[current].title}
          </h2>
          {carouselSlides[current].subtitle && (
            <p className="text-xs sm:text-sm text-white/70 mt-1 line-clamp-2">
              {carouselSlides[current].subtitle}
            </p>
          )}
        </div>
      </div>

      {/* Arrow navigation */}
      <Button
        variant="ghost"
        size="icon"
        className="absolute left-2 top-1/2 -translate-y-1/2 h-8 w-8 sm:h-10 sm:w-10 bg-black/30 hover:bg-black/50 text-white border-0"
        onClick={(e) => { e.stopPropagation(); prev(); }}
        aria-label={t('general.previous')}
      >
        <ChevronLeft className="h-5 w-5" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 sm:h-10 sm:w-10 bg-black/30 hover:bg-black/50 text-white border-0"
        onClick={(e) => { e.stopPropagation(); next(); }}
        aria-label={t('general.next')}
      >
        <ChevronRight className="h-5 w-5" />
      </Button>

      {/* Dots — larger touch targets for mobile */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-2 pointer-events-auto">
        {carouselSlides.map((_, i) => (
          <button
            key={i}
            onClick={(e) => { e.stopPropagation(); goTo(i); }}
            className={`h-3 rounded-full transition-all duration-300 min-w-[12px] min-h-[12px] ${
              i === current ? 'w-8 bg-thunder-accent' : 'w-3 bg-white/40 hover:bg-white/60'
            }`}
            aria-label={`Diapositive ${i + 1}`}
          />
        ))}
      </div>
    </div>
  );
}
