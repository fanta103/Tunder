'use client';

import { useState, useMemo } from 'react';
import { Gift, Plus, Check, ShoppingCart, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useSiteData, type ProductWithRelations } from '@/lib/use-data';
import { useStore } from '@/lib/store';
import { toast } from 'sonner';
import { useI18n, useTDb } from '@/lib/i18n';
import { getProductCardUrl } from '@/lib/cloudinary';

export function PackSpeciale() {
  const { products: rawProducts, categories, isProductsLoading } = useSiteData();
  const { addToCart, getStock, setCartOpen } = useStore();
  const { t } = useI18n();
  const tDb = useTDb();

  // Get all products with price > 10 TND (not just keychains), sorted by admin order
  const eligibleProducts = useMemo(() => {
    return rawProducts
      .filter(p => p.price > 10 && p.stock > 0)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.id - b.id);
  }, [rawProducts]);

  // Get gift products — products flagged as isGift in admin, sorted by order
  const giftProducts = useMemo(() => {
    const dbGifts = rawProducts
      .filter(p => p.isGift === true && p.stock > 0)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.id - b.id);
    if (dbGifts.length > 0) return dbGifts;
    // Fallback: cheapest products with stock (these are the free gifts)
    return rawProducts
      .filter(p => p.price <= 10 && p.stock > 0)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.id - b.id)
      .slice(0, 6);
  }, [rawProducts]);

  // Calculate items per row based on grid columns
  // Grid: grid-cols-3 sm:4 md:5 lg:6 xl:8
  const getItemsPerRow = () => {
    if (typeof window === 'undefined') return 8;
    const width = window.innerWidth;
    if (width >= 1280) return 8;
    if (width >= 1024) return 6;
    if (width >= 768) return 5;
    if (width >= 640) return 4;
    return 3;
  };

  const ROWS_INITIAL = 2;
  const [visibleCount, setVisibleCount] = useState(() => getItemsPerRow() * ROWS_INITIAL);
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [giftAdded, setGiftAdded] = useState(false);
  const [selectedGiftId, setSelectedGiftId] = useState<number | null>(null);
  const [personalizedName, setPersonalizedName] = useState('');

  const toggleSelect = (id: number) => {
    setSelectedIds(prev => {
      if (prev.includes(id)) {
        return prev.filter(x => x !== id);
      }
      if (prev.length >= 3) {
        toast.info(t('pack.max3'));
        return prev;
      }
      return [...prev, id];
    });
    setGiftAdded(false);
  };

  const isPackComplete = selectedIds.length === 3;
  const selectedGiftProduct = giftProducts.find(p => p.id === selectedGiftId);
  const isGiftValid = selectedGiftId !== null;
  // Personalization ONLY for "Porte-clés avec Nom Personnalisé" — show name field
  // All other gifts are added directly without a name input
  const isGiftPersonalizable = !!selectedGiftProduct && selectedGiftProduct.name.toLowerCase().includes('personnali');

  const handleAddPack = () => {
    if (!isPackComplete || !isGiftValid) return;

    // Generate a unique packId to link all items together
    const packId = Date.now();

    // Add all 3 selected products to cart with packId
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

    // Add free gift with same packId
    if (selectedGiftProduct) {
      // Only add personalization for "Porte-clés avec Nom Personnalisé"
      const shouldPersonalize = isGiftPersonalizable && personalizedName.trim();
      const giftName = shouldPersonalize
        ? `${tDb(selectedGiftProduct, 'name')} "${personalizedName.trim()}"`
        : tDb(selectedGiftProduct, 'name');

      addToCart({
        id: selectedGiftProduct.id, // Real product ID for stock tracking
        name: `🎁 ${giftName}`,
        color: shouldPersonalize ? `${t('pack.personalizedName')}: ${personalizedName.trim()}` : 'Cadeau gratuit',
        price: 0,
        img: selectedGiftProduct.img || '',
        packId,
        isGiftItem: true, // Mark as free gift — skip stock decrease
      });
    } else if (selectedGiftId !== null) {
      // Fallback gift: no matching DB product, add a generic gift item
      const fallbackNames: Record<number, string> = {
        [-1]: t('pack.giftPersonalized') || 'Porte-clés personnalisé',
        [-2]: t('pack.giftBookmark') || 'Signet 3D',
      };
      const fallbackName = fallbackNames[selectedGiftId] || 'Cadeau gratuit';
      addToCart({
        id: selectedGiftId, // Negative ID for fallback gifts
        name: `🎁 ${fallbackName}`,
        color: 'Cadeau gratuit',
        price: 0,
        img: '',
        packId,
        isGiftItem: true,
      });
    }

    setGiftAdded(true);
    toast.success(t('pack.packAdded'));

    // Reset after short delay
    setTimeout(() => {
      setSelectedIds([]);
      setGiftAdded(false);
      setSelectedGiftId(null);
      setPersonalizedName('');
      setCartOpen(true);
    }, 1500);
  };

  const hasMore = visibleCount < eligibleProducts.length;

  if (isProductsLoading || eligibleProducts.length < 3) return null;

  return (
    <section className="py-6 sm:py-8">
      <div className="relative overflow-hidden border-2 border-thunder-accent/30 bg-gradient-to-br from-thunder-accent/10 via-thunder-accent/5 to-green-500/10 animate-slideUp">
        {/* Animated shimmer */}
        <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent animate-pulse" />

        <div className="relative p-4 sm:p-6 lg:p-8">
          {/* Header */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 sm:gap-4 mb-4 sm:mb-6">
            <div className="flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-2xl bg-thunder-accent/20 border border-thunder-accent/30 shrink-0">
              <Gift className="h-6 w-6 sm:h-7 sm:w-7 text-thunder-accent" />
            </div>
            <div>
              <div className="flex items-center gap-2 mb-1">
                <span className="text-xs font-bold uppercase tracking-widest text-green-500">{t('pack.specialOffer')}</span>
                <Badge className="bg-green-500/20 text-green-400 border-green-500/30 text-[10px]" variant="outline">
                  {t('pack.freeGift')}
                </Badge>
              </div>
              <h3 className="text-lg sm:text-xl lg:text-2xl font-bold text-foreground">
                {t('pack.title')}
              </h3>
              <p className="text-xs sm:text-sm text-thunder-dimmed mt-1">
                {t('pack.description')}
              </p>
            </div>
          </div>

          {/* Progress */}
          <div className="flex items-center gap-3 mb-4 sm:mb-6 px-1">
            <div className="flex-1 h-2 rounded-full bg-thunder-surface overflow-hidden">
              <div
                className="h-full rounded-full bg-gradient-to-r from-thunder-accent to-green-500 transition-all duration-300"
                style={{ width: `${(selectedIds.length / 3) * 100}%` }}
              />
            </div>
            <span className="text-xs font-semibold text-thunder-dimmed shrink-0">
              {selectedIds.length}/3
            </span>
          </div>

          {/* Product grid — 2 rows initially */}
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
                  {/* Selected check */}
                  {isSelected && (
                    <div className="absolute -top-1.5 -right-1.5 h-5 w-5 sm:h-6 sm:w-6 rounded-full bg-thunder-accent flex items-center justify-center shadow-md z-10 animate-scaleIn">
                      <Check className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-white" />
                    </div>
                  )}

                  {/* Image */}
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

                  {/* Name & price */}
                  <div className="text-center w-full min-w-0">
                    <p className="text-[9px] sm:text-xs font-medium text-foreground truncate">{tDb(product, 'name')}</p>
                    <p className="text-[10px] sm:text-sm font-bold text-thunder-accent">{product.price} {t('general.tnd')}</p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Charger plus */}
          {hasMore && (
            <div className="flex justify-center mb-4 sm:mb-6">
              <Button
                variant="outline"
                size="sm"
                className="border-thunder-accent/30 text-thunder-accent hover:bg-thunder-accent/10 text-xs sm:text-sm gap-1.5"
                onClick={() => setVisibleCount(prev => prev + getItemsPerRow() * 2)}
              >
                <ChevronDown className="h-3.5 w-3.5" />
                {t('general.loadMore') || 'Charger plus'}
              </Button>
            </div>
          )}

          {/* Gift selection - shown when pack is complete */}
          {isPackComplete && (
            <div className="rounded-xl border border-green-500/30 bg-green-500/5 p-3 sm:p-4 space-y-3 animate-slideUp">
              <div>
                <p className="text-sm font-semibold text-green-500 flex items-center gap-1.5">
                  <Gift className="h-4 w-4" />
                  {t('pack.chooseGift')}
                </p>
              </div>

              {/* Gift options — with product images */}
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
                        {/* Selected check */}
                        {isSelected && (
                          <div className="absolute -top-1.5 -right-1.5 h-5 w-5 sm:h-6 sm:w-6 rounded-full bg-green-500 flex items-center justify-center shadow-md z-10 animate-scaleIn">
                            <Check className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-white" />
                          </div>
                        )}

                        {/* Gift image */}
                        <div className="w-full aspect-square rounded-lg overflow-hidden bg-thunder-surface">
                          {gift.img && (gift.img.startsWith('http') || gift.img.startsWith('/')) ? (
                            <img
                              src={getProductCardUrl(gift.img)}
                              alt={tDb(gift, 'name')}
                              className="h-full w-full object-cover"
                              loading="lazy"
                              decoding="async"
                            />
                          ) : (
                            <div className="h-full w-full flex items-center justify-center text-2xl">🎁</div>
                          )}
                        </div>

                        {/* Gift name */}
                        <div className="w-full min-w-0">
                          <p className="text-[9px] sm:text-xs font-medium text-foreground truncate">{tDb(gift, 'name')}</p>
                          <p className="text-[9px] sm:text-[10px] font-bold text-green-500">Gratuit</p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              ) : (
                /* Fallback if no gift products found */
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <button
                    onClick={() => setSelectedGiftId(-1)}
                    className={`flex items-center gap-3 rounded-lg border-2 p-3 transition-all text-left ${
                      selectedGiftId === -1
                        ? 'border-green-500 bg-green-500/10 shadow-md'
                        : 'border-border bg-card hover:border-green-500/30'
                    }`}
                  >
                    <span className="text-2xl">🔑</span>
                    <span className="text-sm font-medium text-foreground">{t('pack.giftPersonalized')}</span>
                    {selectedGiftId === -1 && <Check className="h-4 w-4 text-green-500 ml-auto shrink-0" />}
                  </button>
                  <button
                    onClick={() => setSelectedGiftId(-2)}
                    className={`flex items-center gap-3 rounded-lg border-2 p-3 transition-all text-left ${
                      selectedGiftId === -2
                        ? 'border-green-500 bg-green-500/10 shadow-md'
                        : 'border-border bg-card hover:border-green-500/30'
                    }`}
                  >
                    <span className="text-2xl">🔖</span>
                    <span className="text-sm font-medium text-foreground">{t('pack.giftBookmark')}</span>
                    {selectedGiftId === -2 && <Check className="h-4 w-4 text-green-500 ml-auto shrink-0" />}
                  </button>
                </div>
              )}

              {/* Personalized name input — ONLY for "Porte-clés avec Nom Personnalisé" */}
              {selectedGiftId && isGiftPersonalizable && (
                <div className="space-y-1.5 animate-slideUp">
                  <Label className="text-xs font-semibold text-foreground">
                    {t('pack.nameToCustomize')}
                  </Label>
                  <Input
                    placeholder={t('pack.nameExample')}
                    value={personalizedName}
                    onChange={(e) => setPersonalizedName(e.target.value)}
                    className="h-10 text-sm bg-card border-green-500/30 focus:border-green-500"
                    maxLength={20}
                  />
                  <p className="text-[10px] text-thunder-dimmed">
                    {t('pack.nameHint')}
                  </p>
                </div>
              )}

              {/* Pack summary & action */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-2 border-t border-green-500/20">
                <div>
                  <p className="text-xs text-thunder-dimmed">
                    {selectedIds.map(id => tDb(eligibleProducts.find(p => p.id === id) || { name: '' }, 'name')).join(' + ')} + 🎁 {selectedGiftProduct ? tDb(selectedGiftProduct, 'name') : 'Cadeau'}
                    {personalizedName && ` "${personalizedName}"`}
                  </p>
                </div>
                <Button
                  className="bg-green-500 hover:bg-green-600 text-white gap-2 shrink-0 w-full sm:w-auto"
                  onClick={handleAddPack}
                  disabled={giftAdded || !isGiftValid}
                >
                  {giftAdded ? (
                    <>
                      <Check className="h-4 w-4" />
                      {t('pack.added')}
                    </>
                  ) : (
                    <>
                      <ShoppingCart className="h-4 w-4" />
                      {t('pack.addPack')}
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
