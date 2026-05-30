'use client';

import { Plus, Tag } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Product } from '@/lib/data';
import { useStore } from '@/lib/store';
import { motion } from 'framer-motion';
import { toast } from 'sonner';

interface ProductCardProps {
  product: Product;
}

const badgeColors: Record<string, string> = {
  'Populaire': 'bg-thunder-accent/20 text-thunder-accent-light border-thunder-accent/30',
  'Nouveau': 'bg-green-500/20 text-green-400 border-green-500/30',
  'Best-seller': 'bg-amber-500/20 text-amber-400 border-amber-500/30',
  'Édition limitée': 'bg-rose-500/20 text-rose-400 border-rose-500/30',
  'Promo': 'bg-red-500/20 text-red-400 border-red-500/30',
  'Flash': 'bg-orange-500/20 text-orange-400 border-orange-500/30',
};

export function ProductCard({ product }: ProductCardProps) {
  const { setSelectedProductId, addToCart, getStock, setCartOpen } = useStore();
  const stock = getStock(product.id);
  const isOutOfStock = stock <= 0;
  const hasPromo = product.originalPrice && product.originalPrice > product.price;
  const discount = hasPromo ? Math.round(((product.originalPrice! - product.price) / product.originalPrice!) * 100) : 0;

  const handleAddToCart = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isOutOfStock) return;
    // If product has colors, open modal for color selection
    if (product.colors && product.colors.length > 1) {
      setSelectedProductId(product.id);
      toast.info('Choisissez une couleur et quantité');
      return;
    }
    const defaultColor = product.colors?.[0] ?? { id: 'default', name: 'Standard', img: product.img };
    addToCart({
      id: product.id,
      name: product.name,
      color: defaultColor.id,
      price: product.price,
      img: defaultColor.img,
    });
    toast.success(`"${product.name}" ajouté au panier`);
  };

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -20 }}
      transition={{ duration: 0.3 }}
      className="group relative flex flex-col rounded-xl border border-border bg-card overflow-hidden hover:border-thunder-accent/40 hover:shadow-lg hover:shadow-thunder-accent/5 transition-all cursor-pointer"
      onClick={() => setSelectedProductId(product.id)}
    >
      {/* Image */}
      <div className="relative aspect-square overflow-hidden bg-thunder-surface">
        {product.img && (product.img.startsWith('http') || product.img.startsWith('/')) ? (
          <img
            src={product.img}
            alt={product.name}
            className="h-full w-full object-cover product-img-zoom"
            loading="lazy"
            onError={(e) => {
              const target = e.target as HTMLImageElement;
              target.style.display = 'none';
              if (target.nextElementSibling) {
                (target.nextElementSibling as HTMLElement).style.display = 'flex';
              }
            }}
          />
        ) : null}
        <div
          className={`h-full w-full items-center justify-center text-4xl ${product.img && (product.img.startsWith('http') || product.img.startsWith('/')) ? 'hidden' : 'flex'}`}
        >
          {product.img || '🖨️'}
        </div>

        {/* Promo discount badge */}
        {hasPromo && (
          <Badge
            variant="outline"
            className="absolute top-2 right-2 text-[10px] font-bold bg-red-500/90 text-white border-0 px-2"
          >
            -{discount}%
          </Badge>
        )}

        {/* Badge */}
        {product.badge && (
          <Badge
            variant="outline"
            className={`absolute top-2 left-2 text-[10px] font-semibold ${badgeColors[product.badge] || 'bg-thunder-accent/20 text-thunder-accent-light'}`}
          >
            {product.badge}
          </Badge>
        )}

        {/* Color indicator */}
        {product.colors && product.colors.length > 1 && (
          <div className="absolute bottom-2 left-2 flex gap-1">
            <Badge className="text-[9px] font-medium bg-black/50 text-white border-0 backdrop-blur-sm px-1.5 py-0" variant="outline">
              🎨 {product.colors.length} couleurs
            </Badge>
          </div>
        )}

        {/* Out of stock overlay */}
        {isOutOfStock && (
          <div className="absolute inset-0 bg-background/70 flex items-center justify-center">
            <span className="text-sm font-bold text-destructive bg-destructive/20 px-3 py-1 rounded-full">
              Rupture
            </span>
          </div>
        )}

        {/* Quick add button */}
        {!isOutOfStock && (
          <Button
            size="icon"
            className="absolute bottom-2 right-2 h-8 w-8 rounded-full bg-thunder-accent hover:bg-thunder-accent-light text-white opacity-0 group-hover:opacity-100 transition-opacity shadow-lg"
            onClick={handleAddToCart}
            aria-label={`Ajouter ${product.name} au panier`}
          >
            <Plus className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Info */}
      <div className="flex flex-col gap-1 p-3">
        <h3 className="text-sm font-semibold text-foreground line-clamp-2 leading-tight">
          {product.name}
        </h3>
        <div className="flex items-center gap-2 mt-1">
          <span className="text-base font-bold text-thunder-accent">
            {product.price} TND
          </span>
          {hasPromo && (
            <span className="text-xs text-thunder-dimmed line-through">
              {product.originalPrice} TND
            </span>
          )}
          {stock > 0 && stock <= 3 && (
            <span className="text-[10px] text-amber-500 font-medium ml-auto">
              Plus que {stock}
            </span>
          )}
        </div>
        {/* Promo tag */}
        {hasPromo && (
          <div className="flex items-center gap-1 mt-0.5">
            <Tag className="h-3 w-3 text-red-400" />
            <span className="text-[10px] font-medium text-red-400">
              Économisez {product.originalPrice! - product.price} TND
            </span>
          </div>
        )}
      </div>
    </motion.div>
  );
}
