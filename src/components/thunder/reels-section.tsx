'use client';

import { useRef, useEffect, useState, useMemo, useCallback } from 'react';
import { Play, ChevronLeft, ChevronRight } from 'lucide-react';
import { useSiteData } from '@/lib/use-data';
import { motion } from 'framer-motion';

interface Reel {
  img: string;
  title: string;
}

export function ReelsSection() {
  const { products, isLoading } = useSiteData();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);

  // Auto-generate reels from product media
  const reels = useMemo<Reel[]>(() => {
    const reelItems: Reel[] = [];
    products.forEach((product) => {
      // Use the first media image for each product as a reel
      if (product.media.length > 0) {
        reelItems.push({
          img: product.media[0].url,
          title: product.name,
        });
      }
      // Also add subsequent media as additional reels
      product.media.slice(1).forEach((m) => {
        if (m.type === 'image') {
          reelItems.push({
            img: m.url,
            title: product.name,
          });
        }
      });
    });
    return reelItems;
  }, [products]);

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
  }, [reels, checkScroll]);

  // Auto-rotate carousel
  useEffect(() => {
    if (reels.length === 0) return;
    const el = scrollRef.current;
    if (!el) return;

    const interval = setInterval(() => {
      const cardWidth = el.querySelector('.reel-card')?.clientWidth || 160;
      const gap = 12;
      const maxScroll = el.scrollWidth - el.clientWidth;

      if (el.scrollLeft >= maxScroll - 5) {
        // Reset to beginning smoothly
        el.scrollTo({ left: 0, behavior: 'smooth' });
      } else {
        el.scrollBy({ left: cardWidth + gap, behavior: 'smooth' });
      }
    }, 3000);

    return () => clearInterval(interval);
  }, [reels]);

  const scroll = (direction: 'left' | 'right') => {
    const el = scrollRef.current;
    if (!el) return;
    const cardWidth = el.querySelector('.reel-card')?.clientWidth || 160;
    const gap = 12;
    const scrollAmount = (cardWidth + gap) * 2;
    el.scrollBy({
      left: direction === 'left' ? -scrollAmount : scrollAmount,
      behavior: 'smooth',
    });
  };

  if (isLoading || reels.length === 0) return null;

  return (
    <section id="reels" className="py-6 sm:py-8">
      {/* Section Header */}
      <div className="flex items-center justify-between mb-4 sm:mb-6">
        <div className="flex items-center gap-2 sm:gap-3">
          <div className="h-5 w-1 sm:h-6 sm:w-1 rounded-full bg-thunder-accent" />
          <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-foreground">Reels</h2>
          <span className="text-[10px] sm:text-xs text-thunder-accent bg-thunder-accent/10 px-1.5 sm:px-2 py-0.5 rounded-full">
            Vidéos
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
      <div className="relative">
        <div
          ref={scrollRef}
          className="flex gap-3 sm:gap-4 overflow-x-auto scrollbar-none pb-1 snap-x snap-mandatory"
          style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
        >
          {reels.map((reel, i) => (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: Math.min(i * 0.05, 0.5) }}
              className="reel-card group relative aspect-[9/16] rounded-lg sm:rounded-xl overflow-hidden bg-card cursor-pointer shrink-0 w-[130px] sm:w-[160px] lg:w-[180px] snap-start"
            >
              <img
                src={reel.img}
                alt={reel.title}
                className="h-full w-full object-cover product-img-zoom"
                loading="lazy"
              />
              {/* Overlay */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />

              {/* Play button */}
              <div className="absolute inset-0 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                <div className="h-8 w-8 sm:h-12 sm:w-12 rounded-full bg-thunder-accent/80 flex items-center justify-center shadow-lg">
                  <Play className="h-3 w-3 sm:h-5 sm:w-5 text-white ml-0.5" />
                </div>
              </div>

              {/* Title */}
              <div className="absolute bottom-0 left-0 right-0 p-2 sm:p-3">
                <p className="text-[10px] sm:text-sm font-medium text-white truncate">{reel.title}</p>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Fade edges */}
        <div className="absolute left-0 top-0 bottom-0 w-6 sm:w-8 bg-gradient-to-r from-background to-transparent pointer-events-none z-10" />
        <div className="absolute right-0 top-0 bottom-0 w-6 sm:w-8 bg-gradient-to-l from-background to-transparent pointer-events-none z-10" />
      </div>
    </section>
  );
}
