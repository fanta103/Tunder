'use client';

import { useState, useEffect, useCallback } from 'react';
import { ChevronLeft, ChevronRight, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { carouselSlides } from '@/lib/data';
import { useStore } from '@/lib/store';
import { motion, AnimatePresence } from 'framer-motion';

interface HeroCarouselProps {
  onCategoryClick: () => void;
}

export function HeroCarousel({ onCategoryClick }: HeroCarouselProps) {
  const [current, setCurrent] = useState(0);
  const { setSelectedCategory } = useStore();
  const total = carouselSlides.length;

  const goTo = useCallback((index: number) => {
    setCurrent((index + total) % total);
  }, [total]);

  const next = useCallback(() => goTo(current + 1), [current, goTo]);
  const prev = useCallback(() => goTo(current - 1), [current, goTo]);

  useEffect(() => {
    const timer = setInterval(next, 10000);
    return () => clearInterval(timer);
  }, [next]);

  const handleSlideClick = (cat: string) => {
    setSelectedCategory(cat);
    onCategoryClick();
  };

  return (
    <div className="relative w-full overflow-hidden rounded-xl aspect-[16/7] sm:aspect-[16/6] lg:aspect-[16/5]">
      <AnimatePresence mode="wait">
        <motion.div
          key={current}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.7, ease: 'easeInOut' }}
          className="absolute inset-0 cursor-pointer"
          onClick={() => handleSlideClick(carouselSlides[current].cat)}
        >
          {/* Background image */}
          <div
            className="absolute inset-0 bg-cover bg-center"
            style={{ backgroundImage: `url(${carouselSlides[current].img})` }}
          />
          {/* Gradient overlay */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/20" />
          <div className="absolute inset-0 bg-gradient-to-r from-black/50 to-transparent" />
        </motion.div>
      </AnimatePresence>

      {/* Content */}
      <div className="absolute inset-0 flex flex-col justify-end p-4 sm:p-6 lg:p-8 pointer-events-none">
        <div className="max-w-lg pointer-events-auto" onClick={() => handleSlideClick(carouselSlides[current].cat)}>
          <div className="flex items-center gap-2 mb-2">
            <div className="flex h-6 w-6 items-center justify-center rounded bg-thunder-accent">
              <Zap className="h-3.5 w-3.5 text-white" />
            </div>
            <span className="text-xs font-semibold text-thunder-accent-light uppercase tracking-wider">Thunder 3D</span>
          </div>
          <h2 className="text-xl sm:text-2xl lg:text-3xl font-bold text-white mb-1">
            {carouselSlides[current].title}
          </h2>
          <p className="text-sm sm:text-base text-white/80">
            {carouselSlides[current].subtitle}
          </p>
        </div>
      </div>

      {/* Arrow navigation */}
      <Button
        variant="ghost"
        size="icon"
        className="absolute left-2 top-1/2 -translate-y-1/2 h-8 w-8 sm:h-10 sm:w-10 bg-black/30 hover:bg-black/50 text-white border-0"
        onClick={(e) => { e.stopPropagation(); prev(); }}
        aria-label="Précédent"
      >
        <ChevronLeft className="h-5 w-5" />
      </Button>
      <Button
        variant="ghost"
        size="icon"
        className="absolute right-2 top-1/2 -translate-y-1/2 h-8 w-8 sm:h-10 sm:w-10 bg-black/30 hover:bg-black/50 text-white border-0"
        onClick={(e) => { e.stopPropagation(); next(); }}
        aria-label="Suivant"
      >
        <ChevronRight className="h-5 w-5" />
      </Button>

      {/* Dots */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex gap-1.5 pointer-events-auto">
        {carouselSlides.map((_, i) => (
          <button
            key={i}
            onClick={(e) => { e.stopPropagation(); goTo(i); }}
            className={`h-2 rounded-full transition-all duration-300 ${
              i === current ? 'w-6 bg-thunder-accent' : 'w-2 bg-white/40 hover:bg-white/60'
            }`}
            aria-label={`Diapositive ${i + 1}`}
          />
        ))}
      </div>
    </div>
  );
}
