'use client';

import { useState, useMemo, useCallback, useEffect } from 'react';
import {
  Gift, Plus, Check, ShoppingCart, Sparkles, Zap, ArrowRight,
  ChevronDown, MousePointerClick, X, Package, Star, Eye,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useSiteData, type ProductWithRelations } from '@/lib/use-data';
import { useStore } from '@/lib/store';
import { toast } from 'sonner';
import { useI18n, useTDb } from '@/lib/i18n';
import { getProductCardUrl } from '@/lib/cloudinary';

/* ─── Bundle definition ─── */
interface BundleDef {
  key: string;
  emoji: string;
  nameFr: string;
  nameAr: string;
  badge?: string;
  badgeColor?: string;
  filterFn: (p: ProductWithRelations) => boolean;
}

const BUNDLE_DEFINITIONS: BundleDef[] = [
  {
    key: 'flexi',
    emoji: '🦁',
    nameFr: 'Pack Animaux Flex',
    nameAr: 'باقة حيوانات مرنة',
    badge: 'BEST-SELLER 🏆',
    badgeColor: 'bg-yellow-500 text-white',
    // Flexible animals: Renard, Tigre, Lion, Chat, Lionne, Paresseux
    filterFn: (p) => {
      const n = p.name.toLowerCase();
      return n.includes('flexib') || n.includes('flexi')
        || n.includes('renard') || n.includes('tigre') || n.includes('lion')
        || n.includes('chat ') || n.includes('paresseux') || n.includes('lionne');
    },
  },
  {
    key: 'bureau',
    emoji: '📱',
    nameFr: 'Pack Bureau & Tech',
    nameAr: 'باقة مكتب وتقنية',
    badge: 'POPULAIRE 🔥',
    badgeColor: 'bg-orange-500 text-white',
    // Phone stands, card holders, desk accessories, robot, infinity cube
    filterFn: (p) => {
      const n = p.name.toLowerCase();
      return n.includes('support') || n.includes('robot') || n.includes('cube')
        || n.includes('porte-cart') || n.includes('carte visite') || n.includes('nfc')
        || n.includes('clicker') || n.includes('pieuvre');
    },
  },
  {
    key: 'zen',
    emoji: '🍵',
    nameFr: 'Pack Zen & Déco',
    nameAr: 'باقة زن وديكور',
    badge: 'NOUVEAU ✨',
    badgeColor: 'bg-purple-500 text-white',
    // Incense holders, home decor, flowers, whale, love figures
    filterFn: (p) => {
      const n = p.name.toLowerCase();
      return n.includes('encens') || n.includes('fleur') || n.includes('baleine')
        || n.includes('amour') || n.includes('infinie') || n.includes('mère')
        || n.includes('coton') || n.includes('moaï') || n.includes('samouraï')
        || n.includes('guerrier') || n.includes('coeur') || n.includes('cœur')
        || (p.cat === 'homedecor' && !n.includes('support'));
    },
  },
  {
    key: 'anime',
    emoji: '⚔️',
    nameFr: 'Pack Anime',
    nameAr: 'باقة أنمي',
    badge: 'EXCLUSIF 🎌',
    badgeColor: 'bg-blue-500 text-white',
    // One Piece, DragonBall, Stranger Things, anime items
    filterFn: (p) => {
      const n = p.name.toLowerCase();
      return p.cat === 'Anime'
        || n.includes('one piece') || n.includes('dragonball') || n.includes('luffy')
        || n.includes('stranger') || n.includes('chapeau de paille');
    },
  },
];

