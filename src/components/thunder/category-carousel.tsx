'use client';

import { useCallback, useEffect, useRef, useState, useMemo } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useSiteData } from '@/lib/use-data';
import { useStore } from '@/lib/store';
import { useI18n, useTDb } from '@/lib/i18n';
import { getCategorySEOById } from '@/lib/category-seo';
import { getHeroImageUrl, isCloudinaryUrl } from '@/lib/cloudinary';

interface CategoryCarouselProps {
  onCategoryClick: () => void;
}

// Category images — rich, full-bleed hero images
const CATEGORY_IMAGES: Record<string, string> = {
  keychain: 'https://res.cloudinary.com/dlphlsof9/image/upload/v1780361629/thunder3d/carousel/vwnaez8mzfzxdiwfx5iq.png',
  speciale: 'https://res.cloudinary.com/dlphlsof9/image/upload/v1780361630/thunder3d/carousel/x6iu2igctbgdx1xz9oja.jpg',
  homedecor: 'https://res.cloudinary.com/dlphlsof9/image/upload/v1780361632/thunder3d/carousel/utajjetouryeodkc0kkb.png',
  gadgets: 'https://res.cloudinary.com/dlphlsof9/image/upload/v1780361629/thunder3d/carousel/vwnaez8mzfzxdiwfx5iq.png',
  custom3d: 'https://res.cloudinary.com/dlphlsof9/image/upload/v1780361630/thunder3d/carousel/x6iu2igctbgdx1xz9oja.jpg',
  anime: 'https://res.cloudinary.com/dlphlsof9/image/upload/v1780361632/thunder3d/carousel/utajjetouryeodkc0kkb.png',
  cupholder: 'https://res.cloudinary.com/dlphlsof9/image/upload/v1780361630/thunder3d/carousel/x6iu2igctbgdx1xz9oja.jpg',
  mobile: 'https://res.cloudinary.com/dlphlsof9/image/upload/v1780361632/thunder3d/carousel/utajjetouryeodkc0kkb.png',
};

// Category descriptions for the hero overlay
const CATEGORY_DESC: Record<string, string> = {
  keychain: 'Renards, lions, tigres flexibles — À partir de 8 TND',
  homedecor: 'Fleurs articulées, vases design, tableaux islamiques',
  gadgets: 'Fidgets, clickers, pop-its anti-stress',
  custom3d: 'Gravure nom, pièce sur mesure, prototypage rapide',
  speciale: 'Packs exclusifs et offres limitées',
  anime: 'One Piece, Naruto, Dragon Ball en 3D',
  cupholder: 'Pieuvres articulées, designs créatifs',
  mobile: 'Supports robot mecha et inclinables',
};

// Category accent colors
const CATEGORY_COLORS: Record<string, string> = {
  keychain: '#f97316',
  homedecor: '#8b5cf6',
  gadgets: '#06b6d4',
  custom3d: '#10b981',
  speciale: '#f43f5e',
  anime: '#6366f1',
  cupholder: '#f59e0b',
  mobile: '#0ea5e9',
};

