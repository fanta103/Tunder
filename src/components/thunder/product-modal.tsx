'use client';

import { useState, useEffect, useMemo } from 'react';
import {
  Dialog,
  DialogContent,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Minus, Plus, ShoppingCart, Mail, Truck, Shield, CreditCard, ChevronLeft, ChevronRight, ZoomIn, MessageCircle, Film } from 'lucide-react';
import { Product } from '@/lib/data';
import { useStore } from '@/lib/store';
import { useSiteData, type ProductWithRelations } from '@/lib/use-data';
import { toast } from 'sonner';

// Convert API product to component-friendly format
function toProduct(p: ProductWithRelations): Product {
  return {
    id: p.id,
    name: p.name,
    cat: p.cat,
    price: p.price,
    originalPrice: p.originalPrice ?? undefined,
    img: p.img,
    badge: p.badge || '',
    desc: p.desc,
    stock: p.stock,
    colors: p.colors.map((c) => ({ id: c.colorId, name: c.name, img: c.img })),
    media: p.media.map((m) => ({ type: m.type as 'image' | 'video', url: m.url })),
  };
}

export function ProductModal() {
  const { products: rawProducts, categories, settings, isLoading } = useSiteData();
  const { selectedProductId, setSelectedProductId, addToCart, getStock, setCartOpen } = useStore();

  const product: Product | undefined = useMemo(() => {
    const raw = rawProducts.find((p) => p.id === selectedProductId);
    return raw ? toProduct(raw) : undefined;
  }, [rawProducts, selectedProductId]);

  const [selectedColor, setSelectedColor] = useState<string>('');
  const [quantity, setQuantity] = useState(1);
  const [mediaIndex, setMediaIndex] = useState(0);
  const [isZoomed, setIsZoomed] = useState(false);

  // Sync state when product changes
  const [prevId, setPrevId] = useState<number | null>(null);
  if (product && product.id !== prevId) {
    setPrevId(product.id);
    setSelectedColor(product.colors?.[0]?.id ?? 'default');
    setQuantity(1);
    setMediaIndex(0);
    setIsZoomed(false);
  }

  // Keyboard navigation for media
  useEffect(() => {
    if (!product) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'ArrowRight') {
        setMediaIndex((i) => Math.min(i + 1, product.media.length - 1));
      } else if (e.key === 'ArrowLeft') {
        setMediaIndex((i) => Math.max(i - 1, 0));
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [product]);

  if (!product) return null;

  const stock = getStock(product.id);
  const isOutOfStock = stock <= 0;
  const currentColor = product.colors?.find((c) => c.id === selectedColor);
  const currentImg = currentColor?.img ?? product.media[mediaIndex]?.url ?? product.img;
  const catName = categories.find((c) => c.id === product.cat)?.name ?? product.cat;

  const handleAddToCart = () => {
    if (isOutOfStock) return;
    if (product.colors && product.colors.length > 0 && !selectedColor) {
      toast.error('Veuillez choisir une couleur');
      return;
    }
    if (quantity > stock) {
      toast.error(`Quantité max : ${stock}`);
      return;
    }
    const colorObj = product.colors?.find((c) => c.id === selectedColor);
    const colorName = colorObj?.name ?? 'Standard';
    for (let i = 0; i < quantity; i++) {
      addToCart({
        id: product.id,
        name: product.name,
        color: colorName,
        price: product.price,
        img: colorObj?.img ?? product.img,
      });
    }
    toast.success(`${quantity}× "${product.name}" (${colorName}) ajouté au panier`);
    setSelectedProductId(null);
  };

  const handleWhatsAppOrder = () => {
    const colorName = currentColor?.name ?? 'Standard';
    const message = `Bonjour ! Je souhaite commander :\n\n• ${product.name}\n• Couleur : ${colorName}\n• Quantité : ${quantity}\n• Prix unitaire : ${product.price} TND\n• Total : ${product.price * quantity} TND\n\nMerci !`;
    const whatsappUrl = settings?.whatsappUrl || `https://wa.me/21650036264`;
    window.open(`${whatsappUrl}?text=${encodeURIComponent(message)}`, '_blank');
  };

  const handleEmailOrder = () => {
    const colorName = currentColor?.name ?? 'Standard';
    const email = settings?.email || 'zitounalab1997@gmail.com';
    const subject = encodeURIComponent(`Commande — ${product.name}`);
    const body = encodeURIComponent(
      `Bonjour,\n\nJe souhaite commander :\n- Produit : ${product.name}\n- Couleur : ${colorName}\n- Quantité : ${quantity}\n- Prix unitaire : ${product.price} TND\n- Total : ${product.price * quantity} TND\n\nMerci !`
    );
    window.location.href = `mailto:${email}?subject=${subject}&body=${body}`;
  };

  const badgeColors: Record<string, string> = {
    'Populaire': 'bg-thunder-accent/20 text-thunder-accent-light border-thunder-accent/30',
    'Nouveau': 'bg-green-500/20 text-green-400 border-green-500/30',
    'Best-seller': 'bg-amber-500/20 text-amber-400 border-amber-500/30',
    'Édition limitée': 'bg-rose-500/20 text-rose-400 border-rose-500/30',
    'Promo': 'bg-red-500/20 text-red-400 border-red-500/30',
    'Flash': 'bg-orange-500/20 text-orange-400 border-orange-500/30',
  };

  return (
    <Dialog open={selectedProductId !== null} onOpenChange={(open) => !open && setSelectedProductId(null)}>
      <DialogContent className="sm:max-w-3xl max-h-[90vh] overflow-y-auto p-0 gap-0" showCloseButton={true}>
        <DialogTitle className="sr-only">{product.name}</DialogTitle>
        <div className="flex flex-col md:flex-row">
          {/* Left: Media */}
          <div className="md:w-1/2 p-4 bg-thunder-surface/50">
            {/* Main media display */}
            <div className="relative aspect-square rounded-lg overflow-hidden bg-card mb-3">
              {/* Check if current media is a video */}
              {(() => {
                const currentMedia = product.media[mediaIndex];
                const isVideo = currentMedia?.type === 'video' || (currentColor ? false : currentMedia?.url?.match(/\.(mp4|webm|ogg|mov)(\?|$)/i));
                if (isVideo && !currentColor) {
                  return (
                    <video
                      src={currentMedia?.url || currentImg}
                      controls
                      className="h-full w-full object-contain bg-black"
                      autoPlay={false}
                    />
                  );
                }
                return (
                  <img
                    src={currentImg}
                    alt={product.name}
                    className={`h-full w-full object-cover transition-transform duration-300 cursor-zoom-in ${isZoomed ? 'scale-150' : ''}`}
                    onClick={() => setIsZoomed(!isZoomed)}
                  />
                );
              })()}
              {isZoomed && !product.media[mediaIndex]?.type?.includes('video') && (
                <div className="absolute top-2 right-2">
                  <ZoomIn className="h-4 w-4 text-white/60" />
                </div>
              )}
              {/* Navigation arrows for media */}
              {product.media.length > 1 && !currentColor && (
                <>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="absolute left-1 top-1/2 -translate-y-1/2 h-7 w-7 bg-black/40 text-white hover:bg-black/60"
                    onClick={() => setMediaIndex((i) => Math.max(i - 1, 0))}
                    disabled={mediaIndex === 0}
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 bg-black/40 text-white hover:bg-black/60"
                    onClick={() => setMediaIndex((i) => Math.min(i + 1, product.media.length - 1))}
                    disabled={mediaIndex === product.media.length - 1}
                  >
                    <ChevronRight className="h-4 w-4" />
                  </Button>
                </>
              )}
            </div>
            {/* Thumbnails */}
            {product.media.length > 1 && !currentColor && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {product.media.map((m, i) => (
                  <button
                    key={i}
                    onClick={() => setMediaIndex(i)}
                    className={`shrink-0 h-14 w-14 rounded-md overflow-hidden border-2 transition-all ${
                      i === mediaIndex ? 'border-thunder-accent' : 'border-transparent opacity-60 hover:opacity-100'
                    }`}
                  >
                    {m.type === 'video' ? (
                      <div className="h-full w-full bg-black/80 flex items-center justify-center">
                        <Film className="h-5 w-5 text-white/70" />
                      </div>
                    ) : (
                      <img src={m.url} alt="" className="h-full w-full object-cover" loading="lazy" />
                    )}
                  </button>
                ))}
              </div>
            )}
            {/* Color thumbnails */}
            {product.colors && product.colors.length > 1 && (
              <div className="flex gap-2 overflow-x-auto pb-1">
                {product.colors.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => { setSelectedColor(c.id); setIsZoomed(false); }}
                    className={`shrink-0 h-14 w-14 rounded-md overflow-hidden border-2 transition-all ${
                      selectedColor === c.id ? 'border-thunder-accent' : 'border-transparent opacity-60 hover:opacity-100'
                    }`}
                  >
                    <img src={c.img} alt={c.name} className="h-full w-full object-cover" loading="lazy" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Right: Details */}
          <div className="md:w-1/2 p-4 sm:p-6 flex flex-col gap-3">
            {/* Badge */}
            {product.badge && (
              <Badge variant="outline" className={`w-fit text-xs ${badgeColors[product.badge] || ''}`}>
                {product.badge}
              </Badge>
            )}

            <h2 className="text-lg sm:text-xl font-bold text-foreground">{product.name}</h2>

            <div className="flex items-center gap-2 text-xs text-thunder-dimmed">
              <span>{catName}</span>
              <span>•</span>
              <span className={isOutOfStock ? 'text-destructive' : stock <= 3 ? 'text-amber-500' : 'text-thunder-green'}>
                {isOutOfStock ? 'Rupture de stock' : stock <= 3 ? `Plus que ${stock} en stock` : `${stock} en stock`}
              </span>
            </div>

            {/* Price */}
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-bold text-thunder-accent">
                {product.price} <span className="text-sm font-normal text-thunder-dimmed">TND</span>
              </span>
              {product.originalPrice && product.originalPrice > product.price && (
                <>
                  <span className="text-base text-thunder-dimmed line-through">
                    {product.originalPrice} TND
                  </span>
                  <Badge className="bg-red-500/20 text-red-400 border-red-500/30 text-[10px] border" variant="outline">
                    -{Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)}%
                  </Badge>
                </>
              )}
            </div>

            {/* Color selector */}
            {product.colors && product.colors.length > 1 && (
              <div className="space-y-2">
                <span className="text-xs font-medium text-thunder-dimmed">Couleur</span>
                <div className="flex gap-2">
                  {product.colors.map((c) => (
                    <button
                      key={c.id}
                      onClick={() => { setSelectedColor(c.id); setIsZoomed(false); }}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                        selectedColor === c.id
                          ? 'bg-thunder-accent text-white'
                          : 'bg-card border border-border text-thunder-dimmed hover:border-thunder-accent/40'
                      }`}
                    >
                      {c.name}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Quantity */}
            <div className="space-y-2">
              <span className="text-xs font-medium text-thunder-dimmed">Quantité</span>
              <div className="flex items-center gap-3">
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  disabled={quantity <= 1}
                >
                  <Minus className="h-3 w-3" />
                </Button>
                <span className="w-8 text-center font-semibold text-sm">{quantity}</span>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => setQuantity((q) => Math.min(stock, q + 1))}
                  disabled={quantity >= stock}
                >
                  <Plus className="h-3 w-3" />
                </Button>
              </div>
            </div>

            {/* Description */}
            <p className="text-sm text-thunder-dimmed leading-relaxed">{product.desc}</p>

            {/* Actions */}
            <div className="flex flex-col gap-2 mt-2">
              <Button
                className="w-full bg-thunder-accent hover:bg-thunder-accent-light text-white gap-2"
                onClick={handleAddToCart}
                disabled={isOutOfStock}
              >
                <ShoppingCart className="h-4 w-4" />
                {isOutOfStock ? 'Rupture de stock' : 'Ajouter au panier'}
              </Button>
              <Button
                variant="outline"
                className="w-full border-green-600/30 text-green-600 hover:bg-green-600/10 gap-2"
                onClick={handleWhatsAppOrder}
              >
                <MessageCircle className="h-4 w-4" />
                Commander via WhatsApp
              </Button>
              <Button
                variant="outline"
                className="w-full border-thunder-accent/30 text-thunder-accent hover:bg-thunder-accent/10 gap-2"
                onClick={handleEmailOrder}
              >
                <Mail className="h-4 w-4" />
                Commander par email
              </Button>
            </div>

            {/* Footer features */}
            <div className="grid grid-cols-3 gap-2 mt-2 pt-3 border-t border-border">
              <div className="flex flex-col items-center gap-1 text-center">
                <Truck className="h-4 w-4 text-thunder-accent" />
                <span className="text-[10px] text-thunder-dimmed">Livraison Tunisie</span>
              </div>
              <div className="flex flex-col items-center gap-1 text-center">
                <Shield className="h-4 w-4 text-thunder-accent" />
                <span className="text-[10px] text-thunder-dimmed">Qualité 3D</span>
              </div>
              <div className="flex flex-col items-center gap-1 text-center">
                <CreditCard className="h-4 w-4 text-thunder-accent" />
                <span className="text-[10px] text-thunder-dimmed">Paiement livraison</span>
              </div>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