export function PackSpeciale() {
  const { products: rawProducts, categories, isProductsLoading } = useSiteData();
  const { addToCart, setCartOpen } = useStore();
  const { t } = useI18n();
  const tDb = useTDb();

  /* ─── Pack config from admin API ─── */
  const [adminPacks, setAdminPacks] = useState<Array<{
    key: string;
    emoji: string;
    nameFr: string;
    nameAr: string;
    badge?: string;
    badgeColor?: string;
    productIds: number[];
    giftProductId: number | null;
    order: number;
    isActive: boolean;
    products: ProductWithRelations[];
    giftProduct: ProductWithRelations | null;
  }> | null>(null);

  useEffect(() => {
    fetch('/api/packs')
      .then(res => res.ok ? res.json() : [])
      .then(data => {
        if (Array.isArray(data) && data.length > 0) {
          setAdminPacks(data.filter((p: { isActive?: boolean }) => p.isActive !== false));
        }
      })
      .catch(() => {});
  }, []);

  /* ─── derived data ─── */
  const eligibleProducts = useMemo(() => {
    return rawProducts
      .filter(p => p.price >= 10 && p.stock > 0)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.id - b.id);
  }, [rawProducts]);

  const giftProducts = useMemo(() => {
    const dbGifts = rawProducts
      .filter(p => p.isGift === true && p.stock > 0)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.id - b.id);
    if (dbGifts.length > 0) return dbGifts;
    return rawProducts
      .filter(p => p.price < 10 && p.stock > 0)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.id - b.id)
      .slice(0, 6);
  }, [rawProducts]);

  // Build bundles: use admin packs if available, otherwise fall back to hardcoded
  const bundles = useMemo(() => {
    if (adminPacks && adminPacks.length > 0) {
      // Admin-configured packs — use explicit product selection
      return adminPacks
        .filter(pack => pack.productIds && pack.productIds.length > 0)
        .map(pack => {
          // Resolve products by ID
          const packProducts = pack.productIds
            .map(id => rawProducts.find(p => p.id === id))
            .filter((p): p is ProductWithRelations => !!p && p.stock > 0)
            .slice(0, 3);
          // Resolve gift product — from admin config or API-resolved
          const adminGift = pack.giftProduct && pack.giftProduct.stock > 0
            ? pack.giftProduct
            : pack.giftProductId
              ? rawProducts.find(p => p.id === pack.giftProductId && p.stock > 0) || null
              : null;
          return {
            key: pack.key,
            emoji: pack.emoji,
            nameFr: pack.nameFr,
            nameAr: pack.nameAr,
            badge: pack.badge || '',
            badgeColor: pack.badgeColor || 'bg-yellow-500 text-white',
            products: packProducts,
            giftProduct: adminGift,
          };
        })
        .filter(b => b.products.length >= 1);
    }
    // Fallback: hardcoded keyword-matching bundles
    return BUNDLE_DEFINITIONS.map(def => {
      const products = eligibleProducts.filter(def.filterFn).slice(0, 3);
      return { ...def, products, giftProduct: null as ProductWithRelations | null };
    }).filter(b => b.products.length >= 3);
  }, [adminPacks, eligibleProducts, rawProducts]);

  /* ─── Custom builder state ─── */
  const [showCustomBuilder, setShowCustomBuilder] = useState(false);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [selectedGiftId, setSelectedGiftId] = useState<number | null>(null);
  const [personalizedName, setPersonalizedName] = useState('');
  const [giftAdded, setGiftAdded] = useState(false);
  const [bundleJustAdded, setBundleJustAdded] = useState<string | null>(null);

  // Personalization dialog for pre-curated bundles
  const [pendingBundle, setPendingBundle] = useState<typeof bundles[number] | null>(null);
  const [bundlePersonalizedName, setBundlePersonalizedName] = useState('');

  const getItemsPerRow = () => {
    if (typeof window === 'undefined') return 6;
    const width = window.innerWidth;
    if (width >= 1280) return 8;
    if (width >= 1024) return 6;
    if (width >= 768) return 5;
    if (width >= 640) return 4;
    return 3;
  };
  const [visibleCount, setVisibleCount] = useState(() => getItemsPerRow() * 3);

  const toggleSelect = (id: number) => {
    setSelectedIds(prev => {
      if (prev.includes(id)) return prev.filter(x => x !== id);
      if (prev.length >= 3) { toast.info(t('pack.max3')); return prev; }
      return [...prev, id];
    });
    setGiftAdded(false);
  };

  /* ─── Check if a product is personalizable ─── */
  const isProductPersonalizable = (p: ProductWithRelations) =>
    p.personalizable === true || p.name.toLowerCase().includes('personnali');

  const isPackComplete = selectedIds.length === 3;
  const selectedGiftProduct = giftProducts.find(p => p.id === selectedGiftId);
  const isGiftValid = selectedGiftId !== null;
  const isGiftPersonalizable = !!selectedGiftProduct && isProductPersonalizable(selectedGiftProduct);
  const currentStep = selectedIds.length === 0 ? 1 : selectedIds.length < 3 ? 1 : !isGiftValid ? 2 : 3;

  /* ─── Add pre-curated bundle to cart ─── */
  const handleAddBundle = useCallback((bundle: typeof bundles[number]) => {
    // Use admin-configured gift for this specific pack, or fallback to first gift product
    const bundleGift = (bundle as any).giftProduct as ProductWithRelations | null;
    const firstGift = bundleGift || giftProducts[0];

    // If the gift is personalizable, show dialog first
    if (firstGift && isProductPersonalizable(firstGift)) {
      setPendingBundle(bundle);
      setBundlePersonalizedName('');
      return;
    }

    // No personalization needed — add directly
    addBundleToCart(bundle, '');
  }, [addToCart, giftProducts, tDb, t, setCartOpen]);

  /* ─── Actually add a pre-curated bundle to cart ─── */
  const addBundleToCart = useCallback((bundle: typeof bundles[number], personalName: string) => {
    const packId = Date.now();
    const bundleGift = (bundle as any).giftProduct as ProductWithRelations | null;
    const firstGift = bundleGift || giftProducts[0];

    bundle.products.forEach(product => {
      const defaultColor = product.colors?.[0];
      addToCart({
        id: product.id,
        name: product.name,
        nameAr: product.nameAr ?? undefined,
        color: defaultColor?.name || 'Standard',
        price: product.price,
        img: defaultColor?.img || product.img,
        packId,
      });
    });

    if (firstGift) {
      const shouldPersonalize = isProductPersonalizable(firstGift) && personalName.trim();
      const giftName = shouldPersonalize
        ? `${tDb(firstGift, 'name')} "${personalName.trim()}"`
        : tDb(firstGift, 'name');
      addToCart({
        id: firstGift.id,
        name: `🎁 ${giftName}`,
        color: shouldPersonalize ? `${t('pack.personalizedName') || 'Personnalisé'}: ${personalName.trim()}` : 'Cadeau gratuit',
        price: 0,
        img: firstGift.img || '',
        packId,
        isGiftItem: true,
      });
    }

    setBundleJustAdded(bundle.key);
    toast.success(t('pack.packAdded'));
    setTimeout(() => {
      setBundleJustAdded(null);
      setCartOpen(true);
    }, 1200);
  }, [addToCart, giftProducts, tDb, t, setCartOpen]);

  /* ─── Add custom pack to cart ─── */
  const handleAddCustomPack = () => {
    if (!isPackComplete || !isGiftValid) return;
    const packId = Date.now();

    selectedIds.forEach(id => {
      const product = eligibleProducts.find(p => p.id === id);
      if (product) {
        const defaultColor = product.colors?.[0];
        addToCart({
          id: product.id,
          name: product.name,
          nameAr: product.nameAr ?? undefined,
          color: defaultColor?.name || 'Standard',
          price: product.price,
          img: defaultColor?.img || product.img,
          packId,
        });
      }
    });

    if (selectedGiftProduct) {
      const shouldPersonalize = isGiftPersonalizable && personalizedName.trim();
      const giftName = shouldPersonalize
        ? `${tDb(selectedGiftProduct, 'name')} "${personalizedName.trim()}"`
        : tDb(selectedGiftProduct, 'name');
      addToCart({
        id: selectedGiftProduct.id,
        name: `🎁 ${giftName}`,
        color: shouldPersonalize ? `${t('pack.personalizedName')}: ${personalizedName.trim()}` : 'Cadeau gratuit',
        price: 0,
        img: selectedGiftProduct.img || '',
        packId,
        isGiftItem: true,
      });
    } else if (selectedGiftId !== null) {
      const fallbackNames: Record<number, string> = {
        [-1]: t('pack.giftPersonalized') || 'Porte-clés personnalisé',
        [-2]: t('pack.giftBookmark') || 'Signet 3D',
      };
      addToCart({
        id: selectedGiftId,
        name: `🎁 ${fallbackNames[selectedGiftId] || 'Cadeau gratuit'}`,
        color: 'Cadeau gratuit',
        price: 0,
        img: '',
        packId,
        isGiftItem: true,
      });
    }

    setGiftAdded(true);
    toast.success(t('pack.packAdded'));
    setTimeout(() => {
      setSelectedIds([]);
      setGiftAdded(false);
      setSelectedGiftId(null);
      setPersonalizedName('');
      setShowCustomBuilder(false);
      setCartOpen(true);
    }, 1500);
  };

  const hasMore = visibleCount < eligibleProducts.length;

  if (isProductsLoading || eligibleProducts.length < 3) return null;

  return (
    <section className="py-0">
      {/* ===== MAIN SECTION ===== */}
      <div className="relative border-b-4 border-thunder-accent bg-gradient-to-br from-thunder-accent/8 via-thunder-accent/3 to-green-500/3">
        <div className="relative p-4 sm:p-6 lg:p-8">

          {/* ===== HEADER ===== */}
          <div className="text-center mb-5 sm:mb-6">
            <div className="inline-flex items-center gap-2 mb-3">
              <Zap className="h-6 w-6 sm:h-7 sm:w-7 text-thunder-accent animate-pulse" />
              <h3 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-foreground">
                {t('pack.title') || 'Pack Spéciale'}
              </h3>
              <Zap className="h-6 w-6 sm:h-7 sm:w-7 text-thunder-accent animate-pulse" />
            </div>
            <p className="text-sm sm:text-base text-foreground/70 max-w-xl mx-auto font-medium leading-relaxed">
              {t('pack.description') || 'Choisissez 3 produits et un cadeau gratuit sera ajouté à votre panier !'}
            </p>
            <div className="mt-3 inline-flex items-center gap-2 bg-green-500/10 border border-green-500/30 rounded-full px-4 py-1.5">
              <Gift className="h-4 w-4 text-green-500" />
              <span className="text-sm font-bold text-green-600">1 cadeau GRATUIT</span>
              <span className="text-xs text-green-500/70">pour chaque pack de 3</span>
            </div>
          </div>

          {/* ════════════════════════════════════════════════════════════
              CUSTOM BUILDER OVERLAY (replaces main view when open)
              ════════════════════════════════════════════════════════════ */}
          {showCustomBuilder ? (
            <div className="animate-slideUp">
              {/* Builder header */}
              <div className="flex items-center justify-between mb-4">
                <button
                  onClick={() => {
                    setShowCustomBuilder(false);
                    setSelectedIds([]);
                    setSelectedGiftId(null);
                    setPersonalizedName('');
                  }}
                  className="flex items-center gap-1.5 text-sm text-thunder-dimmed hover:text-thunder-accent transition-colors"
                >
                  <X className="h-4 w-4" />
                  <span>Retour</span>
                </button>
                <div className="flex items-center gap-2 text-sm font-semibold text-foreground">
                  <Package className="h-4 w-4 text-thunder-accent" />
                  Pack Sur Mesure
                </div>
              </div>

              {/* 3-Step progress */}
              <div className="flex items-center justify-center gap-2 sm:gap-4 mb-5">
                <div className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-all duration-300 ${
                  currentStep === 1
                    ? 'bg-thunder-accent text-white shadow-lg shadow-thunder-accent/30 scale-105'
                    : selectedIds.length >= 3
                      ? 'bg-green-500/20 text-green-600'
                      : 'bg-gray-100 text-gray-400'
                }`}>
                  <div className={`flex h-5 w-5 sm:h-6 sm:w-6 items-center justify-center rounded-full text-[10px] sm:text-xs font-bold ${
                    selectedIds.length >= 3 ? 'bg-green-500 text-white' : currentStep === 1 ? 'bg-white/30 text-white' : 'bg-gray-300 text-white'
                  }`}>
                    {selectedIds.length >= 3 ? <Check className="h-3 w-3" /> : '1'}
                  </div>
                  <span className="hidden sm:inline">{t('pack.step1') || 'Choisir 3 produits'}</span>
                  <span className="sm:hidden">3 produits</span>
                  <Badge className="bg-white/20 text-[9px] px-1.5 py-0 h-4" variant="outline">
                    {selectedIds.length}/3
                  </Badge>
                </div>
                <div className="text-gray-300 text-lg font-bold">›</div>
                <div className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-all duration-300 ${
                  currentStep === 2
                    ? 'bg-green-500 text-white shadow-lg shadow-green-500/30 scale-105'
                    : isGiftValid
                      ? 'bg-green-500/20 text-green-600'
                      : 'bg-gray-100 text-gray-400'
                }`}>
                  <div className={`flex h-5 w-5 sm:h-6 sm:w-6 items-center justify-center rounded-full text-[10px] sm:text-xs font-bold ${
                    isGiftValid ? 'bg-green-500 text-white' : currentStep === 2 ? 'bg-white/30 text-white' : 'bg-gray-300 text-white'
                  }`}>
                    {isGiftValid ? <Check className="h-3 w-3" /> : '2'}
                  </div>
                  <Gift className="h-3.5 w-3.5 hidden sm:block" />
                  <span className="hidden sm:inline">{t('pack.step2') || 'Cadeau gratuit'}</span>
                  <span className="sm:hidden">Cadeau</span>
                </div>
                <div className="text-gray-300 text-lg font-bold">›</div>
                <div className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-5 py-2.5 rounded-full text-xs sm:text-sm font-semibold transition-all duration-300 ${
                  currentStep === 3
                    ? 'bg-green-500 text-white shadow-lg shadow-green-500/30 scale-105'
                    : 'bg-gray-100 text-gray-400'
                }`}>
                  <div className={`flex h-5 w-5 sm:h-6 sm:w-6 items-center justify-center rounded-full text-[10px] sm:text-xs font-bold ${
                    currentStep === 3 ? 'bg-white/30 text-white' : 'bg-gray-300 text-white'
                  }`}>3</div>
                  <ShoppingCart className="h-3.5 w-3.5 hidden sm:block" />
                  <span className="hidden sm:inline">{t('pack.step3') || 'Ajouter au panier'}</span>
                  <span className="sm:hidden">Panier</span>
                </div>
              </div>

              {/* Selected items preview */}
              {selectedIds.length > 0 && (
                <div className="flex items-center gap-2 mb-4 px-1">
                  <span className="text-xs font-medium text-thunder-dimmed shrink-0">Votre sélection :</span>
                  <div className="flex items-center gap-1.5 overflow-x-auto">
                    {selectedIds.map((id) => {
                      const product = eligibleProducts.find(p => p.id === id);
                      if (!product) return null;
                      return (
                        <div key={id} className="flex items-center gap-1.5 bg-thunder-accent/10 border border-thunder-accent/30 rounded-full px-2 py-1 shrink-0">
                          <img
                            src={getProductCardUrl(product.colors?.[0]?.img || product.img)}
                            alt=""
                            className="h-5 w-5 rounded-full object-cover"
                          />
                          <span className="text-[10px] sm:text-xs font-medium text-foreground max-w-[80px] truncate">{tDb(product, 'name')}</span>
                          <button
                            onClick={() => toggleSelect(id)}
                            className="h-4 w-4 rounded-full bg-thunder-accent/20 hover:bg-red-500 text-thunder-accent hover:text-white flex items-center justify-center transition-colors"
                          >
                            <span className="text-[9px] leading-none">×</span>
                          </button>
                        </div>
                      );
                    })}
                    {Array.from({ length: 3 - selectedIds.length }).map((_, i) => (
                      <div key={`empty-${i}`} className="flex items-center gap-1.5 bg-gray-100 border border-dashed border-gray-300 rounded-full px-2 py-1 shrink-0">
                        <Plus className="h-3 w-3 text-gray-400" />
                        <span className="text-[10px] text-gray-400">{t('pack.selectMore') || 'Sélectionner'}</span>
                      </div>
                    ))}
                    <div className="flex items-center gap-1 text-green-500 font-bold text-xs shrink-0">
                      <Plus className="h-3 w-3" />
                      <Gift className="h-3.5 w-3.5" />
                      <span>GRATUIT</span>
                    </div>
                  </div>
                </div>
              )}

              {/* Step 1: Product grid */}
              {currentStep === 1 && (
                <>
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6 xl:grid-cols-8 gap-1.5 sm:gap-2 mb-2 sm:mb-3">
                    {eligibleProducts.slice(0, visibleCount).map((product) => {
                      const isSelected = selectedIds.includes(product.id);
                      return (
                        <button
                          key={product.id}
                          onClick={() => toggleSelect(product.id)}
                          className={`relative flex flex-col items-center gap-2 rounded-xl border-2 p-2 sm:p-3 transition-all active:scale-[0.97] ${
                            isSelected
                              ? 'border-thunder-accent bg-thunder-accent/10 shadow-lg shadow-thunder-accent/10'
                              : 'border-border bg-card hover:border-thunder-accent/30'
                          }`}
                        >
                          {isSelected && (
                            <div className="absolute -top-1.5 -right-1.5 h-5 w-5 sm:h-6 sm:w-6 rounded-full bg-thunder-accent flex items-center justify-center shadow-md z-10 animate-scaleIn">
                              <Check className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-white" />
                            </div>
                          )}
                          <div className="w-full aspect-square rounded-lg overflow-hidden bg-thunder-surface">
                            {product.img && (product.img.startsWith('http') || product.img.startsWith('/')) ? (
                              <img
                                src={getProductCardUrl(product.img)}
                                alt={tDb(product, 'name')}
                                className="h-full w-full object-cover"
                                loading="lazy"
                                decoding="async"
                              />
                            ) : (
                              <div className="h-full w-full flex items-center justify-center text-2xl">🔑</div>
                            )}
                          </div>
                          <div className="text-center w-full min-w-0">
                            <p className="text-[9px] sm:text-xs font-medium text-foreground truncate">{tDb(product, 'name')}</p>
                            <p className="text-[10px] sm:text-sm font-bold text-thunder-accent">{product.price} {t('general.tnd')}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  {hasMore && (
                    <div className="flex justify-center mb-4 sm:mb-6">
                      <Button
                        variant="outline"
                        size="sm"
                        className="border-thunder-accent/30 text-thunder-accent hover:bg-thunder-accent/10 text-xs sm:text-sm gap-1.5"
                        onClick={() => setVisibleCount(prev => prev + getItemsPerRow() * 3)}
                      >
                        <ChevronDown className="h-3.5 w-3.5" />
                        {t('general.loadMore') || 'Charger plus'}
                      </Button>
                    </div>
                  )}
                </>
              )}

              {/* Step 2: Gift selection */}
              {currentStep >= 2 && isPackComplete && (
                <div className="rounded-xl border border-green-500/30 bg-green-500/5 p-3 sm:p-4 space-y-3 animate-slideUp">
                  <div className="text-center mb-2">
                    <p className="text-sm sm:text-base font-bold text-green-500 flex items-center justify-center gap-2">
                      <Sparkles className="h-5 w-5" />
                      {t('pack.chooseGift')}
                      <Sparkles className="h-5 w-5" />
                    </p>
                    <p className="text-[11px] sm:text-xs text-thunder-dimmed mt-1">
                      {t('pack.giftSubtext') || 'Votre cadeau sera ajouté GRATUITEMENT à votre commande !'}
                    </p>
                  </div>

                  {giftProducts.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-2">
                      {giftProducts.map((gift) => {
                        const isSelected = selectedGiftId === gift.id;
                        return (
                          <button
                            key={gift.id}
                            onClick={() => setSelectedGiftId(gift.id)}
                            className={`relative flex flex-col items-center gap-2 rounded-xl border-2 p-2 sm:p-3 transition-all text-center ${
                              isSelected
                                ? 'border-green-500 bg-green-500/10 shadow-md'
                                : 'border-border bg-card hover:border-green-500/30'
                            }`}
                          >
                            {isSelected && (
                              <div className="absolute -top-1.5 -right-1.5 h-5 w-5 sm:h-6 sm:w-6 rounded-full bg-green-500 flex items-center justify-center shadow-md z-10 animate-scaleIn">
                                <Check className="h-3 w-3 text-white" />
                              </div>
                            )}
                            <div className="w-full aspect-square rounded-lg overflow-hidden bg-thunder-surface">
                              {gift.img && (gift.img.startsWith('http') || gift.img.startsWith('/')) ? (
                                <img src={getProductCardUrl(gift.img)} alt={tDb(gift, 'name')} className="h-full w-full object-cover" loading="lazy" decoding="async" />
                              ) : (
                                <div className="h-full w-full flex items-center justify-center text-2xl">🎁</div>
                              )}
                            </div>
                            <div className="w-full min-w-0">
                              <p className="text-[9px] sm:text-xs font-medium text-foreground truncate">{tDb(gift, 'name')}</p>
                              <p className="text-[9px] sm:text-[10px] font-bold text-green-500">GRATUIT</p>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <button
                        onClick={() => setSelectedGiftId(-1)}
                        className={`flex items-center gap-3 rounded-lg border-2 p-3 transition-all text-left ${
                          selectedGiftId === -1 ? 'border-green-500 bg-green-500/10 shadow-md' : 'border-border bg-card hover:border-green-500/30'
                        }`}
                      >
                        <span className="text-2xl">🔑</span>
                        <span className="text-sm font-medium text-foreground">{t('pack.giftPersonalized')}</span>
                        {selectedGiftId === -1 && <Check className="h-4 w-4 text-green-500 ml-auto shrink-0" />}
                      </button>
                      <button
                        onClick={() => setSelectedGiftId(-2)}
                        className={`flex items-center gap-3 rounded-lg border-2 p-3 transition-all text-left ${
                          selectedGiftId === -2 ? 'border-green-500 bg-green-500/10 shadow-md' : 'border-border bg-card hover:border-green-500/30'
                        }`}
                      >
                        <span className="text-2xl">🔖</span>
                        <span className="text-sm font-medium text-foreground">{t('pack.giftBookmark')}</span>
                        {selectedGiftId === -2 && <Check className="h-4 w-4 text-green-500 ml-auto shrink-0" />}
                      </button>
                    </div>
                  )}

                  {selectedGiftId && isGiftPersonalizable && (
                    <div className="space-y-1.5 animate-slideUp">
                      <Label className="text-xs font-semibold text-foreground">{t('pack.nameToCustomize')}</Label>
                      <Input
                        placeholder={t('pack.nameExample')}
                        value={personalizedName}
                        onChange={(e) => setPersonalizedName(e.target.value)}
                        className="h-10 text-sm bg-card border-green-500/30 focus:border-green-500"
                        maxLength={20}
                      />
                      <p className="text-[10px] text-thunder-dimmed">{t('pack.nameHint')}</p>
                    </div>
                  )}

                  {/* Step 3: Confirm */}
                  {currentStep === 3 && (
                    <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-3 border-t border-green-500/20 animate-slideUp">
                      <div className="flex-1">
                        <p className="text-xs sm:text-sm font-medium text-foreground">
                          {selectedIds.map(id => tDb(eligibleProducts.find(p => p.id === id) || { name: '' }, 'name')).join(' + ')}
                        </p>
                        <p className="text-xs text-thunder-dimmed mt-0.5">
                          + 🎁 <span className="text-green-500 font-bold">{selectedGiftProduct ? tDb(selectedGiftProduct, 'name') : 'Cadeau'} GRATUIT</span>
                          {personalizedName && ` "${personalizedName}"`}
                        </p>
                      </div>
                      <Button
                        className="bg-green-500 hover:bg-green-600 text-white gap-2 shrink-0 w-full sm:w-auto text-sm sm:text-base font-bold h-11 sm:h-12 px-6"
                        onClick={handleAddCustomPack}
                        disabled={giftAdded || !isGiftValid}
                      >
                        {giftAdded ? (
                          <><Check className="h-5 w-5" />{t('pack.added')}</>
                        ) : (
                          <><ShoppingCart className="h-5 w-5" />{t('pack.addPack')}<ArrowRight className="h-4 w-4" /></>
                        )}
                      </Button>
                    </div>
                  )}
                </div>
              )}

              {currentStep >= 2 && isPackComplete && (
                <div className="flex justify-center mt-3">
                  <button
                    onClick={() => { setSelectedIds([]); setSelectedGiftId(null); setPersonalizedName(''); }}
                    className="text-xs text-thunder-dimmed hover:text-thunder-accent underline underline-offset-2 transition-colors"
                  >
                    {t('pack.startOver') || 'Recommencer la sélection'}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              {/* Personalization Dialog for pre-curated bundles */}
              {pendingBundle && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm animate-fadeIn" onClick={() => setPendingBundle(null)}>
                  <div className="bg-card border-2 border-green-500/40 rounded-2xl p-5 sm:p-6 mx-4 max-w-sm w-full shadow-2xl animate-slideUp" onClick={e => e.stopPropagation()}>
                    <div className="text-center mb-4">
                      <span className="text-3xl mb-2 block">🔑</span>
                      <h4 className="text-lg font-extrabold text-foreground">{t('pack.personalizeTitle') || 'Personnalisez votre cadeau'}</h4>
                      <p className="text-sm text-thunder-dimmed mt-1">
                        {giftProducts.find(g => isProductPersonalizable(g)) ? tDb(giftProducts.find(g => isProductPersonalizable(g))!, 'name') : 'Porte-clés personnalisé'}
                      </p>
                    </div>
                    <div className="space-y-2 mb-5">
                      <Label className="text-sm font-semibold text-foreground">{t('pack.nameToCustomize') || 'Nom à personnaliser'}</Label>
                      <Input
                        placeholder={t('pack.nameExample') || 'Ex: Ahmed, Sara...'}
                        value={bundlePersonalizedName}
                        onChange={(e) => setBundlePersonalizedName(e.target.value)}
                        className="h-12 text-base bg-background border-green-500/30 focus:border-green-500"
                        maxLength={20}
                        autoFocus
                      />
                      <p className="text-xs text-thunder-dimmed">{t('pack.nameHint') || 'Ce nom sera imprimé sur votre porte-clés'}</p>
                    </div>
                    <div className="flex gap-3">
                      <Button
                        variant="outline"
                        className="flex-1 h-11"
                        onClick={() => {
                          addBundleToCart(pendingBundle, '');
                          setPendingBundle(null);
                        }}
                      >
                        {t('pack.skipPersonalize') || 'Passer'}
                      </Button>
                      <Button
                        className="flex-1 h-11 bg-green-500 hover:bg-green-600 text-white font-bold gap-2"
                        onClick={() => {
                          addBundleToCart(pendingBundle, bundlePersonalizedName);
                          setPendingBundle(null);
                        }}
                        disabled={!bundlePersonalizedName.trim()}
                      >
                        <ShoppingCart className="h-4 w-4" />
                        {t('pack.addPack') || 'Ajouter au panier'}
                      </Button>
                    </div>
                  </div>
                </div>
              )}

              {/* DEFAULT VIEW: Bundle Cards + Custom Builder CTA */}
              {/* ===== PRE-CURATED BUNDLE CARDS ===== */}

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3 sm:gap-4 mb-4 sm:mb-6">
                {bundles.map((bundle) => {
                  const totalPrice = bundle.products.reduce((s, p) => s + p.price, 0);
                  const isJustAdded = bundleJustAdded === bundle.key;

                  return (
                    <div
                      key={bundle.key}
                      className="group relative rounded-2xl border-2 border-border bg-card overflow-hidden transition-all duration-300 hover:border-thunder-accent/40 hover:shadow-xl hover:shadow-thunder-accent/10 hover:-translate-y-1"
                    >
                      {/* Badge */}
                      {bundle.badge && (
                        <div className={`absolute top-3 right-3 z-10 px-2.5 py-1 rounded-full text-[10px] sm:text-xs font-bold shadow-lg ${bundle.badgeColor || 'bg-thunder-accent text-white'}`}>
                          {bundle.badge}
                        </div>
                      )}

                      <div className="p-4 sm:p-5">
                        {/* Bundle title */}
                        <div className="flex items-center gap-2 mb-3">
                          <span className="text-2xl sm:text-3xl">{bundle.emoji}</span>
                          <div>
                            <h4 className="text-base sm:text-lg font-extrabold text-foreground leading-tight">
                              {bundle.nameFr}
                            </h4>
                            <p className="text-[10px] sm:text-xs text-thunder-dimmed">3 produits + 1 cadeau 🎁</p>
                          </div>
                        </div>

                        {/* Product thumbnails row */}
                        <div className="flex items-center gap-2 sm:gap-3 mb-3">
                          {bundle.products.map((product, idx) => (
                            <div key={product.id} className="flex-1 min-w-0">
                              <div className="relative aspect-square rounded-xl overflow-hidden bg-thunder-surface border border-border mb-1.5 transition-transform duration-300 group-hover:scale-[1.03]"
                                style={{ transitionDelay: `${idx * 50}ms` }}
                              >
                                {product.img && (product.img.startsWith('http') || product.img.startsWith('/')) ? (
                                  <img
                                    src={getProductCardUrl(product.img)}
                                    alt={tDb(product, 'name')}
                                    className="h-full w-full object-cover"
                                    loading="lazy"
                                    decoding="async"
                                  />
                                ) : (
                                  <div className="h-full w-full flex items-center justify-center text-lg sm:text-xl">
                                    {bundle.emoji}
                                  </div>
                                )}
                              </div>
                              <p className="text-[8px] sm:text-[10px] font-medium text-foreground truncate text-center leading-tight">
                                {tDb(product, 'name')}
                              </p>
                              <p className="text-[8px] sm:text-[10px] font-bold text-thunder-accent text-center">
                                {product.price} {t('general.tnd')}
                              </p>
                            </div>
                          ))}
                          {/* Gift indicator */}
                          <div className="flex-1 min-w-0">
                            <div className="relative aspect-square rounded-xl overflow-hidden bg-green-500/10 border-2 border-dashed border-green-500/40 mb-1.5 flex items-center justify-center">
                              <div className="text-center">
                                <Gift className="h-5 w-5 sm:h-6 sm:w-6 text-green-500 mx-auto" />
                              </div>
                            </div>
                            <p className="text-[8px] sm:text-[10px] font-bold text-green-500 text-center">
                              GRATUIT 🎁
                            </p>
                          </div>
                        </div>

                        {/* Price & CTA */}
                        <div className="flex items-end justify-between gap-2 mt-2 pt-3 border-t border-border">
                          <div>
                            <p className="text-[10px] text-thunder-dimmed font-medium">Total pack</p>
                            <p className="text-xl sm:text-2xl font-black text-foreground leading-none">
                              {totalPrice} <span className="text-sm font-bold text-thunder-dimmed">{t('general.tnd')}</span>
                            </p>
                          </div>
                          <Button
                            className={`gap-2 font-bold text-xs sm:text-sm h-10 sm:h-11 px-4 sm:px-6 transition-all active:scale-[0.97] ${
                              isJustAdded
                                ? 'bg-green-500 hover:bg-green-600 text-white'
                                : 'bg-thunder-accent hover:bg-red-600 text-white shadow-lg shadow-thunder-accent/30 hover:shadow-xl hover:shadow-thunder-accent/40'
                            }`}
                            onClick={() => handleAddBundle(bundle)}
                            disabled={isJustAdded}
                          >
                            {isJustAdded ? (
                              <><Check className="h-4 w-4" />Ajouté !</>
                            ) : (
                              <>
                                <ShoppingCart className="h-4 w-4" />
                                <span className="hidden sm:inline">Je prends ce pack</span>
                                <span className="sm:hidden">Je prends</span>
                                <Sparkles className="h-3.5 w-3.5" />
                              </>
                            )}
                          </Button>
                        </div>
                      </div>
                    </div>
                  );
                })}

                {/* ===== PACK SUR MESURE CARD (Custom Builder) ===== */}
                <div
                  className="group relative rounded-2xl overflow-hidden cursor-pointer transition-all duration-300 hover:-translate-y-1 min-h-[260px] sm:min-h-[280px]"
                  onClick={() => setShowCustomBuilder(true)}
                >
                  {/* Gradient border effect */}
                  <div className="absolute inset-0 rounded-2xl bg-gradient-to-br from-thunder-accent via-yellow-500 to-thunder-accent p-[2px]">
                    <div className="h-full w-full rounded-2xl bg-card" />
                  </div>

                  <div className="relative p-4 sm:p-5 h-full flex flex-col">
                    {/* Dashed inner border accent */}
                    <div className="absolute inset-3 rounded-xl border-2 border-dashed border-thunder-accent/20 group-hover:border-thunder-accent/40 transition-colors pointer-events-none" />

                    <div className="relative text-center flex-1 flex flex-col items-center justify-center py-3 sm:py-4">
                      <span className="text-3xl sm:text-4xl block mb-2">🎨</span>
                      <h4 className="text-base sm:text-lg font-extrabold text-foreground mb-1">
                        Pack Sur Mesure
                      </h4>
                      <p className="text-[10px] sm:text-xs text-thunder-dimmed mb-3 max-w-[220px] mx-auto leading-relaxed">
                        Choisissez 3 produits parmi tout le catalogue + 1 cadeau gratuit
                      </p>

                      {/* Placeholder slots */}
                      <div className="flex items-center justify-center gap-1.5 sm:gap-2 mb-3">
                        {[1, 2, 3].map(i => (
                          <div key={i} className="w-9 h-9 sm:w-11 sm:h-11 rounded-lg border-2 border-dashed border-thunder-accent/30 flex items-center justify-center bg-thunder-accent/5 transition-colors group-hover:border-thunder-accent/50 group-hover:bg-thunder-accent/10">
                            <Plus className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-thunder-accent/50 group-hover:text-thunder-accent transition-colors" />
                          </div>
                        ))}
                        <Plus className="h-3 w-3 text-thunder-accent/40" />
                        <div className="w-9 h-9 sm:w-11 sm:h-11 rounded-lg border-2 border-dashed border-green-500/40 flex items-center justify-center bg-green-500/5">
                          <Gift className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-green-500" />
                        </div>
                      </div>

                      <Button
                        variant="outline"
                        className="border-thunder-accent text-thunder-accent hover:bg-thunder-accent hover:text-white font-bold text-xs sm:text-sm gap-2 transition-all active:scale-[0.97]"
                      >
                        <MousePointerClick className="h-4 w-4" />
                        Choisir mes produits
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom hint */}
              <p className="text-center text-[10px] sm:text-xs text-thunder-dimmed/60 mt-2">
                * Offre limitée — stock disponible sous réserve
              </p>
            </>
          )}
        </div>
      </div>
    </section>
  );
}
