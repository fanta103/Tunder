'use client';

import { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronLeft, ChevronRight, ArrowRight } from 'lucide-react';
import useEmblaCarousel from 'embla-carousel-react';
import Autoplay from 'embla-carousel-autoplay';
import { Skeleton } from '@/components/ui/skeleton';
import { useSiteData } from '@/lib/use-data';
import { useStore } from '@/lib/store';
import { useI18n, useTDb } from '@/lib/i18n';
import { optimizeCloudinaryUrl, isCloudinaryUrl } from '@/lib/cloudinary';
import { getCategorySEOById } from '@/lib/category-seo';

interface CarouselSlide {
  img: string;
  title: string;
  subtitle: string;
  cat: string;
  productCount: number;
  badge: string;
  ctaText: string;
  // Top 3 product images for the right-side showcase
  productImages: string[];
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

// Bookworm-style category config: each slide has its own color scheme
// Style v1: Light warm background with subtle tint + black CTA
const CATEGORY_STYLE: Record<string, {
  badge: string;
  bgClass: string;          // Tailwind bg class for slide background
  bgAccent: string;         // Accent color for decorative circle & highlights
  accentDiscount: string;   // Color for "discount" or highlight text
  textDark: boolean;
  ctaBg: string;
  ctaText: string;
}> = {
  keychain: {
    badge: 'FABRIQU\u00C9 EN TUNISIE',
    bgClass: 'bg-[#FDF6F0]',          // Warm cream/beige like Bookworm
    bgAccent: '#9333EA',
    accentDiscount: '#DC2626',
    textDark: true,
    ctaBg: '#1F2937',
    ctaText: '#FFFFFF',
  },
  homedecor: {
    badge: 'COLLECTION DESIGN',
    bgClass: 'bg-[#F0F7F4]',          // Soft mint cream
    bgAccent: '#0D9488',
    accentDiscount: '#DC2626',
    textDark: true,
    ctaBg: '#1F2937',
    ctaText: '#FFFFFF',
  },
  gadgets: {
    badge: 'ANTI-STRESS & FUN',
    bgClass: 'bg-[#FFF5F0]',          // Warm peach
    bgAccent: '#E11D48',
    accentDiscount: '#DC2626',
    textDark: true,
    ctaBg: '#1F2937',
    ctaText: '#FFFFFF',
  },
  custom3d: {
    badge: 'VOTRE ID\u00C9E, NOTRE IMPRESSION',
    bgClass: 'bg-[#FFFBEB]',          // Warm amber cream
    bgAccent: '#D97706',
    accentDiscount: '#DC2626',
    textDark: true,
    ctaBg: '#1F2937',
    ctaText: '#FFFFFF',
  },
  Speciale: {
    badge: '\u00C9DITION LIMIT\u00C9E',
    bgClass: 'bg-[#FEF9C3]',          // Warm yellow
    bgAccent: '#CA8A04',
    accentDiscount: '#DC2626',
    textDark: true,
    ctaBg: '#1F2937',
    ctaText: '#FFFFFF',
  },
  Anime: {
    badge: 'FIGURINES MANGA',
    bgClass: 'bg-[#FDF2F8]',          // Soft pink cream
    bgAccent: '#C026D3',
    accentDiscount: '#DC2626',
    textDark: true,
    ctaBg: '#1F2937',
    ctaText: '#FFFFFF',
  },
  cupholder: {
    badge: 'CR\u00C9ATIF & ORIGINAL',
    bgClass: 'bg-[#F0F9FF]',          // Soft sky cream
    bgAccent: '#0891B2',
    accentDiscount: '#DC2626',
    textDark: true,
    ctaBg: '#1F2937',
    ctaText: '#FFFFFF',
  },
  mobile: {
    badge: 'MECHA DESIGN',
    bgClass: 'bg-[#EEF2FF]',          // Soft indigo cream
    bgAccent: '#4F46E5',
    accentDiscount: '#DC2626',
    textDark: true,
    ctaBg: '#1F2937',
    ctaText: '#FFFFFF',
  },
};

const DEFAULT_STYLE = {
  badge: 'IMPRESSION 3D TUNISIE',
  bgClass: 'bg-[#FDF6F0]',
  bgAccent: '#9333EA',
  accentDiscount: '#DC2626',
  textDark: true,
  ctaBg: '#1F2937',
  ctaText: '#FFFFFF',
};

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
        const style = CATEGORY_STYLE[cat.id] || DEFAULT_STYLE;

