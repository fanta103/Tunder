'use client';

import { useState, useCallback } from 'react';
import Link from 'next/link';
import {
  ArrowLeft, ShoppingCart, Gift, Check, Sparkles, Zap,
  Truck, Shield, Star, PenLine, Package,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useStore } from '@/lib/store';
import { toast } from 'sonner';
import { useI18n, useTDb } from '@/lib/i18n';
import { getProductCardUrl } from '@/lib/cloudinary';

/* ─── Types ─── */
interface ProductColor {
  id: number;
  colorId: string;
  name: string;
  img: string;
}

interface ProductMedia {
  id: number;
  type: string;
  url: string;
  order: number;
}

interface ProductInPack {
  id: number;
  name: string;
  nameAr?: string;
  slug: string;
  cat: string;
  price: number;
  img: string;
  desc: string;
  stock: number;
  colors: ProductColor[];
  media: ProductMedia[];
}

interface PackData {
  key: string;
  emoji: string;
  nameFr: string;
  nameAr: string;
  badge: string;
  badgeColor: string;
  products: ProductInPack[];
  giftProduct: ProductInPack | null;
}

interface PackDetailClientProps {
  pack: PackData;
}

/* ─── Personalization check ─── */
function isProductPersonalizable(p: ProductInPack) {
  return p.personalizable === true || p.name.toLowerCase().includes('personnali');
}

