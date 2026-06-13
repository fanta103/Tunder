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
  cat: string;
  productCount: number;
  badge: string;
  ctaText: string;
  productImages: string[];
  productVideos: string[]; // Video URLs from product media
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

// Bookworm Hero Carousel Block Style — bookworm-hero-10.png exact match
// Pure white bg, light gray badge, black title, coral CTA, overlapping product images
const CATEGORY_STYLE: Record<string, {
  badge: string;
  ctaColor: string;         // Coral/red CTA button color
}> = {
  keychain: {
    badge: 'FABRIQU\u00C9 EN TUNISIE',
    ctaColor: '#E05A47',
  },
  homedecor: {
    badge: 'COLLECTION DESIGN',
    ctaColor: '#0D9488',
  },
  gadgets: {
    badge: 'ANTI-STRESS & FUN',
    ctaColor: '#E05A47',
  },
  custom3d: {
    badge: 'VOTRE ID\u00C9E, NOTRE IMPRESSION',
    ctaColor: '#D97706',
  },
  Speciale: {
    badge: '\u00C9DITION LIMIT\u00C9E',
    ctaColor: '#E05A47',
  },
  Anime: {
    badge: 'FIGURINES MANGA',
    ctaColor: '#C026D3',
  },
  cupholder: {
    badge: 'CR\u00C9ATIF & ORIGINAL',
    ctaColor: '#E05A47',
  },
  mobile: {
    badge: 'MECHA DESIGN',
    ctaColor: '#4F46E5',
  },
};

const DEFAULT_STYLE = {
  badge: 'IMPRESSION 3D TUNISIE',
  ctaColor: '#E05A47',
};

