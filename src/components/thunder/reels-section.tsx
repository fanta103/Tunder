'use client';

import { useRef, useEffect, useState, useMemo, useCallback } from 'react';
import { Play, Pause, ChevronLeft, ChevronRight } from 'lucide-react';
import { useSiteData, type ReelDB, type ProductWithRelations } from '@/lib/use-data';
import { getReelPosterUrl } from '@/lib/cloudinary';

interface Reel {
  type: 'video';
  url: string;
  img?: string;
  title: string;
}

function isValidUrl(url: string): boolean {
  if (!url || url.trim() === '') return false;
  return url.startsWith('http://') || url.startsWith('https://') || url.startsWith('/');
}

// Map admin ReelDB records to component Reel format — VIDEOS ONLY
function mapReelsFromDB(reelsDB: ReelDB[]): Reel[] {
  return reelsDB
    .filter((r) => r.type === 'video' && isValidUrl(r.url))
    .map((r) => ({
      type: 'video' as const,
      url: r.url,
      img: r.poster || undefined,
      title: r.title,
    }));
}

// Generate reels from full product data — VIDEOS ONLY
function generateReelsFromProducts(products: ProductWithRelations[]): Reel[] {
  const videoReels: Reel[] = [];

  products.forEach((product) => {
    const media = product.media || [];
    media.forEach((m) => {
      if (m.type === 'video' && isValidUrl(m.url)) {
        const posterImg = media.find(pm => pm.type === 'image' && isValidUrl(pm.url))?.url || product.img;
        videoReels.push({
          type: 'video',
          url: m.url,
          img: posterImg,
          title: product.name,
        });
      }
    });
  });

  return videoReels;
}

