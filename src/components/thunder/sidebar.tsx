'use client';

import Link from 'next/link';
import { LayoutGrid, KeyRound, Gift, Paintbrush, Cpu, PenTool, Truck, Home, Sparkles, Star } from 'lucide-react';
import { useStore } from '@/lib/store';
import { useSiteData, type ProductWithRelations } from '@/lib/use-data';
import { cn } from '@/lib/utils';
import { Skeleton } from '@/components/ui/skeleton';
import { useI18n, useTDb } from '@/lib/i18n';
import { getCategorySEOById } from '@/lib/category-seo';

const iconMap: Record<string, React.ElementType> = {
  LayoutGrid,
  KeyRound,
  Gift,
  Paintbrush,
  Cpu,
  PenTool,
  Home,
  Sparkles,
  Star,
};

export function Sidebar() {
  const { categories, products, settings, isProductsLoading } = useSiteData();
  const { selectedCategory, setSelectedCategory } = useStore();
  const { t } = useI18n();
  const tDb = useTDb();

  const getCategoryCount = (catId: string) => {
    if (catId === 'all') return products.length;
    // Case-insensitive match to handle DB inconsistencies like "Speciale" vs "speciale"
    const lowerCat = catId.toLowerCase();
    return products.filter((p) => p.cat.toLowerCase() === lowerCat).length;
  };

  if (isProductsLoading) {
    return (
      <aside className="hidden lg:flex flex-col w-56 shrink-0 border-r border-border bg-card/30 p-4 gap-1 sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto">
        <h3 className="text-xs font-semibold text-thunder-dimmed uppercase tracking-wider mb-2 px-3">
          {t('sidebar.categories')}
        </h3>
        {Array.from({ length: 6 }).map((_, i) => (
          <Skeleton key={i} className="h-9 w-full rounded-lg" />
        ))}
      </aside>
    );
  }

  return (
    <aside className="hidden lg:flex flex-col w-56 shrink-0 border-r border-border bg-card/30 p-4 gap-1 sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto">
      <h3 className="text-xs font-semibold text-thunder-dimmed uppercase tracking-wider mb-2 px-3">
        {t('sidebar.categories')}
      </h3>
      {categories.map((cat) => {
        const Icon = iconMap[cat.icon] || LayoutGrid;
        const isActive = selectedCategory.toLowerCase() === cat.id.toLowerCase();
        const count = getCategoryCount(cat.id);
        return (
          <Link
            key={cat.id}
            href={getCategorySEOById(cat.id) ? `/categories/${getCategorySEOById(cat.id)!.slug}` : `/?cat=${cat.id}`}
            onClick={(e) => {
              // If we're on the homepage, still allow client-side filtering
              if (window.location.pathname === '/') {
                e.preventDefault();
                setSelectedCategory(cat.id);
              }
            }}
            className={cn(
              'flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm transition-all w-full text-left hover:translate-x-0.5 active:scale-[0.98]',
              isActive
                ? 'bg-thunder-accent/15 text-thunder-accent font-medium'
                : 'text-thunder-dimmed hover:bg-thunder-hover hover:text-thunder-text'
            )}
          >
            <Icon className="h-4 w-4 shrink-0" />
            <span className="flex-1 truncate">{tDb(cat, 'name')}</span>
            <span className={cn(
              'text-xs px-1.5 py-0.5 rounded-full',
              isActive ? 'bg-thunder-accent/20 text-thunder-accent' : 'bg-muted text-thunder-dimmed'
            )}>
              {count}
            </span>
          </Link>
        );
      })}

      {/* Free delivery info */}
      <div className="mt-auto pt-4">
        <div className="rounded-xl bg-thunder-green/10 border border-thunder-green/20 p-3">
          <div className="flex items-center gap-2 mb-1">
            <Truck className="h-4 w-4 text-thunder-green" />
            <span className="text-xs font-semibold text-thunder-green">{t('sidebar.freeDelivery')}</span>
          </div>
          <p className="text-xs text-thunder-dimmed">{settings?.freeZones || 'Nabeul Centre, Soliman, Grombalia'}</p>
        </div>
      </div>
    </aside>
  );
}
