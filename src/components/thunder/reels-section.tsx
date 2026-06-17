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
  globalMuted: boolean;
  setGlobalMuted: (muted: boolean) => void;
  t: (key: string) => string;
}

function ReelCard({ reel, index, playingReel, setPlayingReel, globalMuted, setGlobalMuted, t }: ReelCardProps) {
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
      { rootMargin: '200px' }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Play/pause the video based on hover state.
  // Key fix: the parent ReelsSection now PAUSES auto-scroll while any
  // reel is playing (playingReel !== null). This means the carousel
  // won't move under the cursor, so onMouseLeave won't fire spuriously.
  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    if (playingReel === index) {
      // Sync muted state with global preference
      video.muted = globalMuted;

      const tryPlay = () => {
        video.play().catch((err) => {
          // If autoplay with sound is blocked (NotAllowedError),
          // fall back to muted playback so at least the video plays.
          if (err.name === 'NotAllowedError' && !video.muted) {
            video.muted = true;
            setGlobalMuted(true);
            video.play().catch(() => { });
          }
        });
      };

      if (video.readyState >= 2) {
        tryPlay();
      } else {
        // Wait for canplay then auto-start
        const onCanPlay = () => {
          tryPlay();
          video.removeEventListener('canplay', onCanPlay);
        };
        video.addEventListener('canplay', onCanPlay);
        video.load();
        return () => {
          video.removeEventListener('canplay', onCanPlay);
        };
      }
    } else {
      video.pause();
    }
  }, [playingReel, index, globalMuted, setGlobalMuted]);

  const handleVideoError = () => {
    setPlayingReel(null);
  };

  const posterUrl = reel.img ? getReelPosterUrl(reel.img) : undefined;

  // Hover to play (primary interaction)
  const handleMouseEnter = () => setPlayingReel(index);
  const handleMouseLeave = () => {
    // Only clear if this card is the one currently playing.
    // Prevents edge cases where onMouseLeave fires on a card that
    // wasn't the active one (e.g., during fast scrolling between cards).
    if (playingReel === index) {
      setPlayingReel(null);
    }
  };

  // Toggle mute on this video (and globally so all future reels respect it)
  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    const newMuted = !globalMuted;
    setGlobalMuted(newMuted);
    const video = videoRef.current;
    if (video) video.muted = newMuted;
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
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
      onDoubleClick={handleDoubleClick}
    >
      {hasIntersected ? (
        <video
          ref={videoRef}
          src={reel.url}
          className="h-full w-full object-contain bg-black"
          loop playsInline
          muted={globalMuted}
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
      
      {/* Mute/unmute button — only shows when this reel is playing */}
      {playingReel === index && (
        <button
          onClick={toggleMute}
          className="absolute top-2 left-2 z-20 h-7 w-7 rounded-full bg-black/60 backdrop-blur-sm flex items-center justify-center text-white hover:bg-black/80 transition-colors"
          aria-label={globalMuted ? 'Activer le son' : 'Couper le son'}
        >
          {globalMuted ? (
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor"><path d="M16.5 12c0-1.77-1.02-3.29-2.5-4.03v2.21l2.45 2.45c.03-.2.05-.41.05-.63zm2.5 0c0 .94-.2 1.82-.54 2.64l1.51 1.51C20.63 14.91 21 13.5 21 12c0-4.28-2.99-7.86-7-8.77v2.06c2.89.86 5 3.54 5 6.71zM4.27 3L3 4.27 7.73 9H3v6h4l5 5v-6.73l4.25 4.25c-.67.52-1.42.93-2.25 1.18v2.06c1.38-.31 2.63-.95 3.69-1.81L19.73 21 21 19.73l-9-9L4.27 3zM12 4L9.91 6.09 12 8.18V4z"/></svg>
          ) : (
            <svg className="h-3.5 w-3.5" viewBox="0 0 24 24" fill="currentColor"><path d="M3 9v6h4l5 5V4L7 9H3zm13.5 3c0-1.77-1.02-3.29-2.5-4.03v8.05c1.48-.73 2.5-2.25 2.5-4.02zM14 3.23v2.06c2.89.86 5 3.54 5 6.71s-2.11 5.85-5 6.71v2.06c4.01-.91 7-4.49 7-8.77s-2.99-7.86-7-8.77z"/></svg>
          )}
        </button>
      )}
      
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
  const [globalMuted, setGlobalMuted] = useState(false);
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
      // KEY FIX: don't auto-scroll while a reel is playing (hovered).
      // This prevents the carousel from moving the card out from under
      // the cursor, which was causing onMouseLeave to fire and the
      // video to pause/abort its download (the 4-5 hover issue).
      if (playingReel !== null) return;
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
  }, [reelsList, isPaused, isRTL, playingReel]);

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
              globalMuted={globalMuted}
              setGlobalMuted={setGlobalMuted}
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
