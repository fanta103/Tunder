'use client';

import Link from 'next/link';
import Image from 'next/image';
import { getCategorySEOById } from '@/lib/category-seo';
import { getThumbnailUrl, isCloudinaryUrl } from '@/lib/cloudinary';
import { useI18n, useTDb } from '@/lib/i18n';
import type { ChatProduct } from '@/lib/chat/types';

interface ChatProductCardsProps {
  products: ChatProduct[];
  hideCount?: boolean;
}

export function ChatProductCards({ products, hideCount }: ChatProductCardsProps) {
  const { t } = useI18n();
  const tDb = useTDb();

  if (!products.length) return null;

  return (
    <div className="mt-2 space-y-2 w-full max-w-full">
      {!hideCount && (
        <p className="text-[11px] font-medium text-muted-foreground px-0.5">
          {t('chat.productsFound').replace('{n}', String(products.length))}
        </p>
      )}
      <div className="space-y-2">
        {products.map((product) => {
          const categoryLabel =
            getCategorySEOById(product.category)?.name ?? product.category;
          const displayName = tDb(product, 'name') || product.name;

          return (
            <Link
              key={product.slug}
              href={`/products/${product.slug}`}
              className="group flex items-center gap-2.5 rounded-xl border border-border bg-card p-2 transition-all hover:border-thunder-accent/50 hover:shadow-md hover:shadow-thunder-accent/5"
            >
              <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-lg bg-muted">
                {product.img ? (
                  <Image
                    src={getThumbnailUrl(product.img)}
                    alt={displayName}
                    fill
                    className="object-cover transition-transform group-hover:scale-105"
                    sizes="56px"
                    unoptimized={isCloudinaryUrl(product.img)}
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center text-lg">🖨️</div>
                )}
              </div>

              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-foreground group-hover:text-thunder-accent transition-colors">
                  {displayName}
                </p>
                <p className="truncate text-[11px] text-muted-foreground">{categoryLabel}</p>
                {product.lowStock && (
                  <p className="text-[10px] font-medium text-amber-600 mt-0.5">{t('chat.lowStock')}</p>
                )}
                {!product.inStock && (
                  <p className="text-[10px] font-medium text-destructive mt-0.5">{t('product.outOfStock')}</p>
                )}
              </div>

              <div className="shrink-0 text-right">
                <p className="text-sm font-bold text-foreground">{product.price} TND</p>
                {product.originalPrice && product.originalPrice > product.price && (
                  <p className="text-[10px] text-muted-foreground line-through">{product.originalPrice} TND</p>
                )}
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
