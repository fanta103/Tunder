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
  productVideos: string[];
  hasVideo: boolean;
  minPrice: number;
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

const CATEGORY_STYLE: Record<string, {
  badge: string;
  ctaColor: string;
  gradient: string;
}> = {
  keychain: { badge: 'FABRIQUÉ EN TUNISIE', ctaColor: '#E05A47', gradient: 'from-rose-500/5 via-transparent to-orange-400/5' },
  homedecor: { badge: 'COLLECTION DESIGN', ctaColor: '#0D9488', gradient: 'from-teal-500/5 via-transparent to-emerald-400/5' },
  gadgets: { badge: 'ANTI-STRESS & FUN', ctaColor: '#E05A47', gradient: 'from-red-500/5 via-transparent to-orange-400/5' },
  custom3d: { badge: 'VOTRE IDÉE, NOTRE IMPRESSION', ctaColor: '#D97706', gradient: 'from-amber-500/5 via-transparent to-yellow-400/5' },
  Speciale: { badge: 'ÉDITION LIMITÉE', ctaColor: '#E05A47', gradient: 'from-rose-500/8 via-red-500/3 to-orange-400/5' },
  Anime: { badge: 'FIGURINES MANGA', ctaColor: '#C026D3', gradient: 'from-fuchsia-500/5 via-transparent to-purple-400/5' },
  cupholder: { badge: 'CRÉATIF & ORIGINAL', ctaColor: '#E05A47', gradient: 'from-red-500/5 via-transparent to-orange-400/5' },
  mobile: { badge: 'MECHA DESIGN', ctaColor: '#4F46E5', gradient: 'from-indigo-500/5 via-transparent to-blue-400/5' },
};

const DEFAULT_STYLE = { badge: 'IMPRESSION 3D TUNISIE', ctaColor: '#E05A47', gradient: 'from-rose-500/5 via-transparent to-orange-400/5' };

const SLIDE_DURATION = 7000; // 7 seconds per slide
const IMAGE_CYCLE_INTERVAL = 2500; // 2.5 seconds per image rotation