export function ReelsSection() {
  const { reels } = useSiteData();
  const [productVideos, setProductVideos] = useState<ProductWithRelations[]>([]);
  const [productVideosLoaded, setProductVideosLoaded] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [playingReel, setPlayingReel] = useState<number | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  // Intersection Observer — only load reels when section is near viewport
  const sectionRef = useRef<HTMLElement>(null);
  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '300px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // When section becomes visible, fetch full product data (with media) if no admin reels
  useEffect(() => {
    if (!isVisible || productVideosLoaded) return;
    // Only fetch products if there are no admin video reels
    const adminVideoReels = reels?.filter(r => r.type === 'video') || [];
    if (adminVideoReels.length > 0) {
      setProductVideosLoaded(true);
      return;
    }
    // Fetch products WITH media to find videos
    fetch('/api/products')
      .then(res => res.ok ? res.json() : [])
      .then((data: ProductWithRelations[]) => {
        setProductVideos(data);
        setProductVideosLoaded(true);
      })
      .catch(() => setProductVideosLoaded(true));
  }, [isVisible, productVideosLoaded, reels]);

  // Build reels list: admin reels first, then auto-generated from product videos
  const reelsList = useMemo<Reel[]>(() => {
    // Admin-managed reels (video only)
    if (reels && reels.length > 0) {
      const adminReels = mapReelsFromDB(reels);
      if (adminReels.length > 0) return adminReels;
    }
    // Fallback: auto-generate from product media — videos only
    return generateReelsFromProducts(productVideos);
  }, [reels, productVideos]);

  // Check scroll position for arrow visibility
  const checkScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 5);
    setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 5);
  }, []);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    checkScroll();
    el.addEventListener('scroll', checkScroll, { passive: true });
    window.addEventListener('resize', checkScroll);
    return () => {
      el.removeEventListener('scroll', checkScroll);
      window.removeEventListener('resize', checkScroll);
    };
  }, [reelsList, checkScroll]);

  // Auto-rotate carousel (pauses on hover/interaction)
  useEffect(() => {
    if (reelsList.length === 0 || isPaused) return;
    const el = scrollRef.current;
    if (!el) return;

    const interval = setInterval(() => {
      if (!el) return;
      const cardWidth = el.querySelector('.reel-card')?.clientWidth || 160;
      const gap = 12;
      const maxScroll = el.scrollWidth - el.clientWidth;

      if (el.scrollLeft >= maxScroll - 5) {
        el.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        el.scrollBy({ left: cardWidth + gap, behavior: 'smooth' });
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [reelsList, isPaused]);

  const scroll = (direction: 'left' | 'right') => {
    const el = scrollRef.current;
    if (!el) return;
    setIsPaused(true);
    const cardWidth = el.querySelector('.reel-card')?.clientWidth || 160;
    const gap = 12;
    const scrollAmount = (cardWidth + gap) * 2;
    el.scrollBy({
      left: direction === 'left' ? -scrollAmount : scrollAmount,
      behavior: 'smooth',
    });
    setTimeout(() => setIsPaused(false), 5000);
  };

  const handleVideoError = (index: number) => {
    setPlayingReel(prev => prev === index ? null : prev);
  };

  // Don't render if no data yet or no video reels found
  if (!isVisible) {
    // Fixed height placeholder matching actual reels section to prevent CLS
    return <section id="reels" ref={sectionRef} className="py-6 sm:py-8" style={{ minHeight: '400px' }} />;
  }

  if (reelsList.length === 0) return null;

  return (
    <section id="reels" ref={sectionRef} className="py-8 sm:py-12">
      {/* Section Header — with its own padding */}
      <div className="px-2 sm:px-3 lg:px-4 flex items-center justify-between mb-5 sm:mb-7">
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="h-5 w-1 sm:h-6 sm:w-1 rounded-full bg-thunder-accent" />
          <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-foreground">Reels</h2>
          <span className="text-[10px] sm:text-xs text-thunder-accent bg-thunder-accent/10 px-1.5 sm:px-2 py-0.5 rounded-full">
            {reelsList.length} reels
          </span>
        </div>

        {/* Navigation arrows */}
        <div className="flex items-center gap-1">
          <button
            onClick={() => scroll('left')}
            disabled={!canScrollLeft}
            className={`h-7 w-7 sm:h-8 sm:w-8 rounded-full flex items-center justify-center transition-all ${
              canScrollLeft
                ? 'bg-thunder-accent/10 text-thunder-accent hover:bg-thunder-accent/20'
                : 'bg-thunder-surface text-thunder-dimmed/30 cursor-not-allowed'
            }`}
            aria-label="Reels précédents"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            onClick={() => scroll('right')}
            disabled={!canScrollRight}
            className={`h-7 w-7 sm:h-8 sm:w-8 rounded-full flex items-center justify-center transition-all ${
              canScrollRight
                ? 'bg-thunder-accent/10 text-thunder-accent hover:bg-thunder-accent/20'
                : 'bg-thunder-surface text-thunder-dimmed/30 cursor-not-allowed'
            }`}
            aria-label="Reels suivants"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Rotating carousel — VIDEO ONLY, true bord à bord */}
      <div className="relative group/carousel"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        <div
          ref={scrollRef}
          className="flex gap-3 sm:gap-4 overflow-x-auto pb-2 snap-x snap-mandatory px-2 sm:px-3 lg:px-4"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {reelsList.map((reel, i) => (
            <div
              key={`reel-${i}-${reel.title}`}
              className="reel-card group relative aspect-[9/16] rounded-xl overflow-hidden bg-card cursor-pointer shrink-0 w-[140px] sm:w-[190px] md:w-[220px] lg:w-[260px] xl:w-[290px] snap-start shadow-md hover:shadow-xl transition-shadow animate-fadeIn"
              style={{ animationDelay: `${Math.min(i * 40, 400)}ms` }}
              onMouseEnter={() => setPlayingReel(i)}
              onMouseLeave={() => setPlayingReel(null)}
            >
              {/* Video — only type supported */}
              <video
                src={playingReel === i ? reel.url : undefined}
                className="h-full w-full object-contain bg-black"
                muted
                loop
                playsInline
                poster={reel.img ? getReelPosterUrl(reel.img) : undefined}
                autoPlay={playingReel === i}
                controls={playingReel === i}
                preload="none"
                onError={() => handleVideoError(i)}
              />
              {/* Overlay gradient */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none" />

              {/* Play/Pause overlay */}
              <div className="absolute inset-0 flex items-center justify-center opacity-70 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity pointer-events-none">
                <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-full bg-thunder-accent/80 backdrop-blur-sm flex items-center justify-center shadow-lg border border-white/20">
                  {playingReel === i ? (
                    <Pause className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
                  ) : (
                    <Play className="h-4 w-4 sm:h-5 sm:w-5 text-white ml-0.5" />
                  )}
                </div>
              </div>

              {/* Title at bottom */}
              <div className="absolute bottom-0 left-0 right-0 p-2.5 sm:p-3 pointer-events-none">
                <p className="text-[11px] sm:text-sm font-semibold text-white truncate drop-shadow-lg">{reel.title}</p>
              </div>

              {/* Video indicator */}
              <div className="absolute top-2 right-2 pointer-events-none">
                <div className="flex items-center gap-1 bg-black/40 backdrop-blur-sm rounded-full px-1.5 py-0.5">
                  <Play className="h-2.5 w-2.5 text-white" />
                  <span className="text-[9px] text-white/80 font-medium">Reel</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Fade edges */}
        <div className="absolute left-0 top-0 bottom-2 w-4 sm:w-6 bg-gradient-to-r from-background to-transparent pointer-events-none z-10" />
        <div className="absolute right-0 top-0 bottom-2 w-4 sm:w-6 bg-gradient-to-l from-background to-transparent pointer-events-none z-10" />
      </div>
    </section>
  );
}
