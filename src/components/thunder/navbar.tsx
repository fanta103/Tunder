'use client';

import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { Zap, Search, ShoppingCart, Menu, X, Settings, Home, KeyRound, Gift, Paintbrush, Cpu, PenTool, Phone, Star } from 'lucide-react';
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
  { id: 'keychain', labelKey: 'nav.keychain', icon: KeyRound, href: '/?cat=keychain' },
  { id: 'homedecor', labelKey: 'nav.homedecor', icon: Paintbrush, href: '/?cat=homedecor' },
  { id: 'gadgets', labelKey: 'nav.gadgets', icon: Cpu, href: '/?cat=gadgets' },
  { id: 'custom3d', labelKey: 'nav.custom3d', icon: PenTool, href: '/?cat=custom3d' },
  { id: 'Speciale', labelKey: 'nav.speciale', icon: Gift, href: '/?cat=Speciale' },
  { id: 'Anime', labelKey: 'nav.anime', icon: Star, href: '/?cat=Anime' },
  { id: 'contact', labelKey: 'nav.contact', icon: Phone, href: '#contact' },
];

export function Navbar({ onHomeClick, onContactClick }: NavbarProps) {
  const { getCartCount, setCartOpen, searchQuery, setSearchQuery, mobileSidebarOpen, setMobileSidebarOpen, setAdminOpen, setSelectedCategory } = useStore();
  const { t } = useI18n();
  const cartCount = getCartCount();
  const [searchFocused, setSearchFocused] = useState(false);
  const navRef = useRef<HTMLDivElement>(null);

  const navItems = navItemConfig.map(item => ({ ...item, label: t(item.labelKey) }));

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
    // Set the selected category for client-side filtering
    if (id !== 'home' && id !== 'contact') {
      setSelectedCategory(id);
    }
    if (id === 'home') {
      onHomeClick();
    } else if (id === 'contact') {
      onContactClick();
    } else {
      // Scroll to products section
      const el = document.getElementById('explorer');
      if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <header ref={navRef} className="fixed top-0 left-0 right-0 z-50 border-b border-border bg-background/80 backdrop-blur-xl transition-theme">
      <div className="mx-auto flex h-14 sm:h-16 max-w-7xl items-center gap-1 sm:gap-2 px-2 sm:px-4">
        {/* Mobile hamburger */}
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden h-8 w-8 sm:h-9 sm:w-9"
          onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
          aria-label="Menu"
        >
          {mobileSidebarOpen ? <X className="h-4 w-4 sm:h-5 sm:w-5" /> : <Menu className="h-4 w-4 sm:h-5 sm:w-5" />}
        </Button>

        {/* Logo */}
        <Link href="/" className="flex items-center gap-1.5 sm:gap-2 mr-1 sm:mr-2 shrink-0" onClick={onHomeClick}>
          <div className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-lg bg-thunder-accent">
            <Zap className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
          </div>
          <span className="text-base sm:text-lg font-bold hidden sm:block">
            <span className="text-thunder-accent">Thunder</span>
            <span className="text-foreground">3D</span>
          </span>
        </Link>

        {/* Nav links - desktop — Using <Link> for SEO crawlability */}
        <nav className="hidden md:flex items-center gap-0.5">
          {navItems.map((item) => {
            const Icon = item.icon;
            // Use real <Link> for crawlability, with onClick for client-side behavior
            return (
              <Link
                key={item.id}
                href={item.href}
                onClick={(e) => {
                  // For homepage, prevent default and scroll to top
                  if (item.id === 'home' && window.location.pathname === '/') {
                    e.preventDefault();
                    onHomeClick();
                  }
                  // For category links on homepage, prevent navigation and scroll to products
                  if (item.id !== 'home' && item.id !== 'contact' && window.location.pathname === '/') {
                    e.preventDefault();
                    handleNavClick(item.id);
                  }
                  // For contact on homepage
                  if (item.id === 'contact' && window.location.pathname === '/') {
                    e.preventDefault();
                    onContactClick();
                  }
                }}
                className="flex items-center gap-1 text-xs text-thunder-dimmed hover:text-thunder-accent px-2 py-1.5 rounded-md hover:bg-thunder-accent/5 transition-colors"
              >
                <Icon className="h-3.5 w-3.5" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Search */}
        <div className={`relative flex-1 max-w-xs mx-1 sm:mx-2 transition-all ${searchFocused ? 'scale-[1.02]' : ''}`}>
          <Search className="absolute left-2 sm:left-3 top-1/2 h-3.5 w-3.5 sm:h-4 sm:w-4 -translate-y-1/2 text-thunder-dimmed" />
          <Input
            placeholder={t('nav.search')}
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            className="pl-7 sm:pl-9 h-8 sm:h-9 bg-card border-border focus:border-thunder-accent transition-all text-xs sm:text-sm"
          />
        </div>

        <div className="flex items-center gap-0.5 sm:gap-1 ml-auto">
          <LanguageToggle />
          <ThemeToggle />

          {/* Admin button - subtle gear icon */}
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 sm:h-9 sm:w-9 text-thunder-dimmed/20 hover:text-thunder-accent opacity-20 hover:opacity-100 transition-opacity"
            onClick={() => setAdminOpen(true)}
            aria-label="Administration"
          >
            <Settings className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
          </Button>

          {/* Cart */}
          <Button
            variant="ghost"
            size="icon"
            className="relative h-8 w-8 sm:h-9 sm:w-9"
            onClick={() => setCartOpen(true)}
            aria-label={t('nav.cart')}
          >
            <ShoppingCart className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            {cartCount > 0 && (
              <Badge className="absolute -top-1 -right-1 h-4 min-w-4 sm:h-5 sm:min-w-5 px-0.5 sm:px-1 bg-thunder-accent text-white text-[9px] sm:text-[10px] flex items-center justify-center badge-glow">
                {cartCount}
              </Badge>
            )}
          </Button>

          {/* Commander button - desktop */}
          <Button
            size="sm"
            className="hidden lg:flex bg-thunder-accent hover:bg-thunder-accent-light text-white gap-1.5"
            onClick={() => setCartOpen(true)}
          >
            <ShoppingCart className="h-4 w-4" />
            {t('nav.commander')}
          </Button>
        </div>
      </div>

      {/* Mobile nav menu — Using <Link> for crawlability */}
      {mobileSidebarOpen && (
        <div className="md:hidden border-t border-border bg-background/95 backdrop-blur-xl">
          <div className="flex flex-col py-2 px-3 sm:px-4 gap-0.5">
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
                    if (item.id !== 'home' && item.id !== 'contact' && window.location.pathname === '/') {
                      e.preventDefault();
                      handleNavClick(item.id);
                    }
                    if (item.id === 'contact' && window.location.pathname === '/') {
                      e.preventDefault();
                      onContactClick();
                    }
                    setMobileSidebarOpen(false);
                  }}
                  className="flex items-center gap-2 text-xs sm:text-sm text-thunder-dimmed hover:text-thunder-accent h-9 px-3 py-2 rounded-md hover:bg-thunder-accent/5 transition-colors"
                >
                  <Icon className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  {item.label}
                </Link>
              );
            })}
          </div>
        </div>
      )}
    </header>
  );
}
