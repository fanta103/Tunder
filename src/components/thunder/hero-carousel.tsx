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
  const [progress, setProgress] = useState(0);
  const isPausedRef = useRef(false);
  const videoRefs = useRef<Map<number, HTMLVideoElement>>(new Map());

  // Per-slide image cycling state
  const [activeImageIndex, setActiveImageIndex] = useState<Record<number, number>>({});
  // Side images cycle at a different rate
  const [sideImageIndex, setSideImageIndex] = useState<Record<number, number>>({});

  // Build carousel slides from categories — EXCLUDE "Speciale" to avoid duplicate with PackSpeciale section
  const carouselSlides = useMemo<CarouselSlide[]>(() => {
    if (products.length === 0 || categories.length === 0) return [];

    const categoryProducts = new Map<string, typeof products>();
    products.forEach((p) => {
      const list = categoryProducts.get(p.cat) || [];
      list.push(p);
      categoryProducts.set(p.cat, list);
    });

    return categories
      .filter((c) => c.id !== 'all' && c.id !== 'Speciale' && categoryProducts.has(c.id))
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

  // Embla carousel with autoplay plugin ONLY (removed dual autoplay)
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

  // REMOVED: Manual auto-advance interval (was causing dual autoplay with plugin)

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

  // Auto-cycle CENTER images within each slide every 2.5 seconds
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

  // Auto-cycle SIDE images at a DIFFERENT rate (1.8s) so they feel independent
  useEffect(() => {
    if (carouselSlides.length === 0) return;
    const interval = setInterval(() => {
      setSideImageIndex((prev) => {
        const next = { ...prev };
        carouselSlides.forEach((slide, i) => {
          const max = slide.productImages.length;
          if (max > 1) {
            next[i] = ((prev[i] || 0) + 1) % max;
          }
        });
        return next;
      });
    }, 1800);
    return () => clearInterval(interval);
  }, [carouselSlides.length]);

  // Video management: only play the active slide's video, pause all others
  useEffect(() => {
    videoRefs.current.forEach((video, idx) => {
      if (idx === selectedIndex) {
        // Active slide: ensure video plays
        const tryPlay = () => {
          // Ensure muted for autoplay policy
          if (!video.muted) video.muted = true;
          video.play().catch(() => {
            // If play failed, video may not be ready — wait for canplay
            const onReady = () => {
              video.play().catch(() => {});
              video.removeEventListener('canplay', onReady);
              video.removeEventListener('loadeddata', onReady);
            };
            video.addEventListener('canplay', onReady);
            video.addEventListener('loadeddata', onReady);
            // Force load if not already loading
            if (video.readyState < 2) {
              video.load();
            }
          });
        };

        if (video.readyState >= 3) {
          // Already have enough data — play immediately
          tryPlay();
        } else {
          // Not ready — load first, then play when ready
          video.load();
          const onReady = () => {
            tryPlay();
            video.removeEventListener('canplay', onReady);
            video.removeEventListener('loadeddata', onReady);
          };
          video.addEventListener('canplay', onReady);
          video.addEventListener('loadeddata', onReady);
        }
      } else {
        // Inactive slide: pause and reset
        video.pause();
        video.currentTime = 0;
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
  const getSideImg = (slideIndex: number): number => sideImageIndex[slideIndex] || 0;

  // Get 3 unique rotating image indices for a slide (no duplicates!)
  const getRotatingIndices = (slideIndex: number, total: number): [number, number, number] => {
    if (total <= 1) return [0, 0, 0];
    if (total === 2) {
      // With 2 images, alternate: one shows img0, others show img1 (never same)
      const base = (sideImageIndex[slideIndex] || 0) % 2;
      const other = (base + 1) % 2;
      // Rotate which image is center vs sides
      if (base === 0) return [1, 0, 1]; // sides=img1, center=img0
      return [0, 1, 0]; // sides=img0, center=img1
    }
    const base = sideImageIndex[slideIndex] || 0;
    const i1 = base % total;
    const i2 = (base + 1) % total;
    const i3 = (base + 2) % total;
    return [i1, i2, i3];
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
            const sideIdx = getSideImg(index);
            const currentImg = slide.productImages[activeIdx] || slide.img;
            const isActive = index === selectedIndex;
            // 3 unique rotating image indices (no duplicate images)
            const [ri1, ri2, ri3] = getRotatingIndices(index, slide.productImages.length);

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

                    {slide.hasVideo ? (
                      /* ======================= */
                      /* VIDEO SLIDE LAYOUT      */
                      /* Video LEFT + Images RIGHT */
                      /* ======================= */
                      <div className="flex flex-col sm:flex-row items-center min-h-[420px] sm:min-h-[460px] lg:min-h-[560px]">

                        {/* === LEFT: Video with text overlay === */}
                        <div className="w-full sm:w-[50%] lg:w-[48%] flex items-center justify-center relative py-2 sm:py-6">
                          {/* MOBILE: Video + overlay text */}
                          <div className="sm:hidden w-full flex flex-col items-center">
                            <div className="relative w-[90%] aspect-[3/4] rounded-xl overflow-hidden shadow-xl bg-black">
                              <video
                                ref={(el) => { if (el) videoRefs.current.set(index, el); }}
                                src={slide.productVideos[0]}
                                muted
                                playsInline
                                loop
                                preload="metadata"
                                className="w-full h-full object-cover"
                              />
                              {/* Text overlay on mobile video */}
                              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-4">
                                <span className="inline-block text-[8px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full mb-1.5" style={{ backgroundColor: `${style.ctaColor}40`, color: '#fff', border: `1px solid ${style.ctaColor}60` }}>
                                  {slide.badge}
                                </span>
                                <h2 className="text-xl font-extrabold text-white leading-tight mb-1">{slide.title}</h2>
                                <div className="flex items-center gap-2">
                                  <span className="text-white/70 text-[10px]">Dès</span>
                                  <span className="font-bold text-base text-white">{slide.minPrice} TND</span>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* DESKTOP: Video with text overlay on left side */}
                          <div className="hidden sm:block relative w-full h-[400px] lg:h-[500px] rounded-2xl overflow-hidden shadow-2xl bg-black">
                            <video
                              ref={(el) => { if (el) videoRefs.current.set(index, el); }}
                              src={slide.productVideos[0]}
                              muted
                              playsInline
                              loop
                              preload="metadata"
                              className="w-full h-full object-cover"
                            />
                            {/* Video badge */}
                            <div className="absolute top-3 left-3 bg-black/60 backdrop-blur-sm text-white text-[10px] font-semibold px-2.5 py-1 rounded-md flex items-center gap-1.5 z-10">
                              <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
                              Vidéo
                            </div>
                            {/* Text overlay at bottom of video */}
                            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-5 lg:p-7">
                              <span
                                className="inline-block text-[9px] sm:text-[11px] font-bold uppercase tracking-[0.15em] sm:tracking-[0.2em] px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full mb-2 sm:mb-3"
                                style={{
                                  backgroundColor: `${style.ctaColor}30`,
                                  color: '#fff',
                                  border: `1px solid ${style.ctaColor}50`,
                                }}
                              >
                                {slide.badge}
                              </span>
                              <h2 className="text-[24px] sm:text-[36px] lg:text-[44px] font-extrabold text-white leading-[1.05] mb-2">
                                {slide.title}
                              </h2>
                              <div className="flex items-center gap-3 mb-3">
                                <p className="text-sm sm:text-lg">
                                  <span className="text-white/70 text-xs sm:text-base">Dès </span>
                                  <span className="font-bold text-lg sm:text-2xl text-white">{slide.minPrice} TND</span>
                                </p>
                                <p className="text-xs text-white/60">
                                  {slide.productCount} {slide.productCount > 1 ? 'produits' : 'produit'}
                                </p>
                              </div>
                              <span
                                className="inline-flex items-center gap-2 px-5 sm:px-7 py-2 sm:py-2.5 text-xs sm:text-[14px] font-semibold text-white rounded-lg transition-all duration-200 hover:gap-3 shadow-lg"
                                style={{ backgroundColor: style.ctaColor }}
                              >
                                {slide.ctaText}
                                <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
                              </span>
                            </div>
                            {/* Progress timer ring */}
                            <div className="absolute top-3 right-3 z-10">
                              <svg className="w-8 h-8 -rotate-90" viewBox="0 0 36 36">
                                <circle cx="18" cy="18" r="15" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="2.5" />
                                <circle cx="18" cy="18" r="15" fill="none" stroke="white" strokeWidth="2.5"
                                  strokeDasharray={`${progress * 0.94} 94`}
                                  strokeLinecap="round"
                                />
                              </svg>
                            </div>
                          </div>
                        </div>

                        {/* === RIGHT: Rotating images === */}
                        <div className="w-full sm:w-[50%] lg:w-[52%] flex items-center justify-center relative py-2 sm:py-6 sm:pl-8 lg:pl-10">
                          {/* MOBILE: 2 rotating images side by side */}
                          <div className="sm:hidden flex items-center justify-center gap-2 w-full px-2">
                            {slide.productImages.length >= 1 && (
                              <div className="relative w-[47%] aspect-[3/4] rounded-xl overflow-hidden shadow-lg bg-card animate-float-left">
                                <Image
                                  key={`vm1-${ri1}-${slide.productImages[ri1]}`}
                                  src={optimizeCloudinaryUrl(slide.productImages[ri1], 300, { crop: 'fill', gravity: 'auto' })}
                                  alt=""
                                  fill
                                  className="object-cover animate-crossfade"
                                  sizes="45vw"
                                  loading="lazy"
                                  unoptimized={isCloudinaryUrl(slide.productImages[ri1])}
                                />
                              </div>
                            )}
                            {slide.productImages.length >= 2 && (
                              <div className="relative w-[47%] aspect-[3/4] rounded-xl overflow-hidden shadow-lg bg-card animate-float-right">
                                <Image
                                  key={`vm2-${ri2}-${slide.productImages[ri2]}`}
                                  src={optimizeCloudinaryUrl(slide.productImages[ri2], 300, { crop: 'fill', gravity: 'auto' })}
                                  alt=""
                                  fill
                                  className="object-cover animate-crossfade"
                                  sizes="45vw"
                                  loading="lazy"
                                  unoptimized={isCloudinaryUrl(slide.productImages[ri2])}
                                />
                              </div>
                            )}
                          </div>

                          {/* DESKTOP: Stacked rotating images — 3 cards */}
                          <div className="hidden sm:flex items-center justify-center relative w-full h-[400px] lg:h-[500px]">
                            {/* Back card — top-left, slightly offset */}
                            {slide.productImages.length >= 3 && (
                              <div className="absolute left-[2%] top-[5%] w-[200px] lg:w-[250px] h-[260px] lg:h-[320px] rounded-xl overflow-hidden shadow-lg bg-card animate-float-left">
                                <Image
                                  key={`vr1-${ri1}-${slide.productImages[ri1]}`}
                                  src={optimizeCloudinaryUrl(slide.productImages[ri1], 400, { crop: 'fill', gravity: 'auto' })}
                                  alt=""
                                  fill
                                  className="object-cover animate-crossfade"
                                  sizes="220px"
                                  loading="lazy"
                                  unoptimized={isCloudinaryUrl(slide.productImages[ri1])}
                                />
                              </div>
                            )}

                            {/* Center card — main, largest */}
                            <div className="relative z-10 w-[260px] lg:w-[320px] h-[340px] lg:h-[420px] rounded-xl overflow-hidden shadow-2xl bg-card border-2 border-background">
                              <Image
                                key={`vc-${ri2}-${slide.productImages[ri2]}`}
                                src={optimizeCloudinaryUrl(slide.productImages[ri2], 500, { crop: 'fill', gravity: 'auto' })}
                                alt={`Impression 3D — ${slide.title}`}
                                fill
                                className="object-cover animate-crossfade"
                                sizes="320px"
                                loading={index === 0 ? 'eager' : 'lazy'}
                                priority={index === 0}
                                unoptimized={isCloudinaryUrl(slide.productImages[ri2])}
                              />
                            </div>

                            {/* Front card — bottom-right, slightly offset */}
                            {slide.productImages.length >= 2 && (
                              <div className="absolute right-[2%] bottom-[5%] w-[200px] lg:w-[250px] h-[260px] lg:h-[320px] rounded-xl overflow-hidden shadow-lg bg-card animate-float-right">
                                <Image
                                  key={`vr2-${ri3}-${slide.productImages[ri3]}`}
                                  src={optimizeCloudinaryUrl(slide.productImages[ri3], 400, { crop: 'fill', gravity: 'auto' })}
                                  alt=""
                                  fill
                                  className="object-cover animate-crossfade"
                                  sizes="220px"
                                  loading="lazy"
                                  unoptimized={isCloudinaryUrl(slide.productImages[ri3])}
                                />
                              </div>
                            )}

                            {/* Image cycle indicators */}
                            {slide.productImages.length > 1 && (
                              <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1.5">
                                {slide.productImages.slice(0, 6).map((_, i) => (
                                  <div
                                    key={i}
                                    className="h-1 rounded-full transition-all duration-300"
                                    style={{
                                      width: i === ri2 ? '10px' : '4px',
                                      backgroundColor: i === ri2 ? style.ctaColor : '#D1D5DB',
                                    }}
                                  />
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    ) : (
                      /* ======================= */
                      /* IMAGE-ONLY SLIDE LAYOUT  */
                      /* Text LEFT + Images RIGHT */
                      /* ======================= */
                      <div className="flex flex-col sm:flex-row items-center min-h-[420px] sm:min-h-[460px] lg:min-h-[560px]">

                        {/* LEFT: Text content */}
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

                        {/* RIGHT: Rotating images */}
                        <div className="w-full sm:w-[60%] lg:w-[64%] flex items-center justify-center relative py-2 sm:py-8">

                          {/* MOBILE: Single featured image */}
                          <div className="sm:hidden w-full flex items-center justify-center">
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
                          </div>

                          {/* DESKTOP: Center image 100% + rotating side images */}
                          <div className="hidden sm:flex items-center justify-center relative w-full h-[400px] lg:h-[500px]">

                            {/* Left rotating image — small, partially visible */}
                            {slide.productImages.length >= 2 && (
                              <div className="absolute left-0 w-[140px] lg:w-[180px] h-[280px] lg:h-[350px] rounded-l-none rounded-r-xl overflow-hidden shadow-lg bg-card animate-float-left">
                                <Image
                                  key={`ileft-${ri1}-${slide.productImages[ri1]}`}
                                  src={optimizeCloudinaryUrl(slide.productImages[ri1], 300, { crop: 'fill', gravity: 'auto' })}
                                  alt=""
                                  fill
                                  className="object-cover animate-crossfade"
                                  sizes="160px"
                                  loading="lazy"
                                  unoptimized={isCloudinaryUrl(slide.productImages[ri1])}
                                />
                              </div>
                            )}

                            {/* CENTER image — 100% visible, main focus */}
                            <div className="relative z-10 w-[300px] lg:w-[370px] h-[380px] lg:h-[460px] rounded-xl overflow-hidden shadow-2xl bg-card border-2 border-background">
                              <Image
                                key={`center-${ri2}-${slide.productImages[ri2]}`}
                                src={optimizeCloudinaryUrl(slide.productImages[ri2], 600, { crop: 'fill', gravity: 'auto' })}
                                alt={`Impression 3D — ${slide.title}`}
                                fill
                                className="object-cover animate-crossfade"
                                sizes="370px"
                                loading={index === 0 ? 'eager' : 'lazy'}
                                priority={index === 0}
                                unoptimized={isCloudinaryUrl(slide.productImages[ri2])}
                              />
                            </div>

                            {/* Right rotating image — small, partially visible */}
                            {slide.productImages.length >= 2 && (
                              <div className="absolute right-0 w-[140px] lg:w-[180px] h-[280px] lg:h-[350px] rounded-l-xl rounded-r-none overflow-hidden shadow-lg bg-card animate-float-right">
                                <Image
                                  key={`iright-${ri3}-${slide.productImages[ri3]}`}
                                  src={optimizeCloudinaryUrl(slide.productImages[ri3], 300, { crop: 'fill', gravity: 'auto' })}
                                  alt=""
                                  fill
                                  className="object-cover animate-crossfade"
                                  sizes="160px"
                                  loading="lazy"
                                  unoptimized={isCloudinaryUrl(slide.productImages[ri3])}
                                />
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    )}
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
