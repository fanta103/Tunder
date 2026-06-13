'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, Package, Printer } from 'lucide-react';
import useEmblaCarousel from 'embla-carousel-react';
import Autoplay from 'embla-carousel-autoplay';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useSiteData } from '@/lib/use-data';
import { useStore } from '@/lib/store';
import { useI18n, useTDb } from '@/lib/i18n';
import { getHeroImageUrl, isCloudinaryUrl, optimizeCloudinaryUrl } from '@/lib/cloudinary';
import { getCategorySEOById } from '@/lib/category-seo';

interface CarouselSlide {
  img: string;
  title: string;
  subtitle: string;
  cat: string;
  productCount: number;
  tagline: string;
}

interface HeroCarouselProps {
  onCategoryClick: () => void;
}

// Custom hero images for categories
const CAROUSEL_CUSTOM_IMAGES: Record<string, string> = {
  keychain: 'https://res.cloudinary.com/dlphlsof9/image/upload/v1780361629/thunder3d/carousel/vwnaez8mzfzxdiwfx5iq.png',
  Speciale: 'https://res.cloudinary.com/dlphlsof9/image/upload/v1780361630/thunder3d/carousel/x6iu2igctbgdx1xz9oja.jpg',
  homedecor: 'https://res.cloudinary.com/dlphlsof9/image/upload/v1780361632/thunder3d/carousel/utajjetouryeodkc0kkb.png',
};

// Category-specific taglines and accent colors
const CATEGORY_META: Record<string, { tagline: string; accentColor: string; gradient: string }> = {
  keychain: {
    tagline: 'Flexible \u00B7 TPU \u00B7 Durable',
    accentColor: '#9147FF',
    gradient: 'from-purple-600/30',
  },
  homedecor: {
    tagline: 'Design \u00B7 Art \u00B7 Modern',
    accentColor: '#00C9A7',
    gradient: 'from-teal-500/30',
  },
  gadgets: {
    tagline: 'Anti-stress \u00B7 Sensoriel \u00B7 Fun',
    accentColor: '#FF6B6B',
    gradient: 'from-red-500/30',
  },
  custom3d: {
    tagline: 'Sur mesure \u00B7 Prototypage \u00B7 Gravure',
    accentColor: '#FFA500',
    gradient: 'from-orange-500/30',
  },
  Speciale: {
    tagline: 'Limit\u00E9 \u00B7 Exclusif \u00B7 Promo',
    accentColor: '#FFD700',
    gradient: 'from-yellow-500/30',
  },
  Anime: {
    tagline: 'Collection \u00B7 Figurines \u00B7 Manga',
    accentColor: '#FF69B4',
    gradient: 'from-pink-500/30',
  },
  cupholder: {
    tagline: 'Cr\u00E9atif \u00B7 Original \u00B7 Bureau',
    accentColor: '#20B2AA',
    gradient: 'from-cyan-500/30',
  },
  mobile: {
    tagline: 'Mecha \u00B7 Inclinable \u00B7 Design',
    accentColor: '#4169E1',
    gradient: 'from-blue-500/30',
  },
};

// Progress bar component for auto-advance indication
function AutoPlayProgress({ progress }: { progress: number }) {
  return (
    <div className="absolute top-0 left-0 right-0 h-[3px] bg-white/10 z-20">
      <div
        className="h-full bg-thunder-accent transition-all duration-100 ease-linear"
        style={{ width: `${progress}%` }}
      />
    </div>
  );
}

