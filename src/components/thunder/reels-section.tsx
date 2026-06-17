'use client';

import { useRef, useEffect, useState, useMemo, useCallback } from 'react';
import { Play, ChevronLeft, ChevronRight } from 'lucide-react';
import { useSiteData, type ReelDB, type ProductWithRelations } from '@/lib/use-data';
import { useI18n } from '@/lib/i18n';
import { getReelPosterUrl, optimizeCloudinaryVideoUrl } from '@/lib/cloudinary';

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

function mapReelsFromDB(reelsDB: ReelDB[]): Reel[] {
  return reelsDB
    .filter((r) => r.type === 'video' && isValidUrl(r.url))
    .map((r) => ({
      type: 'video' as const,
      // Apply Cloudinary video optimization (f_auto + q_auto:low)
      // Reduces file size by ~34% on average (verified).
      // Without this, the videos are 2-10 MB each and take many
      // seconds to start playing on mobile connections.
      url: optimizeCloudinaryVideoUrl(r.url),
      img: r.poster || undefined,
      title: r.title,
    }));
}

function generateReelsFromProducts(products: ProductWithRelations[]): Reel[] {
  const videoReels: Reel[] = [];
  products.forEach((product) => {
    const media = product.media || [];
    media.forEach((m) => {
      if (m.type === 'video' && isValidUrl(m.url)) {
        const posterImg = media.find(pm => pm.type === 'image' && isValidUrl(pm.url))?.url || product.img;
        videoReels.push({ type: 'video', url: optimizeCloudinaryVideoUrl(m.url), img: posterImg, title: product.name });
      }
    });
  });
  return videoReels;
}

interface ReelCardProps {
  reel: Reel;
  index: number;
  playingReel: number | null;
  setPlayingReel: (index: number | null) => void;
  t: (key: string) => string;
}

function ReelCard({ reel, index, playingReel, setPlayingReel, t }: ReelCardProps) {
  const [hasIntersected, setHasIntersected] = useState(false);
  const cardRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);

  // Lazy load the video element when it comes near the viewport
  useEffect(() => {
    const el = cardRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setHasIntersected(true);
          observer.disconnect();
        }
      },
      { rootMargin: '200px' } // Load when 200px away from viewport
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Play/pause the video based on the active reel.
  // Uses useEffect + listens for 'canplay' so that if the video isn't
  // loaded yet, we wait for it to be ready and then auto-start playback.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (playingReel === index) {
      // Video is already loaded enough → play immediately
      if (video.readyState >= 2) {
        video.play().catch(() => { });
      } else {
        // Video not ready yet → wait for 'canplay' then play.
        const onCanPlay = () => {
          video.play().catch(() => { });
          video.removeEventListener('canplay', onCanPlay);
        };
        video.addEventListener('canplay', onCanPlay);
        // Force-load the video
        video.load();
        return () => {
          video.removeEventListener('canplay', onCanPlay);
        };
      }
    } else {
      // Pause (but DON'T reset currentTime — that would force a re-buffer
      // when the user comes back to this reel)
      video.pause();
    }
  }, [playingReel, index]);

  const handleVideoError = () => {
    setPlayingReel(null);
  };

  const posterUrl = reel.img ? getReelPosterUrl(reel.img) : undefined;

  // Click handler — toggles play/pause on the clicked reel.
  // This is the PRIMARY interaction (more reliable than hover, which
  // conflicts with the auto-scrolling carousel — see comment below).
  const handleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (playingReel === index) {
      setPlayingReel(null);
    } else {
      setPlayingReel(index);
    }
  };

  // Double-click → fullscreen
  const handleDoubleClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    const videoEl = videoRef.current;
    if (videoEl) {
      if (videoEl.requestFullscreen) {
        videoEl.requestFullscreen().catch(() => { });
      } else if ((videoEl as any).webkitRequestFullscreen) {
        (videoEl as any).webkitRequestFullscreen();
      }
    }
  };

  return (
    <div
      ref={cardRef}
      className="reel-card group relative aspect-[9/16] rounded-xl overflow-hidden bg-card cursor-pointer shrink-0 w-[140px] sm:w-[190px] md:w-[220px] lg:w-[260px] xl:w-[290px] snap-start shadow-md hover:shadow-xl transition-shadow animate-fadeIn"
      style={{ animationDelay: `${Math.min(index * 40, 400)}ms` }}
      // IMPORTANT: we use onClick as the primary trigger (not onMouseEnter/Leave).
      // The previous onMouseEnter/Leave implementation had a race condition
      // with the auto-scrolling carousel: when the carousel auto-scrolled
      // every 3s, the cursor was no longer "on" the card, so onMouseLeave
      // fired and paused the video — aborting the in-progress download.
      // The user had to hover 4-5 times before the video finally had
      // enough buffer to play. Click is reliable and doesn't conflict.
      onClick={handleClick}
      onDoubleClick={handleDoubleClick}
    >
      {hasIntersected ? (
        <video
          ref={videoRef}
          src={reel.url}
          className="h-full w-full object-contain bg-black"
          loop playsInline
          muted
          poster={posterUrl}
          preload="metadata"
          onError={handleVideoError}
        />
      ) : (
        <div className="h-full w-full object-cover bg-black flex items-center justify-center">
          {posterUrl && <img src={posterUrl} alt={reel.title} className="h-full w-full object-cover opacity-50" loading="lazy" />}
        </div>
      )}
      
      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent pointer-events-none" />
      
      {playingReel !== index && (
        <div className="absolute inset-0 flex items-center justify-center opacity-70 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity pointer-events-none">
          <div className="h-10 w-10 sm:h-12 sm:w-12 rounded-full bg-thunder-accent/80 backdrop-blur-sm flex items-center justify-center shadow-lg border border-white/20">
            <Play className="h-4 w-4 sm:h-5 sm:w-5 text-white ml-0.5" />
          </div>
        </div>
      )}
      
      <div className="absolute bottom-0 left-0 right-0 p-2.5 sm:p-3 pointer-events-none">
        <p className="text-[11px] sm:text-sm font-semibold text-white truncate drop-shadow-lg">{reel.title}</p>
      </div>
      
      <div className="absolute top-2 right-2 pointer-events-none">
        <div className="flex items-center gap-1 bg-black/40 backdrop-blur-sm rounded-full px-1.5 py-0.5">
          <Play className="h-2.5 w-2.5 text-white" />
          <span className="text-[9px] text-white/80 font-medium">{t('reels.label')}</span>
        </div>
      </div>
    </div>
  );
}

