'use client';

import { useRef, useCallback } from 'react';
import Link from 'next/link';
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

interface HomeClientProps {
  products: any[];
  categories: any[];
}

export function HomeClient({ products, categories }: HomeClientProps) {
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

      {/* SEO: Visible H1 for search engines */}
      <div className="mx-auto max-w-7xl px-3 sm:px-4 pt-2">
        <h1 className="text-lg sm:text-xl font-bold text-foreground">
          Impression 3D Tunisie — <span className="text-thunder-accent">Thunder 3D</span>
        </h1>
        <p className="text-xs sm:text-sm text-thunder-dimmed mt-1">
          Boutique N°1 de gadgets imprimés en 3D en Tunisie. Porte-clés flexibles, décoration, fidgets et produits personnalisés.
        </p>
      </div>

      {/* SEO: Structured content for search engines (visually hidden but accessible) */}
      <section className="sr-only">
        <h2>Nos produits d'impression 3D en Tunisie</h2>
        <ul>
          {products.map((product) => (
            <li key={product.id}>
              <Link href={`/products/${product.slug}`}>
                {product.name} — Impression 3D Tunisie — {product.price} TND
                {product.originalPrice && product.originalPrice > product.price ? ` (was ${product.originalPrice} TND)` : ''}
                {product.badge ? ` [${product.badge}]` : ''}
              </Link>
              {product.desc && <p>{product.desc}</p>}
            </li>
          ))}
        </ul>
        <h2>Nos catégories d'impression 3D</h2>
        <ul>
          {categories.map((cat: any) => (
            <li key={cat.id}>
              <Link href={`/?cat=${cat.id}`}>{cat.name} — Thunder 3D Tunisie</Link>
            </li>
          ))}
        </ul>
        <h2>Livraison impression 3D en Tunisie</h2>
        <p>
          Thunder 3D livre partout en Tunisie. Livraison gratuite dans certaines zones, 
          livraison payante à 8 TND dans les autres régions. Paiement à la livraison disponible.
        </p>
        <h2>Pourquoi choisir Thunder 3D pour votre impression 3D en Tunisie ?</h2>
        <ul>
          <li>Impression 3D de haute qualité en Tunisie</li>
          <li>Designs uniques et personnalisés</li>
          <li>Livraison rapide partout en Tunisie</li>
          <li>Paiement à la livraison</li>
          <li>Service client réactif via WhatsApp</li>
        </ul>
      </section>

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
