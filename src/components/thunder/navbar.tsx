'use client';

import { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { Search, ShoppingCart, Menu, X, Home, KeyRound, Gift, Paintbrush, Cpu, PenTool, Phone, Star, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useStore } from '@/lib/store';
import { ThemeToggle } from './theme-toggle';
import { LanguageToggle } from './language-toggle';
import { useI18n } from '@/lib/i18n';

interface NavbarProps {
  onHomeClick: () => void;
  onContactClick: () => void;
}

const navItemConfig = [
  { id: 'home', labelKey: 'nav.home', icon: Home, href: '/' },
  { id: 'keychain', labelKey: 'nav.keychain', icon: KeyRound, href: '/categories/porte-cles-flexible' },
  { id: 'homedecor', labelKey: 'nav.homedecor', icon: Paintbrush, href: '/categories/decoration-3d' },
  { id: 'gadgets', labelKey: 'nav.gadgets', icon: Cpu, href: '/categories/gadgets-fidgets' },
  { id: 'custom3d', labelKey: 'nav.custom3d', icon: PenTool, href: '/categories/piece-personnalisee' },
  { id: 'surmesure', labelKey: 'nav.surmesure', icon: Sparkles, href: '/sur-mesure' },
  { id: 'speciale', labelKey: 'nav.speciale', icon: Gift, href: '/categories/editions-speciales' },
  { id: 'anime', labelKey: 'nav.anime', icon: Star, href: '/categories/figurines-anime-manga' },
  { id: 'contact', labelKey: 'nav.contact', icon: Phone, href: '#contact' },
];

export function Navbar({ onHomeClick, onContactClick }: NavbarProps) {
  const { getCartCount, setCartOpen, searchQuery, setSearchQuery, mobileSidebarOpen, setMobileSidebarOpen, setSelectedCategory } = useStore();
  const { t } = useI18n();
  const router = useRouter();
  const cartCount = getCartCount();
  const [searchOpen, setSearchOpen] = useState(false);
  const [hidden, setHidden] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLDivElement>(null);

  const navItems = navItemConfig.map(item => ({ ...item, label: t(item.labelKey) }));

  // Hide navbar on scroll down, show on scroll up — with smooth animation
  useEffect(() => {
    let lastScrollY = window.scrollY;
    let ticking = false;
    // Don't hide if user is near the top (avoid jitter at page load)
    const TOP_THRESHOLD = 80;
    // Minimum scroll distance before triggering a hide/show
    const SCROLL_DELTA = 10;

    const updateNav = () => {
      const currentScrollY = window.scrollY;
      const scrollingDown = currentScrollY > lastScrollY;

      if (currentScrollY < TOP_THRESHOLD) {
        // Always show at the top
        setHidden(false);
      } else if (Math.abs(currentScrollY - lastScrollY) > SCROLL_DELTA) {
        // Only toggle if scroll delta is significant (avoid micro-jitter)
        setHidden(scrollingDown);
      }
      lastScrollY = currentScrollY;
      ticking = false;
    };

    const onScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(updateNav);
        ticking = true;
      }
    };

    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Never hide the navbar while search or mobile menu is open (UX: user is interacting)
  useEffect(() => {
    if (searchOpen || mobileSidebarOpen) {
      setHidden(false);
    }
  }, [searchOpen, mobileSidebarOpen]);

  // Focus input when search opens
  useEffect(() => {
    if (searchOpen && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [searchOpen]);

  // Close search on outside click
  useEffect(() => {
    if (!searchOpen) return;
    const handleClick = (e: MouseEvent) => {
      if (searchContainerRef.current && !searchContainerRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [searchOpen]);

  // Close mobile nav on outside click
  useEffect(() => {
    if (!mobileSidebarOpen) return;
    const handleClick = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
        setMobileSidebarOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [mobileSidebarOpen, setMobileSidebarOpen]);

  const handleNavClick = (id: string) => {
    if (id === 'home') {
      onHomeClick();
    } else if (id === 'contact') {
      onContactClick();
    }
    setMobileSidebarOpen(false);
  };

  return (
    <header ref={navRef} className={`fixed top-0 left-0 right-0 z-50 border-b border-border bg-background/80 backdrop-blur-xl transition-theme transition-transform duration-300 ease-out ${hidden ? '-translate-y-full' : 'translate-y-0'}`}>
      <div className="mx-auto flex h-16 sm:h-18 lg:h-20 max-w-[1600px] items-center gap-1 sm:gap-2 px-2 sm:px-3 lg:px-4">

        {/* Mobile hamburger */}
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden h-9 w-9 shrink-0"
          onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
          aria-label="Menu"
        >
          {mobileSidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>

        {/* Logo */}
        <Link href="/" className="flex items-center gap-1.5 sm:gap-2 mr-1 sm:mr-2 shrink-0" onClick={onHomeClick}>
          <div className="relative">
            <Image src="/logo.png" alt="Thunder 3D" width={40} height={40} priority className="h-9 w-9 sm:h-11 sm:w-11 lg:h-12 lg:w-12 drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)] dark:drop-shadow-none" />
          </div>
          <span className="text-xl sm:text-2xl lg:text-3xl font-extrabold hidden sm:block tracking-tight">
            <span className="text-foreground dark:text-foreground">Thunder</span>
            <span className="bg-gradient-to-br from-amber-600 via-yellow-500 to-amber-700 bg-clip-text text-transparent drop-shadow-sm" style={{ filter: 'drop-shadow(0 1px 1px rgba(0,0,0,0.3))' }}>3D</span>
          </span>
        </Link>

        {/* Nav links - desktop — text only, compact */}
        <nav className="hidden lg:flex items-center flex-1 min-w-0">
          {navItems.map((item) => {
            return (
              <Link
                key={item.id}
                href={item.href}
                onClick={(e) => {
                  if (item.id === 'home' && window.location.pathname === '/') {
                    e.preventDefault();
                    onHomeClick();
                  }
                  if (item.id === 'contact' && window.location.pathname === '/') {
                    e.preventDefault();
                    onContactClick();
                  }
                }}
                className="text-[13px] font-medium text-thunder-dimmed hover:text-thunder-accent px-1.5 xl:px-2 py-1.5 rounded-lg hover:bg-thunder-accent/5 transition-colors whitespace-nowrap"
              >
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Search — right side, before action buttons */}
        <div ref={searchContainerRef} className="relative flex items-center shrink-0 mr-1">
          {searchOpen ? (
            <div className="flex items-center gap-1.5 animate-fadeIn">
              <Input
                ref={searchInputRef}
                placeholder={t('nav.search')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-36 sm:w-48 lg:w-56 h-9 bg-card border-border focus:border-thunder-accent text-sm"
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setSearchOpen(false);
                    setSearchQuery('');
                  } else if (e.key === 'Enter') {
                    e.preventDefault();
                    // Filter products on the homepage in real-time (no navigation).
                    // The product-grid.tsx component already listens to searchQuery
                    // from the global store and filters accordingly.
                    // Just close the search dropdown so the user sees the results.
                    setSearchOpen(false);

                    // Scroll to the product grid section so the user sees the results
                    // immediately without having to scroll down manually.
                    // IMPORTANT: use Lenis's scrollTo (not native scrollIntoView),
                    // because Lenis intercepts native scrolls and would conflict
                    // (causing the "haut-down" jittery behavior the user reported).
                    const scrollToExplorer = () => {
                      const explorer = document.getElementById('explorer');
                      if (!explorer) return;
                      const targetY = explorer.getBoundingClientRect().top + window.scrollY - 80; // 80px navbar offset

                      const lenis = (window as any).__lenis;
                      if (lenis) {
                        // Lenis-powered smooth scroll (single, clean animation)
                        lenis.scrollTo(targetY, { duration: 1.2 });
                      } else {
                        // Fallback for users with prefers-reduced-motion (Lenis disabled)
                        window.scrollTo({ top: targetY, behavior: 'smooth' });
                      }
                    };

                    if (window.location.pathname !== '/') {
                      // Navigate to homepage first, then scroll after the page loads.
                      // router.push() returns void in App Router, so we use a timeout
                      // to wait for the homepage to mount + render the product grid.
                      router.push('/');
                      setTimeout(scrollToExplorer, 500);
                    } else {
                      scrollToExplorer();
                    }
                  }
                }}
              />
              <Button
                variant="ghost"
                size="icon"
                className="h-9 w-9 shrink-0"
                onClick={() => {
                  setSearchOpen(false);
                  setSearchQuery('');
                }}
                aria-label="Fermer recherche"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <Button
              variant="ghost"
              size="icon"
              className="h-9 w-9 shrink-0"
              onClick={() => setSearchOpen(true)}
              aria-label={t('nav.search')}
            >
              <Search className="h-5 w-5" />
            </Button>
          )}
        </div>

        {/* Right side actions — always visible */}
        <div className="flex items-center gap-1 sm:gap-1.5 ml-auto shrink-0">
          <LanguageToggle />
          <ThemeToggle />

          {/* Cart */}
          <Button
            variant="ghost"
            size="icon"
            className="relative h-9 w-9"
            onClick={() => setCartOpen(true)}
            aria-label={t('nav.cart')}
          >
            <ShoppingCart className="h-5 w-5" />
            {cartCount > 0 && (
              <Badge className="absolute -top-1 -right-1 h-5 min-w-5 px-1 bg-thunder-accent text-white text-[10px] flex items-center justify-center badge-glow">
                {cartCount}
              </Badge>
            )}
          </Button>
        </div>
      </div>

      {/* Mobile nav menu — full-width, single column for full names */}
      {mobileSidebarOpen && (
        <div className="lg:hidden border-t border-border bg-background/95 backdrop-blur-xl shadow-xl max-h-[70vh] overflow-y-auto">
          <div className="flex flex-col p-2 sm:p-3 gap-0.5">
            {navItems.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.id}
                  href={item.href}
                  onClick={(e) => {
                    if (item.id === 'home' && window.location.pathname === '/') {
                      e.preventDefault();
                      onHomeClick();
                    }
                    if (item.id === 'contact' && window.location.pathname === '/') {
                      e.preventDefault();
                      onContactClick();
                    }
                    setMobileSidebarOpen(false);
                  }}
                  className="flex items-center gap-3 text-sm font-medium text-thunder-dimmed hover:text-thunder-accent px-3 py-2.5 rounded-lg hover:bg-thunder-accent/5 transition-colors"
                >
                  <div className="h-8 w-8 rounded-lg bg-thunder-accent/10 flex items-center justify-center shrink-0">
                    <Icon className="h-4 w-4 text-thunder-accent" />
                  </div>
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}
