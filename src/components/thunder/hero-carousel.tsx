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
import { optimizeCloudinaryUrl, isCloudinaryUrl, optimizeCloudinaryVideoUrl, getVideoPosterUrl } from '@/lib/cloudinary';
import { getCategorySEOById } from '@/lib/category-seo';
import type { ProductWithRelations } from '@/lib/use-data';

interface CategorySlide {
  catId: string;
  catName: string;
  catHref: string;
  productCount: number;
  badgeKey: string;
  ctaColor: string;
  gradient: string;
  minPrice: number;
  hasVideo: boolean;
  productVideos: string[];
  productImages: { id: number; img: string; name: string; nameAr: string | null; price: number; slug: string }[];
}

interface HeroCarouselProps {
  onCategoryClick: () => void;
}

const CATEGORY_STYLE: Record<string, {
  badgeKey: string;
  ctaColor: string;
  gradient: string;
}> = {
  keychain: { badgeKey: 'badge.keychain', ctaColor: '#E05A47', gradient: 'from-rose-500/5 via-transparent to-orange-400/5' },
  homedecor: { badgeKey: 'badge.homedecor', ctaColor: '#0D9488', gradient: 'from-teal-500/5 via-transparent to-emerald-400/5' },
  gadgets: { badgeKey: 'badge.gadgets', ctaColor: '#E05A47', gradient: 'from-red-500/5 via-transparent to-orange-400/5' },
  // custom3d removed from hero carousel — replaced by Speciale (Éditions Spéciales)
  Anime: { badgeKey: 'badge.anime', ctaColor: '#C026D3', gradient: 'from-fuchsia-500/5 via-transparent to-purple-400/5' },
  cupholder: { badgeKey: 'badge.cupholder', ctaColor: '#E05A47', gradient: 'from-red-500/5 via-transparent to-orange-400/5' },
  mobile: { badgeKey: 'badge.mobile', ctaColor: '#C8962E', gradient: 'from-amber-500/5 via-transparent to-yellow-400/5' },
  Speciale: { badgeKey: 'badge.speciale', ctaColor: '#F43F5E', gradient: 'from-pink-500/5 via-transparent to-rose-400/5' },
};

const DEFAULT_STYLE = { badgeKey: 'badge.default', ctaColor: '#E05A47', gradient: 'from-rose-500/5 via-transparent to-orange-400/5' };

const SLIDE_DURATION = 7000;
const PRODUCT_CYCLE_INTERVAL = 2500;