        // Get top 3 product images for showcase
        const productImages = catProds.slice(0, 3).map((p) => p.img).filter(Boolean);

        return {
          img,
          title: tDb(cat, 'name'),
          subtitle: '',
          cat: cat.id,
          productCount: catProds.length,
          badge: style.badge,
          ctaText: 'D\u00E9couvrir',
          productImages,
        };
      });
  }, [categories, products]);

  const total = carouselSlides.length;

  // Embla carousel setup with autoplay
  const [emblaRef, emblaApi] = useEmblaCarousel(
    { loop: true, skipSnaps: false },
    [Autoplay({ delay: 6000, stopOnInteraction: false, stopOnMouseEnter: true })]
  );

  // Sync selected index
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

  // Progress bar animation
  useEffect(() => {
    if (total === 0) return;
    if (progressRef.current) clearInterval(progressRef.current);
    setProgress(0);
    progressRef.current = setInterval(() => {
      setProgress((p) => (p >= 100 ? 0 : p + 100 / 100));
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
      <div className="w-full">
        <div className="relative w-full overflow-hidden h-[300px] sm:h-[380px] lg:h-[440px]">
          <Skeleton className="absolute inset-0" />
        </div>
      </div>
    );
  }

  if (total === 0) return null;

  return (
    <div className="w-full relative overflow-hidden">
      {/* Progress bar at top */}
      <div className="absolute top-0 left-0 right-0 h-[3px] bg-black/5 z-20">
        <div
          className="h-full bg-thunder-accent transition-all duration-100 ease-linear"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* Main carousel */}
      <div className="overflow-hidden" ref={emblaRef}>
        <div className="flex">
          {carouselSlides.map((slide, index) => {
            const style = CATEGORY_STYLE[slide.cat] || DEFAULT_STYLE;
            const textColor = style.textDark ? 'text-gray-900' : 'text-white';
            const subtextColor = style.textDark ? 'text-gray-500' : 'text-white/70';
            const badgeColor = style.textDark ? 'text-gray-500' : 'text-white/60';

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
                  className={`block w-full ${style.bgClass} transition-colors duration-500`}
                >
                  {/* Bookworm-style split layout: text left, image right */}
                  <div className="max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex items-center min-h-[280px] sm:min-h-[360px] lg:min-h-[440px]">
                      {/* Left column: text content (~40%) */}
                      <div className="w-full sm:w-[45%] lg:w-[40%] py-6 sm:py-8 lg:py-10 pr-4 sm:pr-6 lg:pr-8 relative z-10">
                        {/* Badge — Bookworm "THE BOOKWORM EDITORS" style */}
                        <span className={`inline-block text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.2em] ${badgeColor} mb-3 sm:mb-5`}>
                          {slide.badge}
                        </span>

                        {/* Title — Bookworm style: large, bold, serif-inspired */}
                        <h2 className={`text-[28px] sm:text-[36px] lg:text-[44px] xl:text-[52px] font-extrabold ${textColor} leading-[1.08] mb-3 sm:mb-4`}>
                          {slide.title}
                        </h2>

                        {/* Discount / highlight text — Bookworm "40% Off" style */}
                        <p className={`text-sm sm:text-base font-medium mb-1`} style={{ color: style.accentDiscount }}>
                          D\u00E8s 8 TND \u2022 Livraison partout en Tunisie
                        </p>

                        {/* Subtitle — product count */}
                        <p className={`text-sm ${subtextColor} mb-5 sm:mb-7`}>
                          {slide.productCount} {slide.productCount > 1 ? 'produits disponibles' : 'produit disponible'}
                        </p>

                        {/* CTA Button — Bookworm style: black with white text */}
                        <span
                          className="inline-flex items-center gap-2 px-6 sm:px-8 py-2.5 sm:py-3 rounded-sm text-sm sm:text-base font-semibold transition-all duration-200 hover:gap-3 shadow-sm"
                          style={{ backgroundColor: style.ctaBg, color: style.ctaText }}
                        >
                          {slide.ctaText}
                          <ArrowRight className="w-4 h-4" />
                        </span>
                      </div>

                      {/* Right column: image showcase (~60%) */}
                      <div className="hidden sm:flex sm:w-[55%] lg:w-[60%] items-center justify-center relative py-6 sm:py-8">
                        {/* Decorative circle in background — Bookworm style */}
                        <div
                          className="absolute w-[300px] h-[300px] sm:w-[350px] sm:h-[350px] lg:w-[420px] lg:h-[420px] rounded-full opacity-[0.07]"
                          style={{ backgroundColor: style.bgAccent }}
                        />
                        {/* Second smaller decorative circle */}
                        <div
                          className="absolute w-[200px] h-[200px] sm:w-[240px] sm:h-[240px] lg:w-[300px] lg:h-[300px] rounded-full opacity-[0.04] translate-x-10 -translate-y-8"
                          style={{ backgroundColor: style.bgAccent }}
                        />

                        {/* Main product image — Bookworm style: featured product showcase */}
                        <div className="relative z-10 flex items-center gap-3 sm:gap-4">
                          {/* Main large image */}
                          <div className="relative w-[240px] h-[240px] sm:w-[300px] sm:h-[300px] lg:w-[360px] lg:h-[360px] xl:w-[400px] xl:h-[400px]">
                            <Image
                              src={optimizeCloudinaryUrl(slide.img, 600, { crop: 'fill', gravity: 'auto' })}
                              alt={`Impression 3D \u2014 ${slide.title}`}
                              fill
                              className="object-contain drop-shadow-2xl"
                              sizes="(max-width: 640px) 240px, (max-width: 1024px) 300px, 400px"
                              loading={index === 0 ? 'eager' : 'lazy'}
                              priority={index === 0}
                              unoptimized={isCloudinaryUrl(slide.img)}
                            />
                          </div>

                          {/* Floating small product previews — Bookworm stacked book covers style */}
                          {slide.productImages.length > 1 && (
                            <div className="flex flex-col gap-2 sm:gap-3 z-20">
                              {slide.productImages.slice(1, 3).map((pImg, i) => (
                                <div
                                  key={i}
                                  className="w-16 h-16 sm:w-20 sm:h-20 lg:w-24 lg:h-24 rounded-lg overflow-hidden shadow-lg border-2 border-white/80 bg-white"
                                >
                                  <Image
                                    src={optimizeCloudinaryUrl(pImg, 150, { crop: 'fill', gravity: 'center' })}
                                    alt=""
                                    width={96}
                                    height={96}
                                    className="w-full h-full object-cover"
                                    loading="lazy"
                                    unoptimized={isCloudinaryUrl(pImg)}
                                  />
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </Link>
              </div>
            );
          })}
        </div>

        {/* Left arrow — Bookworm style: clean arrows */}
        <button
          onClick={scrollPrev}
          className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-white/80 hover:bg-white shadow-md flex items-center justify-center text-gray-700 hover:text-gray-900 transition-all duration-200"
          aria-label={t('general.previous')}
        >
          <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
        </button>

        {/* Right arrow */}
        <button
          onClick={scrollNext}
          className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-white/80 hover:bg-white shadow-md flex items-center justify-center text-gray-700 hover:text-gray-900 transition-all duration-200"
          aria-label={t('general.next')}
        >
          <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
        </button>
      </div>

      {/* Pagination dots — Bookworm style: centered below */}
      <div className="flex items-center justify-center gap-2 py-4 sm:py-5 bg-white border-t border-gray-100">
        {carouselSlides.map((_, i) => (
          <button
            key={i}
            onClick={() => emblaApi?.scrollTo(i)}
            className={`transition-all duration-300 rounded-full ${
              i === selectedIndex
                ? 'w-7 h-2.5 bg-gray-900'
                : 'w-2.5 h-2.5 bg-gray-300 hover:bg-gray-400'
            }`}
            aria-label={`Diapositive ${i + 1}`}
          />
        ))}
      </div>
    </div>
  );
}
