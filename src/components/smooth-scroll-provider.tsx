'use client';

import { useEffect } from 'react';
import Lenis from 'lenis';

/**
 * SmoothScroll provider — wraps the app with Lenis-powered smooth scrolling.
 *
 * Lenis is the same library used by Bugatti, Porsche, and other premium
 * car brands. It provides:
 * - Inertia-based wheel scrolling (smooth deceleration)
 * - Smooth touch scrolling on mobile
 * - Synchronized with requestAnimationFrame (60fps, no jank)
 * - Respects prefers-reduced-motion (accessibility)
 *
 * Usage: just wrap your app with <SmoothScrollProvider>...</SmoothScrollProvider>
 *
 * Tuning (these are the values that feel closest to Bugatti's scroll feel):
 * - lerp: 0.1 (lower = smoother, higher = more responsive)
 * - duration: 1.2s for keyboard/anchor jumps
 * - smoothWheel: true (smooth wheel scrolling)
 * - smoothTouch: false (let mobile use native scrolling for performance)
 */
export function SmoothScrollProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    // Respect users who prefer reduced motion — don't force smooth scrolling
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const lenis = new Lenis({
      lerp: 0.1,
      duration: 1.2,
      smoothWheel: true,
      // smoothTouch: false — keep native touch scrolling for mobile performance
      // (mobile native scrolling is already smooth on modern devices)
      wheelMultiplier: 1,
      touchMultiplier: 1.5,
      // Don't hijack scrolling for these elements (e.g. modals, dropdowns)
      prevent: (node) => {
        // Skip Lenis for elements with data-lenis-prevent attribute
        // (used by modals, scroll areas, dropdowns that need native scroll)
        return node.closest('[data-lenis-prevent]') !== null;
      },
    });

    // Sync Lenis with requestAnimationFrame for smooth 60fps updates
    let rafId: number;
    function raf(time: number) {
      lenis.raf(time);
      rafId = requestAnimationFrame(raf);
    }
    rafId = requestAnimationFrame(raf);

    // Cleanup on unmount
    return () => {
      cancelAnimationFrame(rafId);
      lenis.destroy();
    };
  }, []);

  return <>{children}</>;
}
