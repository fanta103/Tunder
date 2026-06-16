'use client';

import { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Search, X, ArrowUpDown, PackageSearch } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { ProductCard } from '@/components/thunder/product-card';
import { useSiteData, type ProductWithRelations } from '@/lib/use-data';
import { useI18n } from '@/lib/i18n';
import { getCategorySEOById } from '@/lib/category-seo';
import type { Product } from '@/lib/data';
import Link from 'next/link';

// Convert API product to component-friendly format (same as product-grid.tsx)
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

interface SearchClientProps {
  initialQuery: string;
}

type SortOrder = 'default' | 'price-asc' | 'price-desc' | 'name-asc';

export function SearchClient({ initialQuery }: SearchClientProps) {
  const router = useRouter();
  const { t, locale, dir } = useI18n();
  const isRTL = dir === 'rtl';

  // Local state (independent from the global store)
  const [query, setQuery] = useState(initialQuery);
  const [sortOrder, setSortOrder] = useState<SortOrder>('default');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // Get products from the shared hook (cached via React Query)
  const { products: rawProducts, categories, isProductsLoading } = useSiteData();

  // Sync the URL when the user types (debounced would be even better, but for now: update on submit)
  // We keep the URL in sync only on initial mount — subsequent typing stays local until Enter
  useEffect(() => {
    setQuery(initialQuery);
  }, [initialQuery]);

  // Filter products based on query + category + sort
  const filteredProducts = useMemo(() => {
    if (!rawProducts || rawProducts.length === 0) return [];

    let result = [...rawProducts];

    // Search filter (matches name, nameAr, desc, descAr — same logic as the homepage grid)
    if (query.trim()) {
      const q = query.toLowerCase();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          (p.nameAr && p.nameAr.toLowerCase().includes(q)) ||
          (p.desc || '').toLowerCase().includes(q) ||
          (p.descAr || '').toLowerCase().includes(q)
      );
    }

    // Category filter
    if (selectedCategory !== 'all') {
      result = result.filter((p) => p.cat === selectedCategory);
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
        // Default: keep original order
        break;
    }

    return result;
  }, [rawProducts, query, selectedCategory, sortOrder]);

  // Categories that actually have results (for the filter sidebar)
  const categoriesWithResults = useMemo(() => {
    if (!query.trim()) return categories;
    const q = query.toLowerCase();
    const matchingCats = new Set(
      rawProducts
        .filter(
          (p) =>
            p.name.toLowerCase().includes(q) ||
            (p.nameAr && p.nameAr.toLowerCase().includes(q)) ||
            (p.desc || '').toLowerCase().includes(q) ||
            (p.descAr || '').toLowerCase().includes(q)
        )
        .map((p) => p.cat)
    );
    return categories.filter((c) => matchingCats.has(c.id));
  }, [rawProducts, query, categories]);

  // Handle Enter key — update the URL (so the search is shareable/bookmarkable)
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (trimmed) {
      router.push(`/search?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push('/search');
    }
  };

  // Clear search
  const handleClear = () => {
    setQuery('');
    setSelectedCategory('all');
    setSortOrder('default');
    router.push('/search');
  };

  // Suggested searches when query is empty or no results
  const suggestedSearches = ['lion', 'dragon', 'mario', 'porte-clés', 'fidget', 'porte-cotons', 'support'];

  const isArabic = locale === 'ar';

  return (
    <div className="min-h-screen bg-background text-foreground" dir={dir}>
      <div className="mx-auto max-w-7xl px-3 sm:px-4 pt-20 pb-12">
        {/* Search Header */}
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold mb-3">
            {t('search.title')}
          </h1>

          {/* Search bar */}
          <form onSubmit={handleSubmit} className="relative max-w-2xl">
            <div className="relative">
              <Search className={`absolute ${isRTL ? 'right-3' : 'left-3'} top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground`} />
              <Input
                autoFocus
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t('nav.search')}
                className={`${isRTL ? 'pr-10 pl-10' : 'pl-10 pr-10'} h-12 text-base bg-card border-border focus:border-thunder-accent`}
              />
              {query && (
                <button
                  type="button"
                  onClick={handleClear}
                  className={`absolute ${isRTL ? 'left-3' : 'right-3'} top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors`}
                  aria-label={t('search.clear')}
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>
          </form>
        </div>

        {/* Results header + count */}
        {query.trim() && !isProductsLoading && (
          <div className="flex items-center justify-between flex-wrap gap-3 mb-6 pb-4 border-b border-border">
            <p className="text-sm sm:text-base text-muted-foreground">
              {filteredProducts.length > 0 ? (
                <>
                  <span className="font-semibold text-foreground">{filteredProducts.length}</span>{' '}
                  {t('search.resultsCount')
                    .replace('{n}', String(filteredProducts.length))
                    .replace(/\d+\s*/, '')}
                  {' '}
                  <span className="text-foreground">"{query}"</span>
                </>
              ) : (
                t('search.noResultsFor').replace('{q}', query)
              )}
            </p>

            {filteredProducts.length > 0 && (
              <div className="flex items-center gap-2">
                <ArrowUpDown className="h-4 w-4 text-muted-foreground" />
                <Select value={sortOrder} onValueChange={(v) => setSortOrder(v as SortOrder)}>
                  <SelectTrigger className="w-40 h-9 bg-card">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="default">{t('search.sortDefault')}</SelectItem>
                    <SelectItem value="price-asc">{t('search.sortPriceAsc')}</SelectItem>
                    <SelectItem value="price-desc">{t('search.sortPriceDesc')}</SelectItem>
                    <SelectItem value="name-asc">{t('search.sortNameAsc')}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            )}
          </div>
        )}

        {/* Loading state */}
        {isProductsLoading && (
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
            {Array.from({ length: 8 }).map((_, i) => (
              <Skeleton key={i} className="aspect-square rounded-xl" />
            ))}
          </div>
        )}

        {/* Empty state — no query yet */}
        {!isProductsLoading && !query.trim() && (
          <div className="text-center py-16">
            <PackageSearch className="h-16 w-16 mx-auto mb-4 text-muted-foreground/30" />
            <h2 className="text-xl font-semibold mb-2">{t('search.startSearching')}</h2>
            <p className="text-muted-foreground mb-6">{t('search.startSearchingDesc')}</p>
            <div className="flex flex-wrap gap-2 justify-center max-w-xl mx-auto">
              {suggestedSearches.map((s) => (
                <button
                  key={s}
                  onClick={() => {
                    setQuery(s);
                    router.push(`/search?q=${encodeURIComponent(s)}`);
                  }}
                  className="px-3 py-1.5 text-sm rounded-full bg-card border border-border hover:border-thunder-accent hover:text-thunder-accent transition-colors"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Empty state — no results */}
        {!isProductsLoading && query.trim() && filteredProducts.length === 0 && (
          <div className="text-center py-16">
            <PackageSearch className="h-16 w-16 mx-auto mb-4 text-muted-foreground/30" />
            <h2 className="text-xl font-semibold mb-2">
              {t('search.noResults').replace('{q}', query)}
            </h2>
            <p className="text-muted-foreground mb-6">{t('search.tryOther')}</p>
            <div className="flex flex-wrap gap-2 justify-center max-w-xl mx-auto">
              <span className="text-sm text-muted-foreground self-center mr-2">{t('search.popular')}:</span>
              {suggestedSearches.map((s) => (
                <button
                  key={s}
                  onClick={() => {
                    setQuery(s);
                    router.push(`/search?q=${encodeURIComponent(s)}`);
                  }}
                  className="px-3 py-1.5 text-sm rounded-full bg-card border border-border hover:border-thunder-accent hover:text-thunder-accent transition-colors"
                >
                  {s}
                </button>
              ))}
            </div>
            <div className="mt-8">
              <Link href="/">
                <Button variant="outline" className="gap-2">
                  {t('search.backHome')}
                </Button>
              </Link>
            </div>
          </div>
        )}

        {/* Results grid + category filter sidebar */}
        {!isProductsLoading && filteredProducts.length > 0 && (
          <div className="flex gap-6">
            {/* Category sidebar (desktop only) */}
            {categoriesWithResults.length > 1 && (
              <aside className="hidden lg:block w-56 shrink-0" data-lenis-prevent>
                <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-3 px-3">
                  {t('sidebar.categories')}
                </h3>
                <div className="space-y-1">
                  <button
                    onClick={() => setSelectedCategory('all')}
                    className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors ${
                      selectedCategory === 'all'
                        ? 'bg-thunder-accent/10 text-thunder-accent font-medium'
                        : 'hover:bg-card text-foreground'
                    }`}
                  >
                    {t('search.allCategories')}
                  </button>
                  {categoriesWithResults.map((cat) => {
                    const seo = getCategorySEOById(cat.id);
                    const count = filteredProducts.filter((p) => p.cat === cat.id).length;
                    return (
                      <button
                        key={cat.id}
                        onClick={() => setSelectedCategory(cat.id)}
                        className={`w-full text-left px-3 py-2 rounded-lg text-sm transition-colors flex items-center justify-between ${
                          selectedCategory === cat.id
                            ? 'bg-thunder-accent/10 text-thunder-accent font-medium'
                            : 'hover:bg-card text-foreground'
                        }`}
                      >
                        <span>{isArabic ? (cat.nameAr || cat.name) : cat.name}</span>
                        <span className="text-xs text-muted-foreground">{count}</span>
                      </button>
                    );
                  })}
                </div>
              </aside>
            )}

            {/* Product grid */}
            <div className="flex-1 min-w-0">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-3 xl:grid-cols-4 gap-3 sm:gap-4">
                {filteredProducts.map((product) => (
                  <ProductCard
                    key={product.id}
                    product={toProduct(product)}
                    searchQuery={query}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