export function PackDetailClient({ pack }: PackDetailClientProps) {
  const { addToCart, setCartOpen } = useStore();
  const { t } = useI18n();
  const tDb = useTDb();

  const [selectedColors, setSelectedColors] = useState<Record<number, ProductColor | null>>(() => {
    const initial: Record<number, ProductColor | null> = {};
    pack.products.forEach(p => {
      initial[p.id] = p.colors?.[0] || null;
    });
    return initial;
  });

  const [personalizedName, setPersonalizedName] = useState('');
  const [showPersonalization, setShowPersonalization] = useState(false);
  const [justAdded, setJustAdded] = useState(false);

  const totalPrice = pack.products.reduce((s, p) => s + p.price, 0);
  const giftIsPersonalizable = pack.giftProduct ? isProductPersonalizable(pack.giftProduct) : false;

  const selectColor = (productId: number, color: ProductColor) => {
    setSelectedColors(prev => ({ ...prev, [productId]: color }));
  };

  /* ─── Add pack to cart ─── */
  const addPackToCart = useCallback((personalName: string) => {
    const packId = Date.now();

    // Add each product
    pack.products.forEach(product => {
      const color = selectedColors[product.id];
      addToCart({
        id: product.id,
        name: product.name,
        nameAr: product.nameAr ?? undefined,
        color: color?.name || 'Standard',
        price: product.price,
        img: color?.img || product.img,
        packId,
      });
    });

    // Add gift
    if (pack.giftProduct) {
      const shouldPersonalize = giftIsPersonalizable && personalName.trim();
      const giftName = shouldPersonalize
        ? `${tDb(pack.giftProduct, 'name')} "${personalName.trim()}"`
        : tDb(pack.giftProduct, 'name');

      addToCart({
        id: pack.giftProduct.id,
        name: `🎁 ${giftName}`,
        color: shouldPersonalize ? `Personnalisé: ${personalName.trim()}` : 'Cadeau gratuit',
        price: 0,
        img: pack.giftProduct.img || '',
        packId,
        isGiftItem: true,
      });
    }

    setJustAdded(true);
    toast.success(t('pack.packAdded') || 'Pack ajouté au panier !');
    setTimeout(() => {
      setJustAdded(false);
      setCartOpen(true);
    }, 1200);
  }, [pack, selectedColors, addToCart, giftIsPersonalizable, tDb, t, setCartOpen]);

  const handleAddToCart = () => {
    if (giftIsPersonalizable) {
      setShowPersonalization(true);
      return;
    }
    addPackToCart('');
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="sticky top-0 z-40 bg-background/80 backdrop-blur-md border-b border-border">
        <div className="max-w-6xl mx-auto px-4 py-3 flex items-center justify-between">
          <Link
            href="/"
            className="flex items-center gap-2 text-sm text-thunder-dimmed hover:text-thunder-accent transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            Retour
          </Link>
          <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <Package className="h-4 w-4 text-thunder-accent" />
            Pack Spécial
          </div>
          <div className="w-16" /> {/* Spacer for centering */}
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-6 sm:py-8">
        {/* Pack Header */}
        <div className="text-center mb-8">
          {pack.badge && (
            <div className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold mb-3 ${pack.badgeColor}`}>
              {pack.badge}
            </div>
          )}
          <h1 className="text-3xl sm:text-4xl lg:text-5xl font-black text-foreground flex items-center justify-center gap-3">
            <span className="text-4xl sm:text-5xl">{pack.emoji}</span>
            {pack.nameFr}
          </h1>
          <p className="mt-3 text-base sm:text-lg text-thunder-dimmed max-w-lg mx-auto">
            3 produits + 1 cadeau gratuit
          </p>
          <div className="mt-3 inline-flex items-center gap-2 bg-green-500/10 border border-green-500/30 rounded-full px-4 py-1.5">
            <Gift className="h-4 w-4 text-green-500" />
            <span className="text-sm font-bold text-green-600">1 cadeau GRATUIT</span>
          </div>
        </div>

        {/* Main content grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
          {/* Products list — left side */}
          <div className="lg:col-span-2 space-y-4">
            <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
              <Zap className="h-5 w-5 text-thunder-accent" />
              Produits dans ce pack
              <Badge variant="outline" className="ml-1">{pack.products.length}</Badge>
            </h2>

            {pack.products.map((product, idx) => {
              const selectedColor = selectedColors[product.id];
              const productImg = selectedColor?.img || product.img;

              return (
                <div
                  key={product.id}
                  className="flex gap-4 rounded-2xl border border-border bg-card p-4 sm:p-5 transition-all hover:shadow-lg hover:border-thunder-accent/30"
                >
                  {/* Product number */}
                  <div className="flex flex-col items-center gap-2">
                    <div className="h-8 w-8 rounded-full bg-thunder-accent text-white flex items-center justify-center text-sm font-bold">
                      {idx + 1}
                    </div>
                    <div className="flex-1 w-px bg-border" />
                  </div>

                  {/* Product image */}
                  <div className="shrink-0">
                    <div className="h-24 w-24 sm:h-28 sm:w-28 rounded-xl overflow-hidden bg-thunder-surface border border-border">
                      {productImg && (productImg.startsWith('http') || productImg.startsWith('/')) ? (
                        <img
                          src={getProductCardUrl(productImg)}
                          alt={tDb(product, 'name')}
                          className="h-full w-full object-cover"
                          loading="lazy"
                        />
                      ) : (
                        <div className="h-full w-full flex items-center justify-center text-2xl">
                          {pack.emoji}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Product info */}
                  <div className="flex-1 min-w-0">
                    <Link
                      href={`/products/${product.slug}`}
                      className="text-base sm:text-lg font-bold text-foreground hover:text-thunder-accent transition-colors"
                    >
                      {tDb(product, 'name')}
                    </Link>
                    {product.desc && (
                      <p className="text-xs sm:text-sm text-thunder-dimmed mt-1 line-clamp-2">
                        {product.desc}
                      </p>
                    )}

                    {/* Color selection */}
                    {product.colors && product.colors.length > 1 && (
                      <div className="mt-3">
                        <p className="text-xs font-medium text-thunder-dimmed mb-1.5">Couleur :</p>
                        <div className="flex flex-wrap gap-1.5">
                          {product.colors.map((color) => (
                            <button
                              key={color.id}
                              onClick={() => selectColor(product.id, color)}
                              className={`h-7 px-2.5 rounded-full text-[11px] font-medium border transition-all ${
                                selectedColor?.id === color.id
                                  ? 'border-thunder-accent bg-thunder-accent/10 text-thunder-accent shadow-sm'
                                  : 'border-border bg-card text-thunder-dimmed hover:border-thunder-accent/40'
                              }`}
                            >
                              {color.name}
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    <div className="flex items-center gap-2 mt-2">
                      <span className="text-lg font-black text-thunder-accent">{product.price} TND</span>
                      {product.stock > 0 && (
                        <span className="text-[10px] text-green-500 font-medium flex items-center gap-1">
                          <Check className="h-3 w-3" /> En stock
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}

            {/* Gift product */}
            {pack.giftProduct && (
              <div className="flex gap-4 rounded-2xl border-2 border-dashed border-green-500/40 bg-green-500/5 p-4 sm:p-5">
                <div className="flex flex-col items-center gap-2">
                  <div className="h-8 w-8 rounded-full bg-green-500 text-white flex items-center justify-center">
                    <Gift className="h-4 w-4" />
                  </div>
                </div>

                <div className="shrink-0">
                  <div className="h-24 w-24 sm:h-28 sm:w-28 rounded-xl overflow-hidden bg-green-500/10 border border-green-500/30">
                    {pack.giftProduct.img && (pack.giftProduct.img.startsWith('http') || pack.giftProduct.img.startsWith('/')) ? (
                      <img
                        src={getProductCardUrl(pack.giftProduct.img)}
                        alt={tDb(pack.giftProduct, 'name')}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <div className="h-full w-full flex items-center justify-center text-2xl">🎁</div>
                    )}
                  </div>
                </div>

                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="text-base sm:text-lg font-bold text-green-600">
                      🎁 {tDb(pack.giftProduct, 'name')}
                    </h3>
                    <Badge className="bg-green-500 text-white text-[10px]">GRATUIT</Badge>
                  </div>
                  {pack.giftProduct.desc && (
                    <p className="text-xs sm:text-sm text-thunder-dimmed mt-1 line-clamp-2">
                      {pack.giftProduct.desc}
                    </p>
                  )}
                  {giftIsPersonalizable && (
                    <p className="text-xs text-thunder-accent mt-1 flex items-center gap-1">
                      <PenLine className="h-3 w-3" /> Personnalisable avec nom
                    </p>
                  )}
                  <div className="flex items-center gap-2 mt-2">
                    <span className="text-sm line-through text-thunder-dimmed">{pack.giftProduct.price} TND</span>
                    <span className="text-lg font-black text-green-500">0 TND</span>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Sticky sidebar — right side */}
          <div className="lg:col-span-1">
            <div className="sticky top-20 space-y-4">
              {/* Price summary card */}
              <div className="rounded-2xl border border-border bg-card p-5 space-y-4">
                <h3 className="font-bold text-foreground text-base">Résumé du pack</h3>

                <div className="space-y-2 text-sm">
                  {pack.products.map(p => (
                    <div key={p.id} className="flex justify-between text-thunder-dimmed">
                      <span className="truncate mr-2">{tDb(p, 'name')}</span>
                      <span className="font-medium shrink-0">{p.price} TND</span>
                    </div>
                  ))}
                  {pack.giftProduct && (
                    <div className="flex justify-between text-green-500">
                      <span className="truncate mr-2">🎁 {tDb(pack.giftProduct, 'name')}</span>
                      <span className="font-bold shrink-0">GRATUIT</span>
                    </div>
                  )}
                </div>

                <div className="border-t border-border pt-3 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm text-thunder-dimmed">Total pack</span>
                    <div className="text-right">
                      <span className="text-2xl font-black text-foreground">{totalPrice}</span>
                      <span className="text-sm font-bold text-thunder-dimmed ml-1">TND</span>
                    </div>
                  </div>
                  {pack.giftProduct && (
                    <p className="text-xs text-green-500 font-medium">
                      Vous économisez {pack.giftProduct.price} TND avec le cadeau gratuit !
                    </p>
                  )}
                </div>

                {/* Personalization input (if gift is personalizable) */}
                {showPersonalization && giftIsPersonalizable && (
                  <div className="space-y-2 border-t border-border pt-3">
                    <Label className="text-xs flex items-center gap-1">
                      <PenLine className="h-3 w-3" />
                      Nom à personnaliser sur le cadeau *
                    </Label>
                    <Input
                      placeholder="Ex: Liliane"
                      value={personalizedName}
                      onChange={(e) => setPersonalizedName(e.target.value)}
                      className="h-10 text-sm"
                    />
                    <p className="text-[10px] text-thunder-dimmed">
                      Le nom sera gravé sur votre porte-clés personnalisé
                    </p>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        className="flex-1 h-10"
                        onClick={() => {
                          setShowPersonalization(false);
                          addPackToCart('');
                        }}
                      >
                        Passer
                      </Button>
                      <Button
                        className="flex-1 h-10 bg-green-500 hover:bg-green-600 text-white font-bold gap-2"
                        onClick={() => {
                          addPackToCart(personalizedName);
                          setShowPersonalization(false);
                        }}
                        disabled={!personalizedName.trim()}
                      >
                        <ShoppingCart className="h-4 w-4" />
                        Confirmer
                      </Button>
                    </div>
                  </div>
                )}

                {/* Add to cart button */}
                {!showPersonalization && (
                  <Button
                    className={`w-full h-12 text-base font-bold gap-2 transition-all active:scale-[0.97] ${
                      justAdded
                        ? 'bg-green-500 hover:bg-green-600 text-white'
                        : 'bg-thunder-accent hover:bg-red-600 text-white shadow-lg shadow-thunder-accent/30'
                    }`}
                    onClick={handleAddToCart}
                    disabled={justAdded}
                  >
                    {justAdded ? (
                      <><Check className="h-5 w-5" /> Ajouté au panier !</>
                    ) : (
                      <>
                        <ShoppingCart className="h-5 w-5" />
                        Ajouter le pack au panier
                        <Sparkles className="h-4 w-4" />
                      </>
                    )}
                  </Button>
                )}
              </div>

              {/* Trust badges */}
              <div className="grid grid-cols-1 gap-2">
                <div className="flex items-center gap-2 rounded-xl bg-card border border-border p-3">
                  <Truck className="h-5 w-5 text-thunder-accent shrink-0" />
                  <div>
                    <p className="text-xs font-semibold text-foreground">Livraison partout en Tunisie</p>
                    <p className="text-[10px] text-thunder-dimmed">Gratuite à Nabeul, Soliman, Grombalia</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 rounded-xl bg-card border border-border p-3">
                  <Shield className="h-5 w-5 text-thunder-accent shrink-0" />
                  <div>
                    <p className="text-xs font-semibold text-foreground">Qualité garantie</p>
                    <p className="text-[10px] text-thunder-dimmed">Impression 3D haute résolution</p>
                  </div>
                </div>
                <div className="flex items-center gap-2 rounded-xl bg-card border border-border p-3">
                  <Star className="h-5 w-5 text-thunder-accent shrink-0" />
                  <div>
                    <p className="text-xs font-semibold text-foreground">+500 clients satisfaits</p>
                    <p className="text-[10px] text-thunder-dimmed">Avis 5 étoiles sur Facebook</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
