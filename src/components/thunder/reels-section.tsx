'use client';

import { useRef, useEffect, useState, useMemo, useCallback } from 'react';
import { Play, Pause, ChevronLeft, ChevronRight } from 'lucide-react';
import { useSiteData, type ReelDB } from '@/lib/use-data';
import { getReelPosterUrl } from '@/lib/cloudinary';

interface Reel {
  type: 'video' | 'image';
  url: string;
  img?: string;
  title: string;
}

function isValidUrl(url: string): boolean {
  if (!url || url.trim() === '') return false;
  return url.startsWith('http://') || url.startsWith('https://') || url.startsWith('/');
}

// Fallback: auto-generate reels from product media
function generateReelsFromProducts(products: { name: string; img: string; media: { type: string; url: string }[] }[]): Reel[] {
  const videoReels: Reel[] = [];
  const imageReels: Reel[] = [];

  products.forEach((product) => {
    product.media.forEach((m) => {
      if (!isValidUrl(m.url)) return;

      if (m.type === 'video') {
        const posterImg = product.media.find(pm => pm.type === 'image' && isValidUrl(pm.url))?.url || product.img;
        videoReels.push({
          type: 'video',
          url: m.url,
          img: posterImg,
          title: product.name,
        });
      } else if (m.type === 'image') {
        imageReels.push({
          type: 'image',
          url: m.url,
          title: product.name,
        });
      }
    });

    if (product.media.length === 0 && isValidUrl(product.img)) {
      imageReels.push({
        type: 'image',
        url: product.img,
        title: product.name,
      });
    }
  });

  if (videoReels.length > 0) {
    return videoReels;
  }
  return imageReels;
}

// Map admin ReelDB records to component Reel format
function mapReelsFromDB(reelsDB: ReelDB[]): Reel[] {
  return reelsDB.map((r) => ({
    type: (r.type === 'image' ? 'image' : 'video') as 'video' | 'image',
    url: r.url,
    img: r.poster || undefined,
    title: r.title,
  }));
}

export function ReelsSection() {
  const { products, reels, isLoading } = useSiteData();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [playingReel, setPlayingReel] = useState<number | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [isVisible, setIsVisible] = useState(false);

  // Intersection Observer — only load reels when section is visible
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
      { rootMargin: '200px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Load reels from admin-managed API, fallback to auto-generated from product media
  const reelsList = useMemo<Reel[]>(() => {
    if (reels && reels.length > 0) {
      return mapReelsFromDB(reels);
    }
    // Fallback: auto-generate from product media
    return generateReelsFromProducts(products.map(p => ({
      name: p.name,
      img: p.img,
      media: (p.media || []).map(m => ({ type: m.type, url: m.url })),
    })));
  }, [reels, products]);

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
    // Resume auto-scroll after 5 seconds of inactivity
    setTimeout(() => setIsPaused(false), 5000);
  };

  const handleVideoError = (index: number) => {
    setPlayingReel(prev => prev === index ? null : prev);
  };

  if (isLoading) return null;
  if (reelsList.length === 0) return null;

  return (
    <section id="reels" ref={sectionRef} className="py-6 sm:py-8">
      {/* Section Header */}
      <div className="flex items-center justify-between mb-4 sm:mb-6">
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

      {/* Rotating carousel */}
      <div className="relative group/carousel"
        onMouseEnter={() => setIsPaused(true)}
        onMouseLeave={() => setIsPaused(false)}
      >
        <div
          ref={scrollRef}
          className="flex gap-3 sm:gap-4 overflow-x-auto pb-2 snap-x snap-mandatory"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {isVisible && reelsList.map((reel, i) => (
            <div
              key={`reel-${i}-${reel.title}`}
              className="reel-card group relative aspect-[9/16] rounded-xl overflow-hidden bg-card cursor-pointer shrink-0 w-[140px] sm:w-[160px] lg:w-[185px] snap-start shadow-md hover:shadow-xl transition-shadow animate-fadeIn"
              style={{ animationDelay: `${Math.min(i * 40, 400)}ms` }}
              onMouseEnter={() => {
                if (reel.type === 'video') {
                  setPlayingReel(i);
                }
              }}
              onMouseLeave={() => {
                if (reel.type === 'video') {
                  setPlayingReel(null);
                }
              }}
            >
              {reel.type === 'video' ? (
                <video
                  src={playingReel === i ? reel.url : undefined}
                  className="h-full w-full object-contain bg-black"
                  muted
                  loop
                  playsInline
                  poster={getReelPosterUrl(reel.img || reel.url)}
                  autoPlay={playingReel === i}
                  controls={playingReel === i}
                  preload="none"
                  onError={() => handleVideoError(i)}
                />
              ) : (
                <img
                  src={getReelPosterUrl(reel.url)}
                  alt={reel.title}
                  className="h-full w-full object-contain bg-thunder-surface"
                  loading="lazy"
                  decoding="async"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.style.display = 'none';
                    const parent = target.parentElement;
                    if (parent && !parent.classList.contains('fallback-applied')) {
                      parent.classList.add('bg-gradient-to-br', 'from-thunder-accent/20', 'to-purple-500/20', 'fallback-applied');
                      const fallback = document.createElement('div');
                      fallback.className = 'absolute inset-0 flex items-center justify-center text-4xl';
                      fallback.textContent = '🎬';
                      parent.appendChild(fallback);
                    }
                  }}
                />
              )}
              {/* Overlay gradient */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none" />

              {/* Play/Pause overlay */}
              {reel.type === 'video' && (
                <div className="absolute inset-0 flex items-center justify-center opacity-70 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity pointer-events-none">
                  <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-full bg-thunder-accent/80 backdrop-blur-sm flex items-center justify-center shadow-lg border border-white/20">
                    {playingReel === i ? (
                      <Pause className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
                    ) : (
                      <Play className="h-4 w-4 sm:h-5 sm:w-5 text-white ml-0.5" />
                    )}
                  </div>
                </div>
              )}
              {reel.type === 'image' && (
                <div className="absolute inset-0 flex items-center justify-center opacity-70 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity pointer-events-none">
                  <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-full bg-thunder-accent/80 backdrop-blur-sm flex items-center justify-center shadow-lg border border-white/20">
                    <Play className="h-4 w-4 sm:h-5 sm:w-5 text-white ml-0.5" />
                  </div>
                </div>
              )}

              {/* Title at bottom */}
              <div className="absolute bottom-0 left-0 right-0 p-2.5 sm:p-3 pointer-events-none">
                <p className="text-[11px] sm:text-sm font-semibold text-white truncate drop-shadow-lg">{reel.title}</p>
              </div>

              {/* View indicator */}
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
