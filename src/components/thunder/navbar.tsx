'use client';

import { useState } from 'react';
import { Zap, Search, ShoppingCart, Menu, X, Sparkles, Film, Phone, Settings } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { useStore } from '@/lib/store';
import { ThemeToggle } from './theme-toggle';

interface NavbarProps {
  onExploreClick: () => void;
  onReelsClick: () => void;
  onContactClick: () => void;
}

export function Navbar({ onExploreClick, onReelsClick, onContactClick }: NavbarProps) {
  const { getCartCount, setCartOpen, searchQuery, setSearchQuery, mobileSidebarOpen, setMobileSidebarOpen, setAdminOpen } = useStore();
  const cartCount = getCartCount();
  const [searchFocused, setSearchFocused] = useState(false);

  return (
    <header className="fixed top-0 left-0 right-0 z-50 border-b border-border bg-background/80 backdrop-blur-xl transition-theme">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-2 px-4">
        {/* Mobile hamburger */}
        <Button
          variant="ghost"
          size="icon"
          className="lg:hidden h-9 w-9"
          onClick={() => setMobileSidebarOpen(!mobileSidebarOpen)}
          aria-label="Menu"
        >
          {mobileSidebarOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </Button>

        {/* Logo */}
        <div className="flex items-center gap-2 mr-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-thunder-accent">
            <Zap className="h-5 w-5 text-white" />
          </div>
          <span className="text-lg font-bold hidden sm:block">
            <span className="text-thunder-accent">Thunder</span>
            <span className="text-foreground">3D</span>
          </span>
        </div>

        {/* Search */}
        <div className={`relative flex-1 max-w-md mx-2 transition-all ${searchFocused ? 'scale-[1.02]' : ''}`}>
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-thunder-dimmed" />
          <Input
            placeholder="Rechercher un produit..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            onFocus={() => setSearchFocused(true)}
            onBlur={() => setSearchFocused(false)}
            className="pl-9 h-9 bg-card border-border focus:border-thunder-accent transition-all"
          />
        </div>

        {/* Nav links - desktop */}
        <nav className="hidden md:flex items-center gap-1">
          <Button variant="ghost" size="sm" onClick={onExploreClick} className="text-sm gap-1.5 text-thunder-dimmed hover:text-thunder-accent">
            <Sparkles className="h-4 w-4" />
            Explorer
          </Button>
          <Button variant="ghost" size="sm" onClick={onReelsClick} className="text-sm gap-1.5 text-thunder-dimmed hover:text-thunder-accent">
            <Film className="h-4 w-4" />
            Reels
          </Button>
          <Button variant="ghost" size="sm" onClick={onContactClick} className="text-sm gap-1.5 text-thunder-dimmed hover:text-thunder-accent">
            <Phone className="h-4 w-4" />
            Contact
          </Button>
        </nav>

        <div className="flex items-center gap-1 ml-auto">
          <ThemeToggle />

          {/* Admin button - subtle gear icon */}
          <Button
            variant="ghost"
            size="icon"
            className="h-9 w-9 text-thunder-dimmed/50 hover:text-thunder-accent"
            onClick={() => setAdminOpen(true)}
            aria-label="Administration"
          >
            <Settings className="h-4 w-4" />
          </Button>

          {/* Cart */}
          <Button
            variant="ghost"
            size="icon"
            className="relative h-9 w-9"
            onClick={() => setCartOpen(true)}
            aria-label="Panier"
          >
            <ShoppingCart className="h-4 w-4" />
            {cartCount > 0 && (
              <Badge className="absolute -top-1 -right-1 h-5 min-w-5 px-1 bg-thunder-accent text-white text-[10px] flex items-center justify-center badge-glow">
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
            Commander
          </Button>
        </div>
      </div>
    </header>
  );
}