export function HeroCarousel({ onCategoryClick }: HeroCarouselProps) {
  const { categories, products, isProductsLoading } = useSiteData();
  const { setSelectedCategory } = useStore();
  const { t } = useI18n();
  const tDb = useTDb();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [progress, setProgress] = useState(0);
  const progressRef = useRef<ReturnType<typeof setInterval> | null>(null);

  // Build carousel slides from categories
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
        const img = CAROUSEL_CUSTOM_IMAGES[cat.id] || firstProduct?.img || '';
        const meta = CATEGORY_META[cat.id] || {
          tagline: 'Impression 3D',
          accentColor: '#9147FF',
          gradient: 'from-purple-500/30',
        };
        return {
          img,
          title: tDb(cat, 'name'),
          subtitle: '',
          cat: cat.id,
          productCount: catProds.length,
          tagline: meta.tagline,
        };
      });
  }, [categories, products]);

  const total = carouselSlides.length;

  // Embla carousel setup with autoplay
  const [emblaRef, emblaApi] = useEmblaCarousel(
    { loop: true, align: 'center', skipSnaps: false },
    [Autoplay({ delay: 6000, stopOnInteraction: false, stopOnMouseEnter: true })]
  );

  // Sync selected index with Embla
  const onSelect = useCallback(() => {
    if (!emblaApi) return;
    setSelectedIndex(emblaApi.selectedScrollSnap());
    setProgress(0);
  }, [emblaApi]);

  useEffect(() => {
    if (!emblaApi) return;
    emblaApi.on('select', onSelect);
    emblaApi.on('reInit', onSelect);
    onSelect();
    return () => { emblaApi.off('select', onSelect); };
  }, [emblaApi, onSelect]);

  // Progress bar animation — ticks every 60ms for smooth fill over 6s
  useEffect(() => {
    if (total === 0) return;
    if (progressRef.current) clearInterval(progressRef.current);
    setProgress(0);
    progressRef.current = setInterval(() => {
      setProgress((p) => {
        if (p >= 100) return 0;
        return p + (100 / 100); // 100 ticks over 6000ms
      });
    }, 60);
    return () => { if (progressRef.current) clearInterval(progressRef.current); };
  }, [selectedIndex, total]);

  const scrollPrev = useCallback(() => emblaApi?.scrollPrev(), [emblaApi]);
  const scrollNext = useCallback(() => emblaApi?.scrollNext(), [emblaApi]);

  const getCategoryHref = (catId: string): string => {
    const seo = getCategorySEOById(catId);
    return seo ? `/categories/${seo.slug}` : `/?cat=${catId}`;
  };

  const handleSlideClick = (cat: string) => {
    setSelectedCategory(cat);
    onCategoryClick();
  };

  // Loading skeleton
  if (isProductsLoading) {
    return (
      <div className="w-full bg-[#0E0E10]">
        <div className="relative w-full overflow-hidden aspect-[16/7] sm:aspect-[16/6] lg:aspect-[21/7]">
          <Skeleton className="absolute inset-0" />
        </div>
      </div>
    );
  }

  if (total === 0) return null;

  const currentSlide = carouselSlides[selectedIndex];
  const currentMeta = currentSlide ? CATEGORY_META[currentSlide.cat] : null;

  return (
    <div className="w-full bg-[#0E0E10] relative">
      {/* Progress bar at top */}
      <AutoPlayProgress progress={progress} />

      {/* Main carousel area */}
      <div className="relative overflow-hidden" ref={emblaRef}>
        <div className="flex">
          {carouselSlides.map((slide, index) => {
            const meta = CATEGORY_META[slide.cat] || {
              accentColor: '#9147FF',
              gradient: 'from-purple-500/30',
            };

            return (
              <div key={`${slide.cat}-${index}`} className="flex-none w-full">
                <Link
                  href={getCategoryHref(slide.cat)}
                  onClick={(e) => {
                    if (window.location.pathname === '/') {
                      e.preventDefault();
                      handleSlideClick(slide.cat);
                    }
                  }}
                  className="relative block w-full aspect-[16/7] sm:aspect-[16/6] lg:aspect-[21/7] cursor-pointer overflow-hidden"
                >
                  {/* Main image */}
                  <Image
                    src={getHeroImageUrl(slide.img)}
                    alt={`Impression 3D Tunisie \u2014 ${slide.title}`}
                    fill
                    className="object-cover"
                    sizes="100vw"
                    loading={index === 0 ? 'eager' : 'lazy'}
                    priority={index === 0}
                    unoptimized={isCloudinaryUrl(slide.img)}
                  />

                  {/* Twitch-style gradient overlays */}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#0E0E10] via-[#0E0E10]/40 to-transparent" />
                  <div className={`absolute inset-0 bg-gradient-to-r ${meta.gradient} to-transparent`} />
                  <div className="absolute inset-0 bg-gradient-to-l from-[#0E0E10]/30 to-transparent" />

                  {/* Content overlay — bottom left, Twitch style */}
                  <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-6 lg:p-8">
                    <div className="max-w-2xl">
                      {/* "3D" badge — like Twitch's LIVE badge */}
                      <div className="flex items-center gap-2 mb-2 sm:mb-3">
                        <span
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] sm:text-xs font-bold uppercase tracking-wide text-white"
                          style={{ backgroundColor: meta.accentColor }}
                        >
                          <Printer className="w-3 h-3" />
                          3D
                        </span>
                        {/* Category pill — like Twitch's game category */}
                        <span
                          className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] sm:text-xs font-semibold text-white/90"
                          style={{ backgroundColor: `${meta.accentColor}33` }}
                        >
                          {slide.tagline}
                        </span>
                      </div>

                      {/* Title — large, bold, white */}
                      <h2 className="text-xl sm:text-3xl lg:text-4xl font-extrabold text-white leading-tight drop-shadow-lg">
                        {slide.title}
                      </h2>

                      {/* Product count — like Twitch's viewer count */}
                      <div className="flex items-center gap-3 mt-2 sm:mt-3">
                        <span className="inline-flex items-center gap-1.5 text-xs sm:text-sm text-white/70">
                          <Package className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                          {slide.productCount} {slide.productCount > 1 ? 'produits' : 'produit'}
                        </span>
                        <span className="text-white/30">|</span>
                        <span className="text-xs sm:text-sm text-white/50">
                          Thunder 3D Tunisie
                        </span>
                      </div>
                    </div>
                  </div>
                </Link>
              </div>
            );
          })}
        </div>

        {/* Left arrow — Twitch style: semi-transparent circle */}
        <button
          onClick={scrollPrev}
          className="absolute left-3 sm:left-5 top-1/2 -translate-y-1/2 z-10 w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-black/40 hover:bg-black/70 backdrop-blur-sm flex items-center justify-center text-white transition-all duration-200 border border-white/10 hover:border-white/20"
          aria-label={t('general.previous')}
        >
          <ChevronLeft className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>

        {/* Right arrow */}
        <button
          onClick={scrollNext}
          className="absolute right-3 sm:right-5 top-1/2 -translate-y-1/2 z-10 w-9 h-9 sm:w-11 sm:h-11 rounded-full bg-black/40 hover:bg-black/70 backdrop-blur-sm flex items-center justify-center text-white transition-all duration-200 border border-white/10 hover:border-white/20"
          aria-label={t('general.next')}
        >
          <ChevronRight className="w-4 h-4 sm:w-5 sm:h-5" />
        </button>
      </div>

      {/* Thumbnail strip — like Twitch's preview strip below the hero */}
      <div className="relative bg-[#0E0E10] pb-3 sm:pb-4 pt-2">
        <div className="px-3 sm:px-5 lg:px-8">
          <div className="flex items-center gap-2 sm:gap-3 overflow-x-auto scrollbar-hide py-1">
            {carouselSlides.map((slide, index) => {
              const meta = CATEGORY_META[slide.cat] || { accentColor: '#9147FF' };
              const isActive = index === selectedIndex;

              return (
                <button
                  key={slide.cat}
                  onClick={() => emblaApi?.scrollTo(index)}
                  className={`
                    relative flex-shrink-0 rounded-lg overflow-hidden transition-all duration-300
                    ${isActive
                      ? 'ring-2 sm:ring-[3px] scale-105 shadow-lg'
                      : 'opacity-50 hover:opacity-80 ring-0'
                    }
                  `}
                  style={{
                    width: isActive ? '120px' : '100px',
                    height: isActive ? '68px' : '56px',
                    ringColor: meta.accentColor,
                    borderColor: isActive ? meta.accentColor : 'transparent',
                  }}
                >
                  {/* Thumbnail image */}
                  <Image
                    src={optimizeCloudinaryUrl(slide.img, 200, { crop: 'fill', gravity: 'auto', aspectRatio: '16:9' })}
                    alt={slide.title}
                    fill
                    className="object-cover"
                    sizes="120px"
                    loading="lazy"
                    unoptimized={isCloudinaryUrl(slide.img)}
                  />
                  {/* Overlay with category name */}
                  <div className={`absolute inset-0 flex items-end transition-all duration-300 ${
                    isActive ? 'bg-gradient-to-t from-black/80 to-transparent' : 'bg-black/40'
                  }`}>
                    <span className="text-white text-[9px] sm:text-[10px] font-semibold px-1.5 pb-1 truncate w-full text-center">
                      {slide.title}
                    </span>
                  </div>
                  {/* Active indicator bar */}
                  {isActive && (
                    <div
                      className="absolute bottom-0 left-0 right-0 h-[2px]"
                      style={{ backgroundColor: meta.accentColor }}
                    />
                  )}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
