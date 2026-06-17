'use client';

import { useRef, useCallback } from 'react';
import dynamic from 'next/dynamic';
import { HydrationBoundary, DehydratedState } from '@tanstack/react-query';
import { Navbar } from '@/components/thunder/navbar';
import { HeroCarousel } from '@/components/thunder/hero-carousel';
import { PackSpeciale } from '@/components/thunder/pack-speciale';
import { Sidebar } from '@/components/thunder/sidebar';
import { ProductGrid } from '@/components/thunder/product-grid';
import { Footer } from '@/components/thunder/footer';
import { WhatsAppButton } from '@/components/thunder/whatsapp-button';
import { useStore } from '@/lib/store';

// Dynamic imports for heavy/below-fold components — saves ~150KB+ from initial bundle
const CartDrawer = dynamic(
  () => import('@/components/thunder/cart-drawer').then((mod) => ({ default: mod.CartDrawer })),
  { ssr: false }
);
const ProductModal = dynamic(
  () => import('@/components/thunder/product-modal').then((mod) => ({ default: mod.ProductModal })),
  { ssr: false }
);
const ReelsSection = dynamic(
  () => import('@/components/thunder/reels-section').then((mod) => ({ default: mod.ReelsSection })),
  { loading: () => <div className="py-6 sm:py-8" style={{ minHeight: '320px' }} /> }
);
const CustomOrdersShowcase = dynamic(
  () => import('@/components/thunder/custom-orders-showcase').then((mod) => ({ default: mod.CustomOrdersShowcase })),
  { loading: () => <div className="py-6 sm:py-8" style={{ minHeight: '320px' }} /> }
);
const TestimonialsSection = dynamic(
  () => import('@/components/thunder/testimonials-section').then((mod) => ({ default: mod.TestimonialsSection })),
  { loading: () => <div className="py-8 sm:py-12" style={{ minHeight: '280px' }} /> }
);
const ContactSection = dynamic(
  () => import('@/components/thunder/contact-section').then((mod) => ({ default: mod.ContactSection })),
  { loading: () => <div className="py-6 sm:py-8" style={{ minHeight: '400px' }} /> }
);
const Chatbot = dynamic(
  () => import('@/components/thunder/chatbot').then((mod) => ({ default: mod.Chatbot })),
  { ssr: false }
);
const AdminDashboard = dynamic(
  () => import('@/components/thunder/admin-dashboard').then((mod) => ({ default: mod.AdminDashboard })),
  { ssr: false }
);
const AbandonedCartPopup = dynamic(
  () => import('@/components/thunder/abandoned-cart-popup').then((mod) => ({ default: mod.AbandonedCartPopup })),
  { ssr: false }
);

interface HomeClientProps {
  /** Dehydrated React Query state from server — pre-populates cache to eliminate loading states */
  dehydratedState?: DehydratedState;
}

export function HomeClient({ dehydratedState }: HomeClientProps) {
  const topRef = useRef<HTMLDivElement>(null);
  const contactRef = useRef<HTMLDivElement>(null);
  const { adminOpen, setAdminOpen } = useStore();

  const scrollToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const scrollToContact = useCallback(() => {
    contactRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }, []);

  const content = (
    <div className="min-h-screen flex flex-col bg-background text-foreground">
      {/* Anchor for scroll to top */}
      <div ref={topRef} />

      {/* Navbar */}
      <Navbar
        onHomeClick={scrollToTop}
        onContactClick={scrollToContact}
      />

      {/* SEO: Visible H1 for search engines */}
      <div className="px-2 sm:px-3 lg:px-4 pt-2">
        <h1 className="text-lg sm:text-xl font-bold text-foreground">
          Impression 3D Tunisie — <span className="text-thunder-accent">Thunder 3D</span>
        </h1>
        <p className="sr-only">
          Boutique N°1 de gadgets imprimés en 3D en Tunisie. Porte-clés flexibles, décoration, fidgets et produits personnalisés.
        </p>
      </div>

      {/* Main content */}
      <main id="main-content" className="flex-1 pt-16 sm:pt-[72px] lg:pt-20">
        {/* Hero section — full width, no container constraints */}
        <div className="pt-3 sm:pt-4">
          <HeroCarousel onCategoryClick={() => {
            const el = document.getElementById('explorer');
            if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }} />
        </div>

        {/* Pack Spéciale - VRAI bord à bord, zero padding */}
        <div className="mt-3 sm:mt-4">
          <PackSpeciale />
        </div>

        {/* Product section — bord à bord with max-width for readability */}
        <div id="explorer" className="px-2 sm:px-3 lg:px-4 py-4 sm:py-6">
          <div className="max-w-[1600px] mx-auto">
            <ProductGrid />
          </div>
        </div>

        {/* Reels section - true bord à bord, no horizontal padding */}
        <div className="">
          <ReelsSection />
        </div>

        {/* Custom orders (sur-mesure) showcase */}
        <CustomOrdersShowcase />

        {/* Testimonials section */}
        <div className="px-2 sm:px-3 lg:px-4">
          <TestimonialsSection />
        </div>

        {/* Contact section */}
        <div ref={contactRef} className="px-2 sm:px-3 lg:px-4">
          <ContactSection />
        </div>
      </main>

      {/* Footer */}
      <Footer />

      {/* Floating elements — all dynamically loaded */}
      <WhatsAppButton />
      <Chatbot />
      <CartDrawer />
      <ProductModal />
      <AbandonedCartPopup />

      {/* Admin Dashboard — huge component, only loads on demand */}
      <AdminDashboard open={adminOpen} onOpenChange={setAdminOpen} />
    </div>
  );

  // Wrap with HydrationBoundary if server provided pre-fetched data
  if (dehydratedState) {
    return (
      <HydrationBoundary state={dehydratedState}>
        {content}
      </HydrationBoundary>
    );
  }

  return content;
}
