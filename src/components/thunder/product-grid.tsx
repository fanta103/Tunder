'use client';

import { useState, useMemo, useEffect } from 'react';
import Link from 'next/link';
import { ArrowUpDown, LayoutGrid } from 'lucide-react';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { useStore } from '@/lib/store';
import { useSiteData, type ProductWithRelations } from '@/lib/use-data';
import { ProductCard } from './product-card';

import { useI18n, useTDb } from '@/lib/i18n';
import { getCategorySEOById } from '@/lib/category-seo';

import type { Product } from '@/lib/data';

// Convert API product to component-friendly format
function toProduct(p: ProductWithRelations): Product {
  return {
    id: p.id,
    name: p.name,
    slug: p.slug,
    nameAr: p.nameAr ?? undefined,
    cat: p.cat,
    price: p.price,
    originalPrice: p.originalPrice ?? undefined,
    img: p.img,
    badge: p.badge || '',
    badgeAr: p.badgeAr ?? undefined,
    desc: p.desc || '',
    descAr: p.descAr ?? undefined,
    stock: p.stock,
    colors: p.colors.map((c) => ({ id: c.colorId, name: c.name, nameAr: c.nameAr ?? undefined, img: c.img })),
    media: (p.media || []).map((m) => ({ type: m.type as 'image' | 'video', url: m.url })),
    order: p.order,
  };
}