export function ReelsSection() {
  const { reels, products } = useSiteData();
  const { t, dir } = useI18n();
  const isRTL = dir === 'rtl';
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [playingReel, setPlayingReel] = useState<number | null>(null);
  const [isPaused, setIsPaused] = useState(false);
  const [isVisible, setIsVisible] = useState(false);
  const sectionRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = sectionRef.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setIsVisible(true); observer.disconnect(); } },
      { rootMargin: '300px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const reelsList = useMemo<Reel[]>(() => {
    if (reels && reels.length > 0) {
      const adminReels = mapReelsFromDB(reels);
      if (adminReels.length > 0) return adminReels;
    }
    return generateReelsFromProducts(products || []);
  }, [reels, products]);

  const checkScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    if (isRTL) {
      setCanScrollLeft(el.scrollLeft < -5);
      setCanScrollRight(el.scrollLeft > -(el.scrollWidth - el.clientWidth) + 5);
    } else {
      setCanScrollLeft(el.scrollLeft > 5);
      setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 5);
    }
  }, [isRTL]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    checkScroll();
    el.addEventListener('scroll', checkScroll, { passive: true });
    window.addEventListener('resize', checkScroll);
    return () => { el.removeEventListener('scroll', checkScroll); window.removeEventListener('resize', checkScroll); };
  }, [reelsList, checkScroll]);

  useEffect(() => {
    if (reelsList.length === 0 || isPaused) return;
    const el = scrollRef.current;
    if (!el) return;
    const interval = setInterval(() => {
      if (!el) return;
      const cardWidth = el.querySelector('.reel-card')?.clientWidth || 160;
      const gap = 12;
      const maxScroll = el.scrollWidth - el.clientWidth;
      if (isRTL) {
        if (el.scrollLeft >= 5) {
          el.scrollTo({ left: -maxScroll, behavior: 'smooth' });
        } else {
          el.scrollBy({ left: -(cardWidth + gap), behavior: 'smooth' });
        }
      } else {
        if (el.scrollLeft >= maxScroll - 5) {
          el.scrollTo({ left: 0, behavior: 'smooth' });
        } else {
          el.scrollBy({ left: cardWidth + gap, behavior: 'smooth' });
        }
      }
    }, 3000);
    return () => clearInterval(interval);
  }, [reelsList, isPaused, isRTL]);

  const scroll = (direction: 'left' | 'right') => {
    const el = scrollRef.current;
    if (!el) return;
    setIsPaused(true);
    const cardWidth = el.querySelector('.reel-card')?.clientWidth || 160;
    const gap = 12;
    const scrollAmount = (cardWidth + gap) * 2;
    const dir = direction === 'left' ? -scrollAmount : scrollAmount;
    el.scrollBy({ left: isRTL ? -dir : dir, behavior: 'smooth' });
    setTimeout(() => setIsPaused(false), 5000);
  };

  if (!isVisible) {
    return <section id="reels" ref={sectionRef} className="py-6 sm:py-8" style={{ minHeight: '400px' }} />;
  }

  if (reelsList.length === 0) return null;

  return (
    <section id="reels" ref={sectionRef} className="py-8 sm:py-12" dir={dir}>
      {/* Header */}
      <div className="px-2 sm:px-3 lg:px-4 flex items-center justify-between mb-5 sm:mb-7">
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="h-5 w-1 sm:h-6 sm:w-1 rounded-full bg-thunder-accent" />
          <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-foreground">{t('reels.title')}</h2>
          <span className="text-[10px] sm:text-xs text-thunder-accent bg-thunder-accent/10 px-1.5 sm:px-2 py-0.5 rounded-full">
            {t('reels.count').replace('{n}', String(reelsList.length))}
          </span>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() => scroll(isRTL ? 'right' : 'left')}
            disabled={!canScrollLeft}
            className={`h-7 w-7 sm:h-8 sm:w-8 rounded-full flex items-center justify-center transition-all ${canScrollLeft ? 'bg-thunder-accent/10 text-thunder-accent hover:bg-thunder-accent/20' : 'bg-thunder-surface text-thunder-dimmed/30 cursor-not-allowed'
              }`}
            aria-label={t('reels.previous')}
          >
            <ChevronLeft className={`h-4 w-4 ${isRTL ? 'rotate-180' : ''}`} />
          </button>
          <button
            onClick={() => scroll(isRTL ? 'left' : 'right')}
            disabled={!canScrollRight}
            className={`h-7 w-7 sm:h-8 sm:w-8 rounded-full flex items-center justify-center transition-all ${canScrollRight ? 'bg-thunder-accent/10 text-thunder-accent hover:bg-thunder-accent/20' : 'bg-thunder-surface text-thunder-dimmed/30 cursor-not-allowed'
              }`}
            aria-label={t('reels.next')}
          >
            <ChevronRight className={`h-4 w-4 ${isRTL ? 'rotate-180' : ''}`} />
          </button>
        </div>
      </div>

      {/* Carousel */}
      <div className="relative group/carousel" onMouseEnter={() => setIsPaused(true)} onMouseLeave={() => setIsPaused(false)}>
        <div
          ref={scrollRef}
          className="flex gap-3 sm:gap-4 overflow-x-auto pb-2 snap-x snap-mandatory px-2 sm:px-3 lg:px-4"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none', direction: isRTL ? 'rtl' : 'ltr' }}
        >
          {reelsList.map((reel, i) => (
            <ReelCard 
              key={`reel-${i}-${reel.title}`} 
              reel={reel} 
              index={i} 
              playingReel={playingReel} 
              setPlayingReel={setPlayingReel} 
              t={t} 
            />
          ))}
        </div>

        <div className={`absolute ${isRTL ? 'right-0' : 'left-0'} top-0 bottom-2 w-4 sm:w-6 bg-gradient-to-r from-background to-transparent pointer-events-none z-10`} />
        <div className={`absolute ${isRTL ? 'left-0' : 'right-0'} top-0 bottom-2 w-4 sm:w-6 bg-gradient-to-l from-background to-transparent pointer-events-none z-10`} />
      </div>
    </section>
  );
}