export function HeroCarousel({ onCategoryClick }: HeroCarouselProps) {
  const { categories, products, isProductsLoading } = useSiteData();
  const { setSelectedCategory } = useStore();
  const { t, dir } = useI18n();
  const tDb = useTDb();
  const isRTL = dir === 'rtl';
  const [selectedIndex, setSelectedIndex] = useState(0);
  const progressRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const [progress, setProgress] = useState(0);
  const isPausedRef = useRef(false);
  const heroSectionRef = useRef<HTMLElement>(null);
  const [isOutOfView, setIsOutOfView] = useState(false);
  // Separate video refs for mobile and desktop
  const mobileVideoRefs = useRef<Map<number, HTMLVideoElement>>(new Map());
  const desktopVideoRefs = useRef<Map<number, HTMLVideoElement>>(new Map());
  // Per-position rotation: each of the 3 image slots tracks its own index independently
  // Key: `${slideIndex}-${slotIndex}` e.g. "0-0", "0-1", "0-2"
  const [slotIndices, setSlotIndices] = useState<Record<string, number>>({});
  const [activeSlot, setActiveSlot] = useState(0); // which slot (0,1,2) is currently rotating

  // Build category slides with videos + one image per product
  const carouselSlides = useMemo<CategorySlide[]>(() => {
    if (products.length === 0 || categories.length === 0) return [];

    const catMap = new Map(categories.map(c => [c.id, c]));
    const categoryProducts = new Map<string, ProductWithRelations[]>();
    products.forEach((p) => {
      if (p.cat === 'custom3d') return;
      const list = categoryProducts.get(p.cat) || [];
      list.push(p);
      categoryProducts.set(p.cat, list);
    });

    return categories
      .filter((c) => c.id !== 'all' && c.id !== 'custom3d' && categoryProducts.has(c.id))
      .map((cat) => {
        const catProds = categoryProducts.get(cat.id) || [];
        const style = CATEGORY_STYLE[cat.id] || DEFAULT_STYLE;
        const seo = getCategorySEOById(cat.id);
        const minPrice = catProds.reduce((min, p) => Math.min(min, p.price), Infinity);

        // Collect videos from product media (unique)
        const seenUrls = new Set<string>();
        const uniqueVideos: string[] = [];
        for (const p of catProds) {
          // Check media array
          if (p.media && p.media.length > 0) {
            for (const m of p.media) {
              if (m.type === 'video' && m.url && !seenUrls.has(m.url)) {
                seenUrls.add(m.url);
                uniqueVideos.push(m.url);
              }
            }
          }
          if (uniqueVideos.length >= 2) break;
        }

        // Each product = ONE image (its main img)
        const productImages = catProds
          .filter(p => p.stock > 0)
          .map(p => ({
            id: p.id,
            img: p.img,
            name: p.name,
            nameAr: p.nameAr,
            price: p.price,
            slug: p.slug,
          }));

        return {
          catId: cat.id,
          catName: tDb(cat, 'name'),
          catHref: seo ? `/categories/${seo.slug}` : `/?cat=${cat.id}`,
          productCount: catProds.length,
          badgeKey: style.badgeKey,
          ctaColor: style.ctaColor,
          gradient: style.gradient,
          minPrice: minPrice === Infinity ? 8 : minPrice,
          hasVideo: uniqueVideos.length > 0,
          productVideos: uniqueVideos.slice(0, 2).map(v => optimizeCloudinaryVideoUrl(v)),
          productImages,
        };
      });
  }, [categories, products, tDb]);

  const total = carouselSlides.length;

  // Embla carousel
  const [emblaRef, emblaApi] = useEmblaCarousel(
    { loop: true, skipSnaps: false, direction: isRTL ? 'rtl' : 'ltr' },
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

  const handleMouseEnter = useCallback(() => { isPausedRef.current = true; }, []);
  const handleMouseLeave = useCallback(() => { isPausedRef.current = false; }, []);

  // Progress bar
  useEffect(() => {
    if (total === 0) return;
    if (progressRef.current) clearInterval(progressRef.current);
    setProgress(0);
    const tickInterval = 70;
    progressRef.current = setInterval(() => {
      if (!isPausedRef.current) {
        setProgress((p) => (p >= 100 ? 0 : p + (100 * tickInterval) / SLIDE_DURATION));
      }
    }, tickInterval);
    return () => { if (progressRef.current) clearInterval(progressRef.current); };
  }, [selectedIndex, total]);

  // Auto-rotate each image slot individually, one at a time
  useEffect(() => {
    if (carouselSlides.length === 0) return;
    const interval = setInterval(() => {
      if (isPausedRef.current) return;
      setActiveSlot((prev) => (prev + 1) % 3); // cycle through slots 0→1→2→0
      setSlotIndices((prev) => {
        const next = { ...prev };
        carouselSlides.forEach((slide, slideIdx) => {
          if (slide.productImages.length <= 1) return;
          for (let slot = 0; slot < 3; slot++) {
            const key = `${slideIdx}-${slot}`;
            // Only advance the slot that is currently active
            if (slot === ((activeSlot + 1) % 3)) {
              next[key] = ((prev[key] || slot) + 1) % slide.productImages.length;
            }
          }
        });
        return next;
      });
    }, PRODUCT_CYCLE_INTERVAL);
    return () => clearInterval(interval);
  }, [carouselSlides.length, activeSlot]);



  // Video management: play active slide's video, pause others
  // Use both mobile and desktop ref maps
  useEffect(() => {
    const allVideos = new Map<number, HTMLVideoElement[]>();
    mobileVideoRefs.current.forEach((video, idx) => {
      const list = allVideos.get(idx) || [];
      list.push(video);
      allVideos.set(idx, list);
    });
    desktopVideoRefs.current.forEach((video, idx) => {
      const list = allVideos.get(idx) || [];
      list.push(video);
      allVideos.set(idx, list);
    });

    allVideos.forEach((videos, idx) => {
      videos.forEach((video) => {
        if (idx === selectedIndex && !isOutOfView) {
          // Only play visible videos (check if element is displayed AND section is in view)
          const isHidden = video.offsetParent === null;
          if (isHidden) {
            video.pause();
            return;
          }
          if (!video.muted) video.muted = true;
          const tryPlay = () => { video.play().catch(() => {}); };
          if (video.readyState >= 2) {
            // HAVE_CURRENT_DATA — enough to start playing
            tryPlay();
          } else {
            // Listen for canplay — don't call .load() as it restarts buffering from scratch
            video.addEventListener('canplay', tryPlay, { once: true });
          }
        } else {
          video.pause();
          // Only reset non-adjacent slides to save memory
          const nextIdx = (selectedIndex + 1) % total;
          if (idx !== nextIdx) {
            video.currentTime = 0;
          }
        }
      });
    });

    // Start buffering next slide's video so it's ready when the carousel advances
    const nextSlideIdx = (selectedIndex + 1) % total;
    const nextVideos = allVideos.get(nextSlideIdx) || [];
    nextVideos.forEach(v => { v.preload = 'auto'; });
  }, [selectedIndex, total, isOutOfView]);

  // Pause all videos when hero section scrolls out of view
  useEffect(() => {
    const el = heroSectionRef.current;
    if (!el) return;
    
    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsOutOfView(!entry.isIntersecting);
      },
      { threshold: 0 }
    );
    
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const scrollPrev = useCallback(() => emblaApi?.scrollPrev(), [emblaApi]);
  const scrollNext = useCallback(() => emblaApi?.scrollNext(), [emblaApi]);

  const handleSlideClick = (catId: string) => {
    setSelectedCategory(catId);
    onCategoryClick();
  };

  // Get the product image for a specific slot in a slide (each slot rotates independently)
  // Ensures no duplicate products across the 3 slots
  const getSlotProduct = (slideIndex: number, slotIndex: number): CategorySlide['productImages'][number] | null => {
    const slide = carouselSlides[slideIndex];
    if (!slide || slide.productImages.length === 0) return null;
    if (slotIndex >= 3) return null;

    const key = `${slideIndex}-${slotIndex}`;
    const rawIndex = slotIndices[key] ?? slotIndex; // default: slot 0→product 0, slot 1→product 1, etc.
    const productIndex = rawIndex % slide.productImages.length;

    // Check if this product is already used by a previous slot — if so, pick the next available
    const usedIds = new Set<number>();
    for (let prev = 0; prev < slotIndex; prev++) {
      const prevProduct = getSlotProductDirect(slideIndex, prev);
      if (prevProduct) usedIds.add(prevProduct.id);
    }

    // Find the next product not already used
    let idx = productIndex;
    for (let attempt = 0; attempt < slide.productImages.length; attempt++) {
      const candidate = slide.productImages[idx % slide.productImages.length];
      if (!usedIds.has(candidate.id)) return candidate;
      idx++;
    }
    // Fallback: return whatever is at the index
    return slide.productImages[productIndex];
  };

  // Direct lookup without dedup (used by getSlotProduct to check previous slots)
  const getSlotProductDirect = (slideIndex: number, slotIndex: number): CategorySlide['productImages'][number] | null => {
    const slide = carouselSlides[slideIndex];
    if (!slide || slide.productImages.length === 0) return null;
    if (slotIndex >= 3) return null;
    const key = `${slideIndex}-${slotIndex}`;
    const rawIndex = slotIndices[key] ?? slotIndex;
    return slide.productImages[rawIndex % slide.productImages.length];
  };

  // Get all 3 visible products for a slide (for backward compat with mobile views)
  const getVisibleProducts = (slideIndex: number): CategorySlide['productImages'] => {
    const result: CategorySlide['productImages'] = [];
    for (let i = 0; i < 3; i++) {
      const p = getSlotProduct(slideIndex, i);
      if (p) result.push(p);
    }
    return result;
  };

  const getProductName = (p: { name: string; nameAr: string | null }): string => {
    if (isRTL && p.nameAr && p.nameAr.trim()) return p.nameAr;
    return p.name;
  };

  if (isProductsLoading) {
    return (
      <div className="w-full bg-background">
        <div className="relative w-full overflow-hidden h-[300px] sm:h-[380px] lg:h-[440px]">
          <Skeleton className="absolute inset-0" />
        </div>
      </div>
    );
  }

  if (total === 0) return null;

  return (
    <div
      ref={heroSectionRef}
      className="w-full relative overflow-hidden bg-background"
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      dir={dir}
    >
      {/* Progress bar */}
      <div className="absolute top-0 left-0 right-0 h-[3px] bg-border z-20">
        <div
          className="h-full transition-all duration-75 ease-linear"
          style={{ width: `${progress}%`, backgroundColor: '#E05A47' }}
        />
      </div>

      {/* Carousel */}
      <div className="overflow-hidden" ref={emblaRef}>
        <div className="flex">
          {carouselSlides.map((slide, index) => {
            const style = CATEGORY_STYLE[slide.catId] || DEFAULT_STYLE;
            // Each slot rotates independently
            const slot0 = getSlotProduct(index, 0);
            const slot1 = getSlotProduct(index, 1);
            const slot2 = getSlotProduct(index, 2);
            const has3 = !!slot0 && !!slot1 && !!slot2;
            const has2 = !!slot0 && !!slot1;
            const visibleProducts = getVisibleProducts(index); // for mobile fallback

            return (
              <div key={`${slide.catId}-${index}`} className="flex-none w-full">
                <Link
                  href={slide.catHref}
                  onClick={(e) => {
                    if (window.location.pathname === '/') {
                      e.preventDefault();
                      handleSlideClick(slide.catId);
                    }
                  }}
                  className="block w-full bg-background"
                >
                  <div className={`max-w-[1600px] mx-auto px-4 sm:px-8 lg:px-12 bg-gradient-to-r ${style.gradient}`}>

                    {slide.hasVideo ? (
                      /* ============================= */
                      /* VIDEO SLIDE: Video LEFT + Rotating Images RIGHT */
                      /* ============================= */
                      <div className={`flex flex-col sm:flex-row items-center min-h-[420px] sm:min-h-[460px] lg:min-h-[560px] ${isRTL ? 'sm:flex-row-reverse' : ''}`}>

                        {/* VIDEO SIDE */}
                        <div className={`w-full sm:w-[50%] lg:w-[48%] flex items-center justify-center relative py-2 sm:py-6 ${isRTL ? 'sm:pl-8 lg:pl-10' : 'sm:pr-8 lg:pr-10'}`}>
                          {/* Mobile video */}
                          <div className="sm:hidden w-full flex flex-col items-center">
                            <div className="relative w-[90%] aspect-[3/4] rounded-xl overflow-hidden shadow-xl bg-black">
                              <video
                                key={`mobile-video-${index}`}
                                ref={(el) => { if (el) mobileVideoRefs.current.set(index, el); }}
                                src={slide.productVideos[0]}
                                poster={getVideoPosterUrl(slide.productVideos[0])}
                                muted
                                playsInline
                                loop
                                preload={index === selectedIndex ? 'auto' : index === (selectedIndex + 1) % total ? 'metadata' : 'none'}
                                className="w-full h-full object-cover"
                              />
                              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-4">
                                <span className="inline-block text-[8px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full mb-1.5" style={{ backgroundColor: `${style.ctaColor}40`, color: '#fff', border: `1px solid ${style.ctaColor}60` }}>
                                  {t(slide.badgeKey)}
                                </span>
                                <h2 className="text-xl font-extrabold text-white leading-tight mb-1">{slide.catName}</h2>
                                <div className="flex items-center gap-2">
                                  <span className="text-white/70 text-[10px]">{t('carousel.from')}</span>
                                  <span className="font-bold text-base text-white">{slide.minPrice} {t('general.tnd')}</span>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Desktop video */}
                          <div className="hidden sm:block relative w-full h-[400px] lg:h-[500px] rounded-2xl overflow-hidden shadow-2xl bg-black">
                            <video
                              key={`desktop-video-${index}`}
                              ref={(el) => { if (el) desktopVideoRefs.current.set(index, el); }}
                              src={slide.productVideos[0]}
                              poster={getVideoPosterUrl(slide.productVideos[0])}
                              muted
                              playsInline
                              loop
                              preload={index === selectedIndex ? 'auto' : index === (selectedIndex + 1) % total ? 'metadata' : 'none'}
                              className="w-full h-full object-cover"
                            />
                            <div className="absolute top-3 left-3 bg-black/60 backdrop-blur-sm text-white text-[10px] font-semibold px-2.5 py-1 rounded-md flex items-center gap-1.5 z-10">
                              <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor"><path d="M8 5v14l11-7z"/></svg>
                              {t('reels.label')}
                            </div>
                            <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent p-5 lg:p-7">
                              <span
                                className="inline-block text-[9px] sm:text-[11px] font-bold uppercase tracking-[0.15em] sm:tracking-[0.2em] px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full mb-2 sm:mb-3"
                                style={{ backgroundColor: `${style.ctaColor}30`, color: '#fff', border: `1px solid ${style.ctaColor}50` }}
                              >
                                {t(slide.badgeKey)}
                              </span>
                              <h2 className="text-[24px] sm:text-[36px] lg:text-[44px] font-extrabold text-white leading-[1.05] mb-2">
                                {slide.catName}
                              </h2>
                              <div className="flex items-center gap-3 mb-3">
                                <p className="text-sm sm:text-lg">
                                  <span className="text-white/70 text-xs sm:text-base">{t('carousel.from')} </span>
                                  <span className="font-bold text-lg sm:text-2xl text-white">{slide.minPrice} {t('general.tnd')}</span>
                                </p>
                                <p className="text-xs text-white/60">
                                  {slide.productCount} {slide.productCount > 1 ? t('carousel.products') : t('carousel.product')}
                                </p>
                              </div>
                              <span
                                className="inline-flex items-center gap-2 px-5 sm:px-7 py-2 sm:py-2.5 text-xs sm:text-[14px] font-semibold text-white rounded-lg shadow-lg"
                                style={{ backgroundColor: style.ctaColor }}
                              >
                                {t('carousel.discover')}
                                <ArrowRight className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${isRTL ? 'rotate-180' : ''}`} />
                              </span>
                            </div>
                            {/* Progress timer ring */}
                            <div className="absolute top-3 right-3 z-10">
                              <svg className="w-8 h-8 -rotate-90" viewBox="0 0 36 36">
                                <circle cx="18" cy="18" r="15" fill="none" stroke="rgba(255,255,255,0.2)" strokeWidth="2.5" />
                                <circle cx="18" cy="18" r="15" fill="none" stroke="white" strokeWidth="2.5"
                                  strokeDasharray={`${progress * 0.94} 94`} strokeLinecap="round" />
                              </svg>
                            </div>
                          </div>
                        </div>

                        {/* ROTATING IMAGES SIDE */}
                        <div className={`w-full sm:w-[50%] lg:w-[52%] flex items-center justify-center relative py-2 sm:py-6 ${isRTL ? 'sm:pr-8 lg:pr-10' : 'sm:pl-8 lg:pl-10'}`}>
                          {/* Mobile: 2 rotating images — each slot independent */}
                          <div className="sm:hidden flex items-center justify-center gap-2 w-full px-2">
                            {slot0 && (
                              <div className="relative w-[47%] aspect-[3/4] rounded-xl overflow-hidden shadow-lg bg-card animate-float-left">
                                <Image
                                  key={`vm1-${slot0.id}-${slotIndices[`${index}-0`] ?? 0}`}
                                  src={optimizeCloudinaryUrl(slot0.img, 300, { crop: 'fill', gravity: 'auto' })}
                                  alt={getProductName(slot0)}
                                  fill className="object-cover animate-crossfade" sizes="45vw" loading="lazy"
                                  unoptimized={isCloudinaryUrl(slot0.img)}
                                />
                              </div>
                            )}
                            {slot1 && (
                              <div className="relative w-[47%] aspect-[3/4] rounded-xl overflow-hidden shadow-lg bg-card animate-float-right">
                                <Image
                                  key={`vm2-${slot1.id}-${slotIndices[`${index}-1`] ?? 1}`}
                                  src={optimizeCloudinaryUrl(slot1.img, 300, { crop: 'fill', gravity: 'auto' })}
                                  alt={getProductName(slot1)}
                                  fill className="object-cover animate-crossfade" sizes="45vw" loading="lazy"
                                  unoptimized={isCloudinaryUrl(slot1.img)}
                                />
                              </div>
                            )}
                          </div>

                          {/* Desktop: 3 rotating product cards — each rotates independently */}
                          <div className="hidden sm:flex items-center justify-center relative w-full h-[400px] lg:h-[500px]">
                            {slot0 && has3 && (
                              <div className={`absolute ${isRTL ? 'right-[2%]' : 'left-[2%]'} top-[5%] w-[200px] lg:w-[250px] h-[260px] lg:h-[320px] rounded-xl overflow-hidden shadow-lg bg-card animate-float-left`}>
                                <Image
                                  key={`vr1-${slot0.id}-${slotIndices[`${index}-0`] ?? 0}`}
                                  src={optimizeCloudinaryUrl(slot0.img, 400, { crop: 'fill', gravity: 'auto' })}
                                  alt={getProductName(slot0)}
                                  fill className="object-cover animate-crossfade" sizes="220px" loading="lazy"
                                  unoptimized={isCloudinaryUrl(slot0.img)}
                                />
                              </div>
                            )}
                            <div className="relative z-10 w-[260px] lg:w-[320px] h-[340px] lg:h-[420px] rounded-xl overflow-hidden shadow-2xl bg-card border-2 border-background">
                              <Image
                                key={`vc-${(slot1 || slot0)!.id}-${slotIndices[`${index}-1`] ?? 1}`}
                                src={optimizeCloudinaryUrl((slot1 || slot0)!.img, 500, { crop: 'fill', gravity: 'auto' })}
                                alt={getProductName((slot1 || slot0)!)}
                                fill className="object-cover animate-crossfade" sizes="320px"
                                loading={index === 0 ? 'eager' : 'lazy'} priority={index === 0}
                                unoptimized={isCloudinaryUrl((slot1 || slot0)!.img)}
                              />
                            </div>
                            {slot2 && has2 && (
                              <div className={`absolute ${isRTL ? 'left-[2%]' : 'right-[2%]'} bottom-[5%] w-[200px] lg:w-[250px] h-[260px] lg:h-[320px] rounded-xl overflow-hidden shadow-lg bg-card animate-float-right`}>
                                <Image
                                  key={`vr2-${slot2.id}-${slotIndices[`${index}-2`] ?? 2}`}
                                  src={optimizeCloudinaryUrl(slot2.img, 400, { crop: 'fill', gravity: 'auto' })}
                                  alt={getProductName(slot2)}
                                  fill className="object-cover animate-crossfade" sizes="220px" loading="lazy"
                                  unoptimized={isCloudinaryUrl(slot2.img)}
                                />
                              </div>
                            )}
                            {slide.productImages.length > 3 && (
                              <div className="absolute -bottom-2 left-1/2 -translate-x-1/2 flex items-center gap-1">
                                <span className="text-[9px] text-muted-foreground">{slide.productImages.length} {t('carousel.products')}</span>
                              </div>
                            )}
                          </div>
                        </div>
                      </div>

                    ) : (
                      /* ============================= */
                      /* IMAGE-ONLY SLIDE: Text LEFT + Rotating Images RIGHT */
                      /* ============================= */
                      <div className={`flex flex-col sm:flex-row items-center min-h-[420px] sm:min-h-[460px] lg:min-h-[560px] ${isRTL ? 'sm:flex-row-reverse' : ''}`}>

                        {/* TEXT SIDE */}
                        <div className={`w-full sm:w-[40%] lg:w-[36%] py-6 sm:py-10 lg:py-14 ${isRTL ? 'sm:pl-6 sm:pr-0' : 'sm:pr-6 sm:pl-0'} relative z-10`}>
                          <span
                            className="inline-block text-[9px] sm:text-[11px] font-bold uppercase tracking-[0.15em] sm:tracking-[0.2em] px-2.5 sm:px-3 py-0.5 sm:py-1 rounded-full mb-3 sm:mb-6"
                            style={{ backgroundColor: `${style.ctaColor}15`, color: style.ctaColor, border: `1px solid ${style.ctaColor}30` }}
                          >
                            {t(slide.badgeKey)}
                          </span>

                          <h2 className="text-[28px] sm:text-[42px] lg:text-[52px] xl:text-[58px] font-extrabold text-foreground leading-[1.05] mb-3 sm:mb-5">
                            {slide.catName}
                          </h2>

                          <p className="text-sm sm:text-lg text-foreground/80 mb-1 sm:mb-1.5">
                            <span className="text-muted-foreground text-xs sm:text-base">{t('carousel.from')} </span>
                            <span className="font-bold text-lg sm:text-2xl text-foreground">{slide.minPrice} {t('general.tnd')}</span>
                          </p>
                          <p className="text-xs sm:text-sm text-muted-foreground mb-4 sm:mb-8">
                            {slide.productCount} {slide.productCount > 1 ? t('carousel.products') : t('carousel.product')} &bull; {t('carousel.deliveryTunisia')}
                          </p>

                          <span
                            className="inline-flex items-center gap-2 px-5 sm:px-9 py-2 sm:py-3 text-xs sm:text-[15px] font-semibold text-white rounded-lg transition-all duration-200 hover:gap-3 shadow-lg hover:shadow-xl"
                            style={{ backgroundColor: style.ctaColor }}
                          >
                            {t('carousel.discover')}
                            <ArrowRight className={`w-3.5 h-3.5 sm:w-4 sm:h-4 ${isRTL ? 'rotate-180' : ''}`} />
                          </span>

                          {slide.productImages.length > 3 && (
                            <div className="flex items-center gap-1 mt-4 sm:mt-5">
                              <span className="text-[10px] text-muted-foreground">{slide.productImages.length} {t('carousel.products')}</span>
                            </div>
                          )}
                        </div>

                        {/* ROTATING IMAGES SIDE — each slot independent */}
                        <div className="w-full sm:w-[60%] lg:w-[64%] flex items-center justify-center relative py-2 sm:py-8">
                          {/* Mobile: single featured image */}
                          <div className="sm:hidden w-full flex items-center justify-center">
                            {slot0 && (
                              <div className="relative w-[85%] aspect-[3/4] rounded-xl overflow-hidden shadow-xl bg-card border border-border">
                                <Image
                                  key={`mobile-${slot0.id}-${slotIndices[`${index}-0`] ?? 0}`}
                                  src={optimizeCloudinaryUrl(slot0.img, 400, { crop: 'fill', gravity: 'auto' })}
                                  alt={getProductName(slot0)}
                                  fill className="object-cover animate-crossfade" sizes="85vw"
                                  loading={index === 0 ? 'eager' : 'lazy'} priority={index === 0}
                                  unoptimized={isCloudinaryUrl(slot0.img)}
                                />
                              </div>
                            )}
                          </div>

                          {/* Desktop: 3 rotating product cards — each rotates independently */}
                          <div className="hidden sm:flex items-center justify-center relative w-full h-[400px] lg:h-[500px]">
                            {slot0 && has2 && (
                              <div className={`absolute ${isRTL ? 'right-0 rounded-l-none rounded-r-xl' : 'left-0 rounded-l-none rounded-r-xl'} w-[140px] lg:w-[180px] h-[280px] lg:h-[350px] overflow-hidden shadow-lg bg-card animate-float-left`}>
                                <Image
                                  key={`ileft-${slot0.id}-${slotIndices[`${index}-0`] ?? 0}`}
                                  src={optimizeCloudinaryUrl(slot0.img, 300, { crop: 'fill', gravity: 'auto' })}
                                  alt={getProductName(slot0)}
                                  fill className="object-cover animate-crossfade" sizes="160px" loading="lazy"
                                  unoptimized={isCloudinaryUrl(slot0.img)}
                                />
                              </div>
                            )}
                            <div className="relative z-10 w-[300px] lg:w-[370px] h-[380px] lg:h-[460px] rounded-xl overflow-hidden shadow-2xl bg-card border-2 border-background">
                              <Image
                                key={`center-${(slot1 || slot0)!.id}-${slotIndices[`${index}-1`] ?? 1}`}
                                src={optimizeCloudinaryUrl((slot1 || slot0)!.img, 600, { crop: 'fill', gravity: 'auto' })}
                                alt={getProductName((slot1 || slot0)!)}
                                fill className="object-cover animate-crossfade" sizes="370px"
                                loading={index === 0 ? 'eager' : 'lazy'} priority={index === 0}
                                unoptimized={isCloudinaryUrl((slot1 || slot0)!.img)}
                              />
                            </div>
                            {slot2 && has2 && (
                              <div className={`absolute ${isRTL ? 'left-0 rounded-r-none rounded-l-xl' : 'right-0 rounded-l-xl rounded-r-none'} w-[140px] lg:w-[180px] h-[280px] lg:h-[350px] overflow-hidden shadow-lg bg-card animate-float-right`}>
                                <Image
                                  key={`iright-${slot2.id}-${slotIndices[`${index}-2`] ?? 2}`}
                                  src={optimizeCloudinaryUrl(slot2.img, 300, { crop: 'fill', gravity: 'auto' })}
                                  alt={getProductName(slot2)}
                                  fill className="object-cover animate-crossfade" sizes="160px" loading="lazy"
                                  unoptimized={isCloudinaryUrl(slot2.img)}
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

        {/* Arrows */}
        <button
          onClick={isRTL ? scrollNext : scrollPrev}
          className={`absolute ${isRTL ? 'right-2 sm:right-4' : 'left-2 sm:left-4'} top-1/2 -translate-y-1/2 z-10 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-background/90 hover:bg-card shadow-md border border-border flex items-center justify-center text-muted-foreground hover:text-foreground transition-all duration-200 backdrop-blur-sm`}
          aria-label={t('general.previous')}
        >
          <ChevronLeft className={`w-5 h-5 sm:w-6 sm:h-6 ${isRTL ? 'rotate-180' : ''}`} />
        </button>
        <button
          onClick={isRTL ? scrollPrev : scrollNext}
          className={`absolute ${isRTL ? 'left-2 sm:left-4' : 'right-2 sm:right-4'} top-1/2 -translate-y-1/2 z-10 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-background/90 hover:bg-card shadow-md border border-border flex items-center justify-center text-muted-foreground hover:text-foreground transition-all duration-200 backdrop-blur-sm`}
          aria-label={t('general.next')}
        >
          <ChevronRight className={`w-5 h-5 sm:w-6 sm:h-6 ${isRTL ? 'rotate-180' : ''}`} />
        </button>
      </div>

      {/* Pagination dots */}
      <div className="flex items-center justify-center gap-2.5 py-4 sm:py-5 bg-background">
        {carouselSlides.map((slide, i) => (
          <button
            key={slide.catId}
            onClick={() => emblaApi?.scrollTo(i)}
            className={`transition-all duration-300 rounded-full ${i === selectedIndex ? 'w-8 h-2.5' : 'w-2.5 h-2.5 bg-border hover:bg-muted-foreground'}`}
            style={i === selectedIndex ? { backgroundColor: slide.ctaColor } : undefined}
            aria-label={`${t('carousel.category')} ${i + 1}`}
          />
        ))}
      </div>
    </div>
  );
}