export function HeroCarousel({ onCategoryClick }: HeroCarouselProps) {
  const { categories, products, isProductsLoading } = useSiteData();
  const { setSelectedCategory } = useStore();
  const { t } = useI18n();
  const tDb = useTDb();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const progressRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [progress, setProgress] = useState(0);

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

        // Collect UNIQUE images from product media (avoid duplicates)
        const seenUrls = new Set<string>();
        const uniqueImages: string[] = [];
        const uniqueVideos: string[] = [];

        for (const p of catProds) {
          // Add the product's main image if unique
          if (p.img && !seenUrls.has(p.img)) {
            seenUrls.add(p.img);
            uniqueImages.push(p.img);
          }
          // Add media images/videos if available
          if (p.media && p.media.length > 0) {
            for (const m of p.media) {
              if (!seenUrls.has(m.url)) {
                seenUrls.add(m.url);
                if (m.type === 'video') {
                  uniqueVideos.push(m.url);
                } else if (m.type === 'image') {
                  uniqueImages.push(m.url);
                }
              }
            }
          }
          // Stop once we have enough unique images and videos
          if (uniqueImages.length >= 5 && uniqueVideos.length >= 2) break;
        }

        return {
          img,
          title: tDb(cat, 'name'),
          cat: cat.id,
          productCount: catProds.length,
          badge: style.badge,
          ctaText: 'D\u00E9couvrir',
          productImages: uniqueImages.slice(0, 5),
          productVideos: uniqueVideos.slice(0, 2),
        };
      });
  }, [categories, products]);

  const total = carouselSlides.length;

  // Embla carousel with autoplay
  const [emblaRef, emblaApi] = useEmblaCarousel(
    { loop: true, skipSnaps: false },
    [Autoplay({ delay: 6000, stopOnInteraction: false, stopOnMouseEnter: true })]
  );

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

  // Progress bar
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

  if (isProductsLoading) {
    return (
      <div className="w-full bg-white">
        <div className="relative w-full overflow-hidden h-[300px] sm:h-[380px] lg:h-[440px]">
          <Skeleton className="absolute inset-0" />
        </div>
      </div>
    );
  }

  if (total === 0) return null;

  return (
    <div className="w-full relative overflow-hidden bg-white">
      {/* Progress bar at top */}
      <div className="absolute top-0 left-0 right-0 h-[3px] bg-gray-100 z-20">
        <div
          className="h-full transition-all duration-100 ease-linear"
          style={{ width: `${progress}%`, backgroundColor: '#E05A47' }}
        />
      </div>

      {/* Main carousel */}
      <div className="overflow-hidden" ref={emblaRef}>
        <div className="flex">
          {carouselSlides.map((slide, index) => {
            const style = CATEGORY_STYLE[slide.cat] || DEFAULT_STYLE;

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
                  className="block w-full bg-white"
                >
                  {/* Bookworm Hero Carousel Block — bookworm-hero-10.png style */}
                  <div className="max-w-[1600px] mx-auto px-5 sm:px-8 lg:px-12">
                    <div className="flex items-center min-h-[300px] sm:min-h-[400px] lg:min-h-[480px]">

                      {/* ===== LEFT COLUMN: Text content (~42%) ===== */}
                      <div className="w-full sm:w-[42%] lg:w-[38%] py-8 sm:py-10 lg:py-14 pr-4 sm:pr-6 relative z-10">
                        {/* Badge — "THE BOOKWORM EDITORS" style: gray, uppercase, tracking */}
                        <span className="inline-block text-[11px] sm:text-xs font-semibold uppercase tracking-[0.2em] text-gray-400 mb-4 sm:mb-6">
                          {slide.badge}
                        </span>

                        {/* Title — two-part: regular weight first line + bold second line */}
                        <h2 className="text-[30px] sm:text-[40px] lg:text-[48px] xl:text-[56px] font-extrabold text-gray-900 leading-[1.05] mb-4 sm:mb-5">
                          {slide.title}
                        </h2>

                        {/* Subtitle / Discount — "Discount 40% Off" style */}
                        <p className="text-base sm:text-lg text-gray-500 mb-2">
                          <span className="font-medium text-gray-400">D\u00E8s</span>{' '}
                          <span className="font-bold text-gray-900">8 TND</span>
                        </p>
                        <p className="text-sm text-gray-400 mb-6 sm:mb-8">
                          {slide.productCount} {slide.productCount > 1 ? 'produits' : 'produit'} \u2022 Livraison en Tunisie
                        </p>

                        {/* CTA Button — coral/red "See More" style from bookworm-hero-10 */}
                        <span
                          className="inline-flex items-center gap-2 px-7 sm:px-9 py-2.5 sm:py-3 text-sm sm:text-[15px] font-medium text-white rounded-sm transition-all duration-200 hover:gap-3 shadow-sm"
                          style={{ backgroundColor: style.ctaColor }}
                        >
                          {slide.ctaText}
                          <ArrowRight className="w-4 h-4" />
                        </span>
                      </div>

                      {/* ===== RIGHT COLUMN: Overlapping product images/videos (~58%) ===== */}
                      <div className="hidden sm:flex sm:w-[58%] lg:w-[62%] items-center justify-center relative py-6 sm:py-8">
                        {/* Overlapping product cards — like Bookworm's stacked book covers */}
                        {slide.productImages.length >= 3 || slide.productVideos.length > 0 ? (
                          <div className="relative flex items-center justify-center w-full h-[280px] sm:h-[340px] lg:h-[400px]">
                            {/* Back card — leftmost, slightly tilted (3rd image) */}
                            {slide.productImages.length >= 3 && (
                              <div className="absolute left-[5%] sm:left-[8%] w-[140px] sm:w-[180px] lg:w-[200px] h-[180px] sm:h-[230px] lg:h-[260px] rounded-lg overflow-hidden shadow-lg transform -rotate-6 opacity-80 bg-gray-50">
                                <Image
                                  src={optimizeCloudinaryUrl(slide.productImages[2], 300, { crop: 'fill', gravity: 'auto' })}
                                  alt=""
                                  fill
                                  className="object-cover"
                                  sizes="200px"
                                  loading="lazy"
                                  unoptimized={isCloudinaryUrl(slide.productImages[2])}
                                />
                              </div>
                            )}

                            {/* Middle card — behind center (2nd image, or 1st video) */}
                            {slide.productVideos.length > 0 ? (
                              <div className="absolute left-[18%] sm:left-[22%] w-[150px] sm:w-[190px] lg:w-[220px] h-[200px] sm:h-[250px] lg:h-[290px] rounded-lg overflow-hidden shadow-xl transform -rotate-2 opacity-90 bg-black">
                                <video
                                  src={slide.productVideos[0]}
                                  muted
                                  playsInline
                                  loop
                                  autoPlay
                                  className="w-full h-full object-cover"
                                />
                                {/* Video indicator badge */}
                                <div className="absolute top-2 left-2 bg-black/60 backdrop-blur-sm text-white text-[9px] font-medium px-1.5 py-0.5 rounded flex items-center gap-1">
                                  <svg className="w-2.5 h-2.5" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
                                  Vidéo
                                </div>
                              </div>
                            ) : slide.productImages.length >= 2 ? (
                              <div className="absolute left-[18%] sm:left-[22%] w-[150px] sm:w-[190px] lg:w-[220px] h-[200px] sm:h-[250px] lg:h-[290px] rounded-lg overflow-hidden shadow-xl transform -rotate-2 opacity-90 bg-gray-50">
                                <Image
                                  src={optimizeCloudinaryUrl(slide.productImages[1], 300, { crop: 'fill', gravity: 'auto' })}
                                  alt=""
                                  fill
                                  className="object-cover"
                                  sizes="220px"
                                  loading="lazy"
                                  unoptimized={isCloudinaryUrl(slide.productImages[1])}
                                />
                              </div>
                            ) : null}

                            {/* Center card — front and center, largest (1st image, or 2nd video) */}
                            {slide.productVideos.length > 1 ? (
                              <div className="absolute left-[28%] sm:left-[33%] w-[170px] sm:w-[220px] lg:w-[260px] h-[220px] sm:h-[280px] lg:h-[330px] rounded-lg overflow-hidden shadow-2xl transform rotate-1 bg-black border-2 border-white">
                                <video
                                  src={slide.productVideos[1]}
                                  muted
                                  playsInline
                                  loop
                                  autoPlay
                                  className="w-full h-full object-cover"
                                />
                                <div className="absolute top-2 left-2 bg-black/60 backdrop-blur-sm text-white text-[9px] font-medium px-1.5 py-0.5 rounded flex items-center gap-1">
                                  <svg className="w-2.5 h-2.5" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
                                  Vidéo
                                </div>
                              </div>
                            ) : (
                              <div className="absolute left-[28%] sm:left-[33%] w-[170px] sm:w-[220px] lg:w-[260px] h-[220px] sm:h-[280px] lg:h-[330px] rounded-lg overflow-hidden shadow-2xl transform rotate-1 bg-gray-50 border-2 border-white">
                                <Image
                                  src={optimizeCloudinaryUrl(slide.productImages[0] || slide.img, 400, { crop: 'fill', gravity: 'auto' })}
                                  alt={`Impression 3D \u2014 ${slide.title}`}
                                  fill
                                  className="object-cover"
                                  sizes="260px"
                                  loading={index === 0 ? 'eager' : 'lazy'}
                                  priority={index === 0}
                                  unoptimized={isCloudinaryUrl(slide.productImages[0] || slide.img)}
                                />
                              </div>
                            )}

                            {/* Right card — partial, like book edge (4th image) */}
                            {slide.productImages.length >= 4 && (
                              <div className="absolute right-[5%] sm:right-[8%] w-[130px] sm:w-[170px] lg:w-[200px] h-[190px] sm:h-[240px] lg:h-[270px] rounded-lg overflow-hidden shadow-lg transform rotate-4 opacity-80 bg-gray-50">
                                <Image
                                  src={optimizeCloudinaryUrl(slide.productImages[3], 300, { crop: 'fill', gravity: 'auto' })}
                                  alt=""
                                  fill
                                  className="object-cover"
                                  sizes="200px"
                                  loading="lazy"
                                  unoptimized={isCloudinaryUrl(slide.productImages[3])}
                                />
                              </div>
                            )}

                            {/* Far right edge — hint of another product (5th image) */}
                            {slide.productImages.length >= 5 && (
                              <div className="absolute right-0 w-[80px] sm:w-[100px] lg:w-[120px] h-[160px] sm:h-[200px] lg:h-[230px] rounded-r-none rounded-l-lg overflow-hidden shadow-md transform rotate-6 opacity-60 bg-gray-50">
                                <Image
                                  src={optimizeCloudinaryUrl(slide.productImages[4], 200, { crop: 'fill', gravity: 'auto' })}
                                  alt=""
                                  fill
                                  className="object-cover"
                                  sizes="120px"
                                  loading="lazy"
                                  unoptimized={isCloudinaryUrl(slide.productImages[4])}
                                />
                              </div>
                            )}
                          </div>
                        ) : (
                          /* Fallback: single image if not enough products */
                          <div className="relative w-[240px] h-[240px] sm:w-[300px] sm:h-[300px] lg:w-[360px] lg:h-[360px] z-10">
                            <Image
                              src={optimizeCloudinaryUrl(slide.img, 600, { crop: 'fill', gravity: 'auto' })}
                              alt={`Impression 3D \u2014 ${slide.title}`}
                              fill
                              className="object-contain drop-shadow-2xl"
                              sizes="(max-width: 640px) 240px, (max-width: 1024px) 300px, 360px"
                              loading={index === 0 ? 'eager' : 'lazy'}
                              priority={index === 0}
                              unoptimized={isCloudinaryUrl(slide.img)}
                            />
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </Link>
              </div>
            );
          })}
        </div>

        {/* Left arrow — clean, minimal */}
        <button
          onClick={scrollPrev}
          className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-white hover:bg-gray-50 shadow-md border border-gray-200 flex items-center justify-center text-gray-600 hover:text-gray-900 transition-all duration-200"
          aria-label={t('general.previous')}
        >
          <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
        </button>

        {/* Right arrow */}
        <button
          onClick={scrollNext}
          className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-white hover:bg-gray-50 shadow-md border border-gray-200 flex items-center justify-center text-gray-600 hover:text-gray-900 transition-all duration-200"
          aria-label={t('general.next')}
        >
          <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
        </button>
      </div>

      {/* Pagination dots — Bookworm style: small circles */}
      <div className="flex items-center justify-center gap-2.5 py-4 sm:py-5 bg-white">
        {carouselSlides.map((_, i) => (
          <button
            key={i}
            onClick={() => emblaApi?.scrollTo(i)}
            className={`transition-all duration-300 rounded-full ${
              i === selectedIndex
                ? 'w-2.5 h-2.5 bg-gray-900'
                : 'w-2.5 h-2.5 bg-gray-300 hover:bg-gray-400'
            }`}
            aria-label={`Diapositive ${i + 1}`}
          />
        ))}
      </div>
    </div>
  );
}
