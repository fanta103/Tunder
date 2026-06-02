'use client';

import { useRef, useCallback } from 'react';
import { Navbar } from '@/components/thunder/navbar';
import { HeroCarousel } from '@/components/thunder/hero-carousel';
import { PackSpeciale } from '@/components/thunder/pack-speciale';
import { FlashBanner } from '@/components/thunder/flash-banner';
import { Sidebar } from '@/components/thunder/sidebar';
import { ProductGrid } from '@/components/thunder/product-grid';
import { CartDrawer } from '@/components/thunder/cart-drawer';
import { ProductModal } from '@/components/thunder/product-modal';
import { ReelsSection } from '@/components/thunder/reels-section';
import { TestimonialsSection } from '@/components/thunder/testimonials-section';
import { ContactSection } from '@/components/thunder/contact-section';
import { Footer } from '@/components/thunder/footer';
import { WhatsAppButton } from '@/components/thunder/whatsapp-button';
import { Chatbot } from '@/components/thunder/chatbot';
import { AdminDashboard } from '@/components/thunder/admin-dashboard';
import { AbandonedCartPopup } from '@/components/thunder/abandoned-cart-popup';
import { useStore } from '@/lib/store';

export default function Home() {
  const topRef = useRef<HTMLDivElement>(null);
  const contactRef = useRef<HTMLDivElement>(null);
  const { adminOpen, setAdminOpen } = useStore();

  const scrollToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const scrollToContact = useCallback(() => {
    contactRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  return (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      {/* Anchor for scroll to top */}
      <div ref={topRef} />

      {/* Navbar */}
      <Navbar
        onHomeClick={scrollToTop}
        onContactClick={scrollToContact}
      />

      {/* Main content */}
      <main className="flex-1 pt-16">
        {/* Hero section */}
        <div className="mx-auto max-w-7xl px-3 sm:px-4 pt-3 sm:pt-4">
          <HeroCarousel onCategoryClick={() => {
            const el = document.getElementById('explorer');
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }} />
        </div>

        {/* Flash Banner - Offre d'ouverture */}
        <div className="mx-auto max-w-7xl px-3 sm:px-4 mt-3 sm:mt-4">
          <FlashBanner />
        </div>

        {/* Pack Spéciale */}
        <div className="mx-auto max-w-7xl px-3 sm:px-4 mt-3 sm:mt-4">
          <PackSpeciale />
        </div>

        {/* Product section */}
        <div id="explorer" className="mx-auto max-w-7xl px-3 sm:px-4 py-4 sm:py-6">
          <div className="flex gap-4">
            <Sidebar />
            <ProductGrid />
          </div>
        </div>

        {/* Reels section */}
        <div className="mx-auto max-w-7xl px-3 sm:px-4">
          <ReelsSection />
        </div>

        {/* Testimonials section - AFTER reels */}
        <div className="mx-auto max-w-7xl px-3 sm:px-4">
          <TestimonialsSection />
        </div>

        {/* Contact section */}
        <div ref={contactRef} className="mx-auto max-w-7xl px-3 sm:px-4">
          <ContactSection />
        </div>
      </main>

      {/* Footer */}
      <Footer />

      {/* Floating elements */}
      <WhatsAppButton />
      <Chatbot />
      <CartDrawer />
      <ProductModal />
      <AbandonedCartPopup />

      {/* Admin Dashboard */}
      <AdminDashboard open={adminOpen} onOpenChange={setAdminOpen} />
    </div>
  );
}