export function ProductGrid() {
  const { products: rawProducts, categories, isProductsLoading } = useSiteData();
  const { selectedCategory, searchQuery, sortOrder, initStock } = useStore();
  const setSelectedCategory = useStore((s) => s.setSelectedCategory);
  const setSortOrder = useStore((s) => s.setSortOrder);
  const { t, locale } = useI18n();
  const tDb = useTDb();
  const [visibleCount, setVisibleCount] = useState(12);

  // Convert products
  const products = useMemo(() => rawProducts.map(toProduct).sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.id - b.id), [rawProducts]);

  // Reset visible count when category or search changes
  useEffect(() => {
    setVisibleCount(12);
  }, [selectedCategory, searchQuery]);

  // Initialize stock from server data
  useEffect(() => {
    if (rawProducts.length > 0) {
      const stockMap: Record<number, number> = {};
      rawProducts.forEach((p) => {
        stockMap[p.id] = p.stock;
      });
      initStock(stockMap);
    }
  }, [rawProducts, initStock]);

  const filtered = useMemo(() => {
    let result = [...products];

    // Category filter (case-insensitive to handle DB inconsistencies like "Speciale" vs "speciale")
    if (selectedCategory !== 'all') {
      const lowerCat = selectedCategory.toLowerCase();
      result = result.filter((p) => p.cat.toLowerCase() === lowerCat);
    }

    // Search filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (p) => p.name.toLowerCase().includes(q) || (p.nameAr && p.nameAr.toLowerCase().includes(q)) || p.desc.toLowerCase().includes(q) || (p.descAr && p.descAr.toLowerCase().includes(q))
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
  }, [products, selectedCategory, searchQuery, sortOrder]);

  const visible = filtered.slice(0, visibleCount);
  const hasMore = visibleCount < filtered.length;

  // Mobile category pills derived from API categories
  const mobileCategories = useMemo(() => {
    const emojiMap: Record<string, string> = {
      keychain: '🔑',
      homedecor: '🎨',
      gadgets: '⚙️',
      custom3d: '🛠️',
      Speciale: '✨',
      Anime: '⭐',
    };
    // Short names for mobile (without emoji prefix, compact)
    const shortNameMap: Record<string, string> = {
      keychain: 'Porte-clés',
      homedecor: 'Décoration',
      gadgets: 'Gadgets',
      custom3d: '3D Perso',
      Speciale: 'Spéciale',
      Anime: 'Anime',
    };
    return [
      { id: 'all', name: 'Tous', shortName: 'Tous' },
      ...categories
        .filter((c) => c.id !== 'all')
        .map((c) => ({
          id: c.id,
          name: `${emojiMap[c.id] || ''} ${tDb(c, 'name')}`,
          shortName: `${emojiMap[c.id] || ''} ${shortNameMap[c.id] || tDb(c, 'name')}`,
        })),
    ];
  }, [categories, tDb]);

  if (isProductsLoading) {
    return (
      <div className="flex-1 min-w-0">
        {/* Mobile category pills skeleton */}
        <div className="flex gap-2 overflow-hidden pb-3 mb-4">
          {Array.from({ length: 7 }).map((_, i) => (
            <Skeleton key={i} className="h-9 w-24 rounded-full shrink-0" />
          ))}
        </div>
        {/* Toolbar skeleton */}
        <div className="flex items-center justify-between gap-2 mb-4">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-7 w-32" />
        </div>
        {/* Grid skeleton — matches exact structure of loaded grid to prevent CLS */}
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2 sm:gap-3 lg:gap-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="flex flex-col rounded-xl border border-border overflow-hidden">
              <Skeleton className="aspect-square" />
              <div className="flex flex-col gap-1.5 p-2 sm:p-3">
                <Skeleton className="h-3.5 w-4/5" />
                <Skeleton className="h-4 w-1/2" />
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex-1 min-w-0">
      {/* Toolbar */}
      <div className="flex items-center justify-between gap-2 mb-3 sm:mb-4">
        <div className="flex items-center gap-1.5 sm:gap-2">
          <LayoutGrid className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-thunder-dimmed" />
          <span className="text-xs sm:text-sm text-thunder-dimmed">
            {filtered.length} {locale === 'ar' ? 'منتج' : `produit${filtered.length !== 1 ? 's' : ''}`}
          </span>
        </div>
        <Select value={sortOrder} onValueChange={setSortOrder}>
          <SelectTrigger className="w-32 sm:w-44 h-7 sm:h-8 text-[10px] sm:text-xs bg-card" aria-label={locale === 'ar' ? 'ترتيب المنتجات' : 'Trier les produits'}>
            <ArrowUpDown className="h-3 w-3 mr-1" />
            <SelectValue placeholder="Trier par" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="default">{locale === 'ar' ? 'افتراضي' : 'Défaut'}</SelectItem>
            <SelectItem value="price-asc">{locale === 'ar' ? 'السعر تصاعدي' : 'Prix croissant'}</SelectItem>
            <SelectItem value="price-desc">{locale === 'ar' ? 'السعر تنازلي' : 'Prix décroissant'}</SelectItem>
            <SelectItem value="name-asc">{locale === 'ar' ? 'الاسم أ-ي' : 'Nom A→Z'}</SelectItem>
          </SelectContent>
        </Select>
      </div>

        {/* Category pills — visible on ALL screen sizes */}
        <div className="flex gap-1.5 sm:gap-2 overflow-x-auto pb-2 sm:pb-3 mb-3 sm:mb-4 scrollbar-none -mx-1 px-1">
        {mobileCategories.map((cat) => {
          const seo = getCategorySEOById(cat.id);
          const href = cat.id === 'all' ? '/' : (seo ? `/categories/${seo.slug}` : `/?cat=${cat.id}`);
          const isActive = selectedCategory === cat.id;
          return (
            <Link
              key={cat.id}
              href={href}
              onClick={(e) => {
                // On homepage, filter client-side instead of navigating
                if (cat.id === 'all' || window.location.pathname === '/') {
                  e.preventDefault();
                  setSelectedCategory(cat.id);
                }
              }}
              className={`shrink-0 rounded-full px-3 sm:px-5 py-1.5 sm:py-2.5 text-xs sm:text-base font-semibold transition-all whitespace-nowrap ${
                isActive
                  ? 'bg-thunder-accent text-white shadow-md shadow-thunder-accent/20'
                  : 'bg-card border border-border text-thunder-dimmed hover:border-thunder-accent/40 hover:bg-thunder-accent/5'
              }`}
            >
              <span className="sm:hidden">{cat.shortName || cat.name}</span>
              <span className="hidden sm:inline">{cat.name}</span>
            </Link>
          );
        })}
      </div>

      {/* Grid */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-12 sm:py-16 text-thunder-dimmed">
          <LayoutGrid className="h-10 w-10 sm:h-12 sm:w-12 mb-3 opacity-30" />
          <p className="text-xs sm:text-sm">{locale === 'ar' ? 'لم يتم العثور على منتج' : 'Aucun produit trouvé'}</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-2 sm:gap-3 lg:gap-4">
            {visible.map((product, index) => (
              <ProductCard key={product.id} product={product} priority={index === 0} />
            ))}
          </div>

          {/* Load more */}
          {hasMore && (
            <div className="flex justify-center mt-4 sm:mt-6">
              <Button
                variant="outline"
                size="sm"
                className="border-thunder-accent/30 text-thunder-accent hover:bg-thunder-accent/10 text-xs sm:text-sm"
                onClick={() => setVisibleCount((c) => c + 12)}
              >
                {locale === 'ar' ? 'تحميل المزيد' : 'Charger plus'}
              </Button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
