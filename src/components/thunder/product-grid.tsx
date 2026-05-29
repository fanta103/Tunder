'use client';

import { useState, useMemo } from 'react';
import { ArrowUpDown, LayoutGrid } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { products } from '@/lib/data';
import { useStore } from '@/lib/store';
import { ProductCard } from './product-card';
import { AnimatePresence } from 'framer-motion';

export function ProductGrid() {
  const { selectedCategory, searchQuery, sortOrder } = useStore();
  const setSelectedCategory = useStore((s) => s.setSelectedCategory);
  const setSortOrder = useStore((s) => s.setSortOrder);
  const [visibleCount, setVisibleCount] = useState(8);

  const filtered = useMemo(() => {
    let result = [...products];

    // Category filter
    if (selectedCategory !== 'all') {
      result = result.filter((p) => p.cat === selectedCategory);
    }

    // Search filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (p) => p.name.toLowerCase().includes(q) || p.desc.toLowerCase().includes(q)
      );
    }

    // Sort
    switch (sortOrder) {
      case 'price-asc':
        result.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        result.sort((a, b) => b.price - a.price);
        break;
      case 'name-asc':
        result.sort((a, b) => a.name.localeCompare(b.name));
        break;
      default:
        break;
    }

    return result;
  }, [selectedCategory, searchQuery, sortOrder]);

  const visible = filtered.slice(0, visibleCount);
  const hasMore = visibleCount < filtered.length;

  return (
    <div className="flex-1 min-w-0">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-2">
          <LayoutGrid className="h-4 w-4 text-thunder-dimmed" />
          <span className="text-sm text-thunder-dimmed">
            {filtered.length} produit{filtered.length !== 1 ? 's' : ''}
          </span>
        </div>
        <Select value={sortOrder} onValueChange={setSortOrder}>
          <SelectTrigger className="w-44 h-8 text-xs bg-card">
            <ArrowUpDown className="h-3 w-3 mr-1" />
            <SelectValue placeholder="Trier par" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="default">Défaut</SelectItem>
            <SelectItem value="price-asc">Prix croissant</SelectItem>
            <SelectItem value="price-desc">Prix décroissant</SelectItem>
            <SelectItem value="name-asc">Nom A→Z</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Mobile category pills */}
      <div className="flex gap-2 overflow-x-auto pb-3 mb-4 lg:hidden scrollbar-none">
        {[
          { id: 'all', name: 'Tous' },
          { id: 'keychain', name: '🔑 Porte-clés' },
          { id: 'cupholder', name: '☕ Supports tasses' },
          { id: 'clicker', name: '👆 Clickers' },
          { id: 'cube', name: '🧊 Cubes' },
          { id: 'fidget', name: '✋ Fidgets' },
          { id: 'homedecor', name: '🏠 Déco' },
          { id: 'mobile', name: '📱 Mobile' },
        ].map((cat) => (
          <button
            key={cat.id}
            onClick={() => setSelectedCategory(cat.id)}
            className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-medium transition-all whitespace-nowrap ${
              selectedCategory === cat.id
                ? 'bg-thunder-accent text-white'
                : 'bg-card border border-border text-thunder-dimmed hover:border-thunder-accent/40'
            }`}
          >
            {cat.name}
          </button>
        ))}
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-16 text-thunder-dimmed">
          <LayoutGrid className="h-12 w-12 mb-3 opacity-30" />
          <p className="text-sm">Aucun produit trouvé</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
            <AnimatePresence mode="popLayout">
              {visible.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </AnimatePresence>
          </div>

          {/* Load more */}
          {hasMore && (
            <div className="flex justify-center mt-6">
              <Button
                variant="outline"
                className="border-thunder-accent/30 text-thunder-accent hover:bg-thunder-accent/10"
                onClick={() => setVisibleCount((c) => c + 8)}
              >
                Charger plus
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