export function HeroCarousel({ onCategoryClick }: HeroCarouselProps) {
  const { categories, products, isProductsLoading } = useSiteData();
  const { setSelectedCategory } = useStore();
  const { t } = useI18n();
  const tDb = useTDb();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const progressRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const autoplayRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [progress, setProgress] = useState(0);
  const isPausedRef = useRef(false);
  const videoRefs = useRef<Map<number, HTMLVideoElement>>(new Map());

  // Per-slide image cycling state
  const [activeImageIndex, setActiveImageIndex] = useState<Record<number, number>>({});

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

        // Calculate minimum price for the category
        const minPrice = catProds.reduce((min, p) => Math.min(min, p.price), Infinity);

        // Collect UNIQUE images from product media (avoid duplicates)
        const seenUrls = new Set<string>();
        const uniqueImages: string[] = [];
        const uniqueVideos: string[] = [];

        for (const p of catProds) {
          if (p.img && !seenUrls.has(p.img)) {
            seenUrls.add(p.img);
            uniqueImages.push(p.img);
          }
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
          if (uniqueImages.length >= 6 && uniqueVideos.length >= 2) break;
        }

        return {
          img,
          title: tDb(cat, 'name'),
          cat: cat.id,
          productCount: catProds.length,
          badge: style.badge,
          ctaText: 'Découvrir',
          productImages: uniqueImages.slice(0, 6),
          productVideos: uniqueVideos.slice(0, 2),
          hasVideo: uniqueVideos.length > 0,
          minPrice: minPrice === Infinity ? 8 : minPrice,
        };
      });
  }, [categories, products, tDb]);

  const total = carouselSlides.length;

  // Embla carousel with 7s autoplay
  const [emblaRef, emblaApi] = useEmblaCarousel(
    { loop: true, skipSnaps: false },
    [Autoplay({ delay: SLIDE_DURATION, stopOnInteraction: false, stopOnMouseEnter: true })]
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

  // Manual auto-advance timer — ensures reliable 7s slide rotation
  useEffect(() => {
    if (!emblaApi || total <= 1) return;

    if (autoplayRef.current) clearInterval(autoplayRef.current);

    autoplayRef.current = setInterval(() => {
      if (!isPausedRef.current && emblaApi) {
        emblaApi.scrollNext();
      }
    }, SLIDE_DURATION);

    return () => {
      if (autoplayRef.current) clearInterval(autoplayRef.current);
    };
  }, [emblaApi, total]);

  // Pause/resume on mouse enter/leave
  const handleMouseEnter = useCallback(() => {
    isPausedRef.current = true;
  }, []);

  const handleMouseLeave = useCallback(() => {
    isPausedRef.current = false;
  }, []);

  // Progress bar — syncs with 7s slide duration
  useEffect(() => {
    if (total === 0) return;
    if (progressRef.current) clearInterval(progressRef.current);
    setProgress(0);
    const tickInterval = 70; // ms per tick
    progressRef.current = setInterval(() => {
      if (!isPausedRef.current) {
        setProgress((p) => (p >= 100 ? 0 : p + (100 * tickInterval) / SLIDE_DURATION));
      }
    }, tickInterval);
    return () => { if (progressRef.current) clearInterval(progressRef.current); };
  }, [selectedIndex, total]);

  // Auto-cycle images within each slide every 2.5 seconds
  useEffect(() => {
    if (carouselSlides.length === 0) return;
    const interval = setInterval(() => {
      setActiveImageIndex((prev) => {
        const next = { ...prev };
        carouselSlides.forEach((slide, i) => {
          const max = slide.productImages.length;
          if (max > 1) {
            next[i] = ((prev[i] || 0) + 1) % max;
          }
        });
        return next;
      });
    }, IMAGE_CYCLE_INTERVAL);
    return () => clearInterval(interval);
  }, [carouselSlides.length]);

  // Force videos to play when slide becomes active
  useEffect(() => {
    videoRefs.current.forEach((video, idx) => {
      if (idx === selectedIndex) {
        video.play().catch(() => {
          // Autoplay may be blocked — try muted
          video.muted = true;
          video.play().catch(() => {});
        });
      }
    });
  }, [selectedIndex]);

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

  // Get the current cycling image index for a slide
  const getActiveImg = (slideIndex: number): number => activeImageIndex[slideIndex] || 0;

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
    <div
      className="w-full relative overflow-hidden bg-background"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      {/* Progress bar at top */}
      <div className="absolute top-0 left-0 right-0 h-[3px] bg-border z-20">
        <div
          className="h-full transition-all duration-75 ease-linear"
          style={{ width: `${progress}%`, backgroundColor: '#E05A47' }}
        />
      </div>

      {/* Main carousel */}
      <div className="overflow-hidden" ref={emblaRef}>
        <div className="flex">
          {carouselSlides.map((slide, index) => {
            const style = CATEGORY_STYLE[slide.cat] || DEFAULT_STYLE;
            const activeIdx = getActiveImg(index);
            const currentImg = slide.productImages[activeIdx] || slide.img;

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
                  className="block w-full bg-background"
                >
                  <div className={`max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-12 bg-gradient-to-r ${style.gradient}`}>
                    {/* MOBILE: Stack vertically (text → image) | DESKTOP: Side-by-side */}
                    <div className="flex flex-col sm:flex-row items-center min-h-[420px] sm:min-h-[460px] lg:min-h-[560px]">

                      {/* ===== LEFT COLUMN: Text content ===== */}
                      <div className="w-full sm:w-[40%] lg:w-[36%] py-6 sm:py-10 lg:py-14 pr-0 sm:pr-6 relative z-10">
                        <span
                          className="inline-block text-[9px] sm:text-[11px] font-bold uppercase tracking-[0.15em] sm:tracking-[0.2em] px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full mb-3 sm:mb-6"
                          style={{
                            backgroundColor: `${style.ctaColor}15`,
                            color: style.ctaColor,
                            border: `1px solid ${style.ctaColor}30`,
                          }}
                        >
                          {slide.badge}
                        </span>

                        <h2 className="text-[28px] sm:text-[42px] lg:text-[52px] xl:text-[58px] font-extrabold text-foreground leading-[1.05] mb-3 sm:mb-5">
                          {slide.title}
                        </h2>

                        <p className="text-sm sm:text-lg text-foreground/80 mb-1 sm:mb-1.5">
                          <span className="text-muted-foreground text-xs sm:text-base">Dès </span>
                          <span className="font-bold text-lg sm:text-2xl text-foreground">{slide.minPrice} TND</span>
                        </p>
                        <p className="text-xs sm:text-sm text-muted-foreground mb-4 sm:mb-8">
                          {slide.productCount} {slide.productCount > 1 ? 'produits' : 'produit'} &bull; Livraison en Tunisie
                        </p>

                        <span
                          className="inline-flex items-center gap-2 px-5 sm:px-9 py-2 sm:py-3 text-xs sm:text-[15px] font-semibold text-white rounded-lg transition-all duration-200 hover:gap-3 shadow-lg hover:shadow-xl"
                          style={{ backgroundColor: style.ctaColor }}
                        >
                          {slide.ctaText}
                          <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                        </span>

                        {/* Image cycle indicators */}
                        {slide.productImages.length > 1 && (
                          <div className="flex items-center gap-1.5 mt-4 sm:mt-5">
                            {slide.productImages.slice(0, 6).map((_, i) => (
                              <div
                                key={i}
                                className="h-1 rounded-full transition-all duration-300"
                                style={{
                                  width: i === activeIdx ? '14px' : '5px',
                                  backgroundColor: i === activeIdx ? style.ctaColor : '#D1D5DB',
                                }}
                              />
                            ))}
                          </div>
                        )}
                      </div>

                      {/* ===== RIGHT COLUMN: Rotating images/videos ===== */}
                      {/* MOBILE: Compact featured image below text | DESKTOP: Full overlapping cards */}
                      <div className="w-full sm:w-[60%] lg:w-[64%] flex items-center justify-center relative py-2 sm:py-8">

                        {/* === MOBILE: Single featured image/video === */}
                        <div className="sm:hidden w-full flex items-center justify-center">
                          {slide.hasVideo ? (
                            /* Mobile video card */
                            <div className="relative w-[85%] aspect-[3/4] rounded-xl overflow-hidden shadow-xl bg-black">
                              <video
                                ref={(el) => { if (el) videoRefs.current.set(index, el); }}
                                src={slide.productVideos[0]}
                                muted
                                playsInline
                                loop
                                autoPlay
                                preload="auto"
                                className="w-full h-full object-cover"
                              />
                              <div className="absolute top-2 left-2 bg-black/60 backdrop-blur-sm text-white text-[9px] font-semibold px-2 py-0.5 rounded-md flex items-center gap-1">
                                <svg className="w-2.5 h-2.5" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
                                Vidéo
                              </div>
                            </div>
                          ) : (
                            /* Mobile image card — cycling */
                            <div className="relative w-[85%] aspect-[3/4] rounded-xl overflow-hidden shadow-xl bg-card border border-border">
                              <Image
                                key={`mobile-${currentImg}`}
                                src={optimizeCloudinaryUrl(currentImg, 400, { crop: 'fill', gravity: 'auto' })}
                                alt={`Impression 3D — ${slide.title}`}
                                fill
                                className="object-cover animate-crossfade"
                                sizes="85vw"
                                loading={index === 0 ? 'eager' : 'lazy'}
                                priority={index === 0}
                                unoptimized={isCloudinaryUrl(currentImg)}
                              />
                            </div>
                          )}
                        </div>

                        {/* === DESKTOP: Full overlapping card layout === */}
                        <div className="hidden sm:flex items-center justify-center relative w-full">

                          {/* VIDEO SLIDE: if category has a video, show it as the main element */}
                          {slide.hasVideo ? (
                            <div className="relative flex items-center justify-center w-full h-[400px] lg:h-[500px]">
                              {/* Background image cards (decorative, slightly visible) */}
                              {slide.productImages.length >= 2 && (
                                <div className="absolute left-[2%] sm:left-[5%] w-[200px] lg:w-[250px] h-[270px] lg:h-[330px] rounded-xl overflow-hidden shadow-lg transform -rotate-8 opacity-50 bg-card">
                                  <Image
                                    key={`bg-${activeIdx}`}
                                    src={optimizeCloudinaryUrl(slide.productImages[(activeIdx + 2) % slide.productImages.length], 400, { crop: 'fill', gravity: 'auto' })}
                                    alt=""
                                    fill
                                    className="object-cover animate-crossfade"
                                    sizes="220px"
                                    loading="lazy"
                                    unoptimized={isCloudinaryUrl(slide.productImages[(activeIdx + 2) % slide.productImages.length])}
                                  />
                                </div>
                              )}

                              {/* Main video card — center, large */}
                              <div className="absolute left-[15%] lg:left-[18%] w-[370px] lg:w-[450px] h-[390px] lg:h-[480px] rounded-2xl overflow-hidden shadow-2xl bg-black border-2 border-background z-10">
                                <video
                                  ref={(el) => { if (el) videoRefs.current.set(index, el); }}
                                  src={slide.productVideos[0]}
                                  muted
                                  playsInline
                                  loop
                                  autoPlay
                                  preload="auto"
                                  className="w-full h-full object-cover"
                                />
                                {/* Video badge */}
                                <div className="absolute top-3 left-3 bg-black/60 backdrop-blur-sm text-white text-[10px] font-semibold px-2.5 py-1 rounded-md flex items-center gap-1.5">
                                  <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
                                  Vidéo
                                </div>
                                {/* 7s timer ring */}
                                <div className="absolute bottom-3 right-3">
                                  <svg className="w-8 h-8 -rotate-90" viewBox="0 0 36 36">
                                    <circle cx="18" cy="18" r="15" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="2.5" />
                                    <circle cx="18" cy="18" r="15" fill="none" stroke="white" strokeWidth="2.5"
                                      strokeDasharray={`${progress * 0.94} 94`}
                                      strokeLinecap="round"
                                    />
                                  </svg>
                                </div>
                              </div>

                              {/* Right decorative image card */}
                              {slide.productImages.length >= 1 && (
                                <div className="absolute right-[2%] sm:right-[5%] w-[190px] lg:w-[230px] h-[260px] lg:h-[310px] rounded-xl overflow-hidden shadow-lg transform rotate-6 opacity-50 bg-card">
                                  <Image
                                    key={`right-${activeIdx}`}
                                    src={optimizeCloudinaryUrl(slide.productImages[(activeIdx + 1) % slide.productImages.length], 400, { crop: 'fill', gravity: 'auto' })}
                                    alt=""
                                    fill
                                    className="object-cover animate-crossfade"
                                    sizes="200px"
                                    loading="lazy"
                                    unoptimized={isCloudinaryUrl(slide.productImages[(activeIdx + 1) % slide.productImages.length])}
                                  />
                                </div>
                              )}
                            </div>
                          ) : (
                            /* IMAGE SLIDE: rotating/cycling images — Bookworm overlapping style */
                            <div className="relative flex items-center justify-center w-full h-[400px] lg:h-[500px]">
                              {/* Back card — 3rd image (or current+2 cycling) */}
                              {slide.productImages.length >= 3 && (
                                <div className="absolute left-[8%] w-[240px] lg:w-[280px] h-[310px] lg:h-[360px] rounded-xl overflow-hidden shadow-lg transform -rotate-6 opacity-80 bg-card">
                                  <Image
                                    key={`back-${(activeIdx + 2) % slide.productImages.length}`}
                                    src={optimizeCloudinaryUrl(slide.productImages[(activeIdx + 2) % slide.productImages.length], 400, { crop: 'fill', gravity: 'auto' })}
                                    alt=""
                                    fill
                                    className="object-cover animate-crossfade"
                                    sizes="240px"
                                    loading="lazy"
                                    unoptimized={isCloudinaryUrl(slide.productImages[(activeIdx + 2) % slide.productImages.length])}
                                  />
                                </div>
                              )}

                              {/* Middle card — next image in cycle */}
                              {slide.productImages.length >= 2 && (
                                <div className="absolute left-[22%] w-[260px] lg:w-[310px] h-[340px] lg:h-[400px] rounded-xl overflow-hidden shadow-xl transform -rotate-2 opacity-90 bg-card">
                                  <Image
                                    key={`mid-${(activeIdx + 1) % slide.productImages.length}`}
                                    src={optimizeCloudinaryUrl(slide.productImages[(activeIdx + 1) % slide.productImages.length], 400, { crop: 'fill', gravity: 'auto' })}
                                    alt=""
                                    fill
                                    className="object-cover animate-crossfade"
                                    sizes="260px"
                                    loading="lazy"
                                    unoptimized={isCloudinaryUrl(slide.productImages[(activeIdx + 1) % slide.productImages.length])}
                                  />
                                </div>
                              )}

                              {/* Center card — current active image (largest, front) with smooth transition */}
                              <div className="absolute left-[33%] w-[290px] lg:w-[350px] h-[370px] lg:h-[440px] rounded-xl overflow-hidden shadow-2xl transform rotate-1 bg-card border-2 border-background">
                                <Image
                                  key={`center-${currentImg}`}
                                  src={optimizeCloudinaryUrl(currentImg, 500, { crop: 'fill', gravity: 'auto' })}
                                  alt={`Impression 3D — ${slide.title}`}
                                  fill
                                  className="object-cover animate-crossfade"
                                  sizes="300px"
                                  loading={index === 0 ? 'eager' : 'lazy'}
                                  priority={index === 0}
                                  unoptimized={isCloudinaryUrl(currentImg)}
                                />
                              </div>

                              {/* Right card — 4th image in cycle */}
                              {slide.productImages.length >= 4 && (
                                <div className="absolute right-[8%] w-[230px] lg:w-[270px] h-[300px] lg:h-[350px] rounded-xl overflow-hidden shadow-lg transform rotate-4 opacity-80 bg-card">
                                  <Image
                                    key={`r4-${(activeIdx + 3) % slide.productImages.length}`}
                                    src={optimizeCloudinaryUrl(slide.productImages[(activeIdx + 3) % slide.productImages.length], 400, { crop: 'fill', gravity: 'auto' })}
                                    alt=""
                                    fill
                                    className="object-cover animate-crossfade"
                                    sizes="230px"
                                    loading="lazy"
                                    unoptimized={isCloudinaryUrl(slide.productImages[(activeIdx + 3) % slide.productImages.length])}
                                  />
                                </div>
                              )}

                              {/* Far right edge — 5th image hint */}
                              {slide.productImages.length >= 5 && (
                                <div className="absolute right-0 w-[150px] lg:w-[190px] h-[260px] lg:h-[300px] rounded-r-none rounded-l-xl overflow-hidden shadow-md transform rotate-6 opacity-60 bg-card">
                                  <Image
                                    key={`r5-${(activeIdx + 4) % slide.productImages.length}`}
                                    src={optimizeCloudinaryUrl(slide.productImages[(activeIdx + 4) % slide.productImages.length], 300, { crop: 'fill', gravity: 'auto' })}
                                    alt=""
                                    fill
                                    className="object-cover animate-crossfade"
                                    sizes="150px"
                                    loading="lazy"
                                    unoptimized={isCloudinaryUrl(slide.productImages[(activeIdx + 4) % slide.productImages.length])}
                                  />
                                </div>
                              )}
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

        {/* Left arrow */}
        <button
          onClick={scrollPrev}
          className="absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-background/90 hover:bg-card shadow-md border border-border flex items-center justify-center text-muted-foreground hover:text-foreground transition-all duration-200 backdrop-blur-sm"
          aria-label={t('general.previous')}
        >
          <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
        </button>

        {/* Right arrow */}
        <button
          onClick={scrollNext}
          className="absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 z-10 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-background/90 hover:bg-card shadow-md border border-border flex items-center justify-center text-muted-foreground hover:text-foreground transition-all duration-200 backdrop-blur-sm"
          aria-label={t('general.next')}
        >
          <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
        </button>
      </div>

      {/* Pagination dots */}
      <div className="flex items-center justify-center gap-2.5 py-4 sm:py-5 bg-background">
        {carouselSlides.map((_, i) => (
          <button
            key={i}
            onClick={() => emblaApi?.scrollTo(i)}
            className={`transition-all duration-300 rounded-full ${
              i === selectedIndex
                ? 'w-8 h-2.5 bg-thunder-accent'
                : 'w-2.5 h-2.5 bg-border hover:bg-muted-foreground'
            }`}
            aria-label={`Diapositive ${i + 1}`}
          />
        ))}
      </div>
    </div>
  );
}
