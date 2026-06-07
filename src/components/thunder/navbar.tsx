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
  { id: 'keychain', labelKey: 'nav.keychain', icon: KeyRound, href: '/categories/porte-cles-flexible' },
  { id: 'homedecor', labelKey: 'nav.homedecor', icon: Paintbrush, href: '/categories/decoration-3d' },
  { id: 'gadgets', labelKey: 'nav.gadgets', icon: Cpu, href: '/categories/gadgets-fidgets' },
  { id: 'custom3d', labelKey: 'nav.custom3d', icon: PenTool, href: '/categories/piece-personnalisee' },
  { id: 'Speciale', labelKey: 'nav.speciale', icon: Gift, href: '/categories/editions-speciales' },
  { id: 'Anime', labelKey: 'nav.anime', icon: Star, href: '/categories/figurines-anime-manga' },
  { id: 'contact', labelKey: 'nav.contact', icon: Phone, href: '#contact' },
];

export function Navbar({ onHomeClick, onContactClick }: NavbarProps) {
  const { getCartCount, setCartOpen, searchQuery, setSearchQuery, mobileSidebarOpen, setMobileSidebarOpen, setAdminOpen, setSelectedCategory } = useStore();
  const { t } = useI18n();
  const cartCount = getCartCount();
  const [searchOpen, setSearchOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const searchContainerRef = useRef<HTMLDivElement>(null);
  const navRef = useRef<HTMLDivElement>(null);

  const navItems = navItemConfig.map(item => ({ ...item, label: t(item.labelKey) }));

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
    <header ref={navRef} className="fixed top-0 left-0 right-0 z-50 border-b border-border bg-background/80 backdrop-blur-xl transition-theme">
      <div className="mx-auto flex h-16 sm:h-18 lg:h-20 max-w-[1600px] items-center gap-1 sm:gap-2 px-2 sm:px-3 lg:px-4">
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

        {/* Logo — bigger text */}
        <Link href="/" className="flex items-center gap-1.5 sm:gap-2 mr-2 sm:mr-3 shrink-0" onClick={onHomeClick}>
          <img src="/logo.png" alt="Thunder 3D" className="h-9 w-9 sm:h-11 sm:w-11 lg:h-13 lg:w-13 rounded-lg" />
          <span className="text-xl sm:text-2xl lg:text-3xl font-extrabold hidden sm:block tracking-tight">
            <span className="text-thunder-accent">Thunder</span>
            <span className="text-foreground">3D</span>
          </span>
        </Link>

        {/* Nav links - desktop — bigger text for readability */}
        <nav className="hidden md:flex items-center gap-1">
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
                }}
                className="flex items-center gap-1.5 text-base lg:text-lg font-medium text-thunder-dimmed hover:text-thunder-accent px-3 py-2 rounded-lg hover:bg-thunder-accent/5 transition-colors whitespace-nowrap"
              >
                <Icon className="h-4.5 w-4.5 lg:h-5 lg:w-5" />
                {item.label}
              </Link>
            );
          })}
        </nav>

        {/* Search — icon only, expands on click */}
        <div ref={searchContainerRef} className="relative ml-auto flex items-center">
          {searchOpen ? (
            <div className="flex items-center gap-2 animate-fadeIn">
              <Input
                ref={searchInputRef}
                placeholder={t('nav.search')}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-40 sm:w-56 h-8 sm:h-9 bg-card border-border focus:border-thunder-accent text-xs sm:text-sm"
                onKeyDown={(e) => {
                  if (e.key === 'Escape') {
                    setSearchOpen(false);
                    setSearchQuery('');
                  }
                }}
              />
              <Button
                variant="ghost"
                size="icon"
                className="h-8 w-8 shrink-0"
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
              className="h-8 w-8 sm:h-9 sm:w-9 shrink-0"
              onClick={() => setSearchOpen(true)}
              aria-label={t('nav.search')}
            >
              <Search className="h-4 w-4 sm:h-5 sm:w-5" />
            </Button>
          )}
        </div>

        <div className="flex items-center gap-0.5 sm:gap-1">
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
            <ShoppingCart className="h-4 w-4 sm:h-5 sm:w-5" />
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
                    if (item.id === 'contact' && window.location.pathname === '/') {
                      e.preventDefault();
                      onContactClick();
                    }
                    setMobileSidebarOpen(false);
                  }}
                  className="flex items-center gap-3 text-base font-medium text-thunder-dimmed hover:text-thunder-accent h-11 px-4 py-2 rounded-lg hover:bg-thunder-accent/5 transition-colors"
                >
                  <Icon className="h-5 w-5" />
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