export function CategoryCarousel({ onCategoryClick }: CategoryCarouselProps) {
  const { categories, products } = useSiteData();
  const { setSelectedCategory } = useStore();
  const { t } = useI18n();
  const tDb = useTDb();

  const [current, setCurrent] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isTransitioning, setIsTransitioning] = useState(false);
  const touchStartX = useRef(0);
  const touchEndX = useRef(0);

  // Build slides from categories with products
  const slides = useMemo(() => {
    if (categories.length === 0 || products.length === 0) return [];

    const productCounts = new Map<string, number>();
    products.forEach((p) => {
      productCounts.set(p.cat, (productCounts.get(p.cat) || 0) + 1);
    });

    return categories
      .filter((c) => c.id !== 'all' && productCounts.has(c.id))
      .map((cat) => {
        const seo = getCategorySEOById(cat.id);
        const catProducts = products.filter((p) => p.cat === cat.id);
        const firstImg = catProducts[0]?.img || '';
        return {
          id: cat.id,
          name: tDb(cat, 'name'),
          img: CATEGORY_IMAGES[cat.id] || firstImg,
          desc: CATEGORY_DESC[cat.id] || '',
          productCount: productCounts.get(cat.id) || 0,
          href: seo ? `/categories/${seo.slug}` : `/?cat=${cat.id}`,
          color: CATEGORY_COLORS[cat.id] || '#f97316',
        };
      });
  }, [categories, products, tDb]);

  const total = slides.length;

  const goTo = useCallback((index: number) => {
    if (isTransitioning) return;
    setIsTransitioning(true);
    setCurrent((index + total) % total);
    setTimeout(() => setIsTransitioning(false), 500);
  }, [total, isTransitioning]);

  const next = useCallback(() => goTo(current + 1), [current, goTo]);
  const prev = useCallback(() => goTo(current - 1), [current, goTo]);

  // Auto-rotate every 6 seconds — like Twitch
  useEffect(() => {
    if (total === 0 || isPaused) return;
    const timer = setInterval(next, 6000);
    return () => clearInterval(timer);
  }, [next, total, isPaused]);

  // Touch/swipe support
  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartX.current = e.touches[0].clientX;
  };
  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndX.current = e.touches[0].clientX;
  };
  const handleTouchEnd = () => {
    const diff = touchStartX.current - touchEndX.current;
    if (Math.abs(diff) > 50) {
      if (diff > 0) next();
      else prev();
    }
  };

  const handleSlideClick = (catId: string) => {
    if (window.location.pathname === '/') {
      setSelectedCategory(catId);
      onCategoryClick();
    }
  };

  if (total === 0) return null;

  // Get prev/next slide indices for peek effect
  const prevIndex = (current - 1 + total) % total;
  const nextIndex = (current + 1) % total;

  return (
    <section
      className="relative w-full overflow-hidden"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Main carousel container — Twitch-style with peek */}
      <div className="relative w-full" style={{ height: 'clamp(220px, 35vw, 440px)' }}>

        {/* Previous slide (peek from left) — hidden on mobile */}
        <div className="hidden lg:block absolute left-0 top-0 bottom-0 w-[12%] opacity-30 overflow-hidden pointer-events-none">
          <div className="relative w-full h-full">
            <Image
              src={getHeroImageUrl(slides[prevIndex].img)}
              alt=""
              fill
              className="object-cover"
              sizes="15vw"
              loading="lazy"
              unoptimized={isCloudinaryUrl(slides[prevIndex].img)}
            />
            <div className="absolute inset-0 bg-black/60" />
            <div className="absolute inset-0 bg-gradient-to-r from-background via-background/80 to-transparent" />
          </div>
        </div>

        {/* Current slide — main hero */}
        <Link
          href={slides[current].href}
          onClick={(e) => {
            if (window.location.pathname === '/') {
              e.preventDefault();
              handleSlideClick(slides[current].id);
            }
          }}
          className="absolute inset-0 lg:left-[8%] lg:right-[8%] cursor-pointer group"
          style={{ transition: 'all 0.5s cubic-bezier(0.4, 0, 0.2, 1)' }}
        >
          <div className="relative w-full h-full rounded-none lg:rounded-xl overflow-hidden">
            <Image
              key={current}
              src={getHeroImageUrl(slides[current].img)}
              alt={`${slides[current].name} — Impression 3D Tunisie`}
              fill
              className="object-cover transition-transform duration-700 group-hover:scale-105"
              sizes="(max-width: 1024px) 100vw, 84vw"
              priority={current === 0}
              loading={current === 0 ? 'eager' : 'lazy'}
              unoptimized={isCloudinaryUrl(slides[current].img)}
            />
            {/* Gradient overlays — Twitch-style */}
            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/10" />
            <div className="absolute inset-0 bg-gradient-to-r from-black/60 via-transparent to-transparent" />

            {/* Content overlay — bottom-left like Twitch */}
            <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-6 lg:p-8">
              <div className="max-w-xl">
                {/* Category tag */}
                <div className="flex items-center gap-2 mb-2">
                  <span
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[10px] sm:text-xs font-bold text-white"
                    style={{ backgroundColor: slides[current].color }}
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-white animate-pulse" />
                    LIVE
                  </span>
                  <span className="text-[10px] sm:text-xs text-white/60 font-medium">
                    {slides[current].productCount} produits
                  </span>
                </div>

                {/* Category name */}
                <h2 className="text-xl sm:text-2xl lg:text-4xl font-extrabold text-white leading-tight drop-shadow-lg">
                  {slides[current].name}
                </h2>

                {/* Description */}
                <p className="text-xs sm:text-sm lg:text-base text-white/70 mt-1 sm:mt-2 line-clamp-2 max-w-md">
                  {slides[current].desc}
                </p>

                {/* CTA button */}
                <div className="mt-3 sm:mt-4">
                  <span
                    className="inline-flex items-center gap-2 px-4 sm:px-5 py-2 sm:py-2.5 rounded-lg text-xs sm:text-sm font-bold text-white transition-transform group-hover:scale-105"
                    style={{ backgroundColor: slides[current].color }}
                  >
                    Explorer
                    <ChevronRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  </span>
                </div>
              </div>
            </div>

            {/* Slide counter — top-right */}
            <div className="absolute top-3 right-3 sm:top-4 sm:right-4 flex items-center gap-1.5 bg-black/60 backdrop-blur-sm rounded-md px-2 py-1">
              <span className="text-[10px] sm:text-xs font-bold text-white">{current + 1}</span>
              <span className="text-[10px] sm:text-xs text-white/40">/</span>
              <span className="text-[10px] sm:text-xs text-white/60">{total}</span>
            </div>
          </div>
        </Link>

        {/* Next slide (peek from right) — hidden on mobile */}
        <div className="hidden lg:block absolute right-0 top-0 bottom-0 w-[12%] opacity-30 overflow-hidden pointer-events-none">
          <div className="relative w-full h-full">
            <Image
              src={getHeroImageUrl(slides[nextIndex].img)}
              alt=""
              fill
              className="object-cover"
              sizes="15vw"
              loading="lazy"
              unoptimized={isCloudinaryUrl(slides[nextIndex].img)}
            />
            <div className="absolute inset-0 bg-black/60" />
            <div className="absolute inset-0 bg-gradient-to-l from-background via-background/80 to-transparent" />
          </div>
        </div>

        {/* Left arrow */}
        <button
          onClick={(e) => { e.stopPropagation(); prev(); }}
          className="absolute left-1 sm:left-2 lg:left-[6%] top-1/2 -translate-y-1/2 z-20 h-10 w-10 sm:h-12 sm:w-12 lg:h-14 lg:w-14 rounded-full bg-black/40 hover:bg-black/70 backdrop-blur-sm text-white flex items-center justify-center transition-all opacity-0 group-hover:opacity-100 hover:scale-110"
          style={{ opacity: isPaused ? 1 : undefined }}
          aria-label="Précédent"
        >
          <ChevronLeft className="h-5 w-5 sm:h-6 sm:w-6" />
        </button>

        {/* Right arrow */}
        <button
          onClick={(e) => { e.stopPropagation(); next(); }}
          className="absolute right-1 sm:right-2 lg:right-[6%] top-1/2 -translate-y-1/2 z-20 h-10 w-10 sm:h-12 sm:w-12 lg:h-14 lg:w-14 rounded-full bg-black/40 hover:bg-black/70 backdrop-blur-sm text-white flex items-center justify-center transition-all opacity-0 group-hover:opacity-100 hover:scale-110"
          style={{ opacity: isPaused ? 1 : undefined }}
          aria-label="Suivant"
        >
          <ChevronRight className="h-5 w-5 sm:h-6 sm:w-6" />
        </button>

        {/* Bottom dots indicator */}
        <div className="absolute bottom-3 sm:bottom-4 left-1/2 -translate-x-1/2 flex items-center gap-1.5 z-20">
          {slides.map((slide, i) => (
            <button
              key={slide.id}
              onClick={(e) => { e.stopPropagation(); goTo(i); }}
              className="transition-all duration-300 rounded-full"
              style={{
                width: i === current ? '24px' : '8px',
                height: '8px',
                backgroundColor: i === current ? slide.color : 'rgba(255,255,255,0.35)',
                opacity: i === current ? 1 : 0.7,
              }}
              aria-label={`Catégorie ${i + 1}`}
            />
          ))}
        </div>
      </div>

      {/* Progress bar — Twitch-style auto-play indicator */}
      <div className="w-full h-[3px] bg-black/20">
        <div
          className="h-full transition-all"
          style={{
            width: isPaused ? `${((current + 1) / total) * 100}%` : undefined,
            backgroundColor: slides[current]?.color || '#f97316',
            animation: isPaused ? 'none' : `progressBar 6s linear`,
          }}
        />
      </div>

      <style jsx>{`
        @keyframes progressBar {
          from { width: 0%; }
          to { width: 100%; }
        }
      `}</style>
    </section>
  );
}
