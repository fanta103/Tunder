'use client';

import { useState, useMemo } from 'react';
import { Gift, Plus, Check, ShoppingCart, ChevronDown, MousePointerClick, Sparkles } from 'lucide-react';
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
    return rawProducts
      .filter(p => p.price <= 10 && p.stock > 0)
      .sort((a, b) => (a.order ?? 0) - (b.order ?? 0) || a.id - b.id)
      .slice(0, 6);
  }, [rawProducts]);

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
  const isGiftPersonalizable = !!selectedGiftProduct && selectedGiftProduct.name.toLowerCase().includes('personnali');

  // Current step for visual guide
  const currentStep = selectedIds.length === 0 ? 1 : selectedIds.length < 3 ? 1 : !isGiftValid ? 2 : 3;

  const handleAddPack = () => {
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
      const fallbackName = fallbackNames[selectedGiftId] || 'Cadeau gratuit';
      addToCart({
        id: selectedGiftId,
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
      <div className="relative overflow-hidden border-2 border-thunder-accent/40 bg-gradient-to-br from-thunder-accent/10 via-thunder-accent/5 to-green-500/5">
        <div className="relative p-4 sm:p-6 lg:p-8">

          {/* ===== HEADER — Big, clear, impossible to miss ===== */}
          <div className="text-center mb-5 sm:mb-6">
            <div className="inline-flex items-center gap-2 mb-2">
              <Gift className="h-5 w-5 sm:h-6 sm:w-6 text-thunder-accent" />
              <span className="text-sm sm:text-base font-bold text-thunder-accent uppercase tracking-wider">{t('pack.specialOffer')}</span>
              <Gift className="h-5 w-5 sm:h-6 sm:w-6 text-thunder-accent" />
            </div>
            <h3 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold text-foreground mb-2">
              {t('pack.title')}
            </h3>
            <p className="text-sm sm:text-base text-foreground/70 max-w-lg mx-auto font-medium">
              {t('pack.description')}
            </p>
          </div>

          {/* ===== 3-STEP VISUAL GUIDE — clear process ===== */}
          <div className="flex items-center justify-center gap-2 sm:gap-4 mb-5 sm:mb-6">
            {/* Step 1: Select 3 products */}
            <div className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all duration-300 ${
              currentStep === 1
                ? 'bg-thunder-accent text-white shadow-md scale-105'
                : selectedIds.length >= 3
                  ? 'bg-green-500/20 text-green-600'
                  : 'bg-gray-100 text-gray-400'
            }`}>
              <div className={`flex h-5 w-5 sm:h-6 sm:w-6 items-center justify-center rounded-full text-[10px] sm:text-xs font-bold ${
                selectedIds.length >= 3 ? 'bg-green-500 text-white' : currentStep === 1 ? 'bg-white/30 text-white' : 'bg-gray-300 text-white'
              }`}>
                {selectedIds.length >= 3 ? <Check className="h-3 w-3 sm:h-3.5 sm:w-3.5" /> : '1'}
              </div>
              <MousePointerClick className="h-3.5 w-3.5 sm:h-4 sm:w-4 hidden sm:block" />
              <span>{t('pack.step1') || 'Choisir 3 produits'}</span>
              <Badge className="bg-white/20 text-[9px] px-1 py-0 h-4" variant="outline">
                {selectedIds.length}/3
              </Badge>
            </div>

            {/* Arrow */}
            <div className="text-gray-300 text-lg">›</div>

            {/* Step 2: Choose free gift */}
            <div className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all duration-300 ${
              currentStep === 2
                ? 'bg-green-500 text-white shadow-md scale-105'
                : isGiftValid
                  ? 'bg-green-500/20 text-green-600'
                  : 'bg-gray-100 text-gray-400'
            }`}>
              <div className={`flex h-5 w-5 sm:h-6 sm:w-6 items-center justify-center rounded-full text-[10px] sm:text-xs font-bold ${
                isGiftValid ? 'bg-green-500 text-white' : currentStep === 2 ? 'bg-white/30 text-white' : 'bg-gray-300 text-white'
              }`}>
                {isGiftValid ? <Check className="h-3 w-3 sm:h-3.5 sm:w-3.5" /> : '2'}
              </div>
              <Gift className="h-3.5 w-3.5 sm:h-4 sm:w-4 hidden sm:block" />
              <span>{t('pack.step2') || 'Choisir cadeau gratuit'}</span>
            </div>

            {/* Arrow */}
            <div className="text-gray-300 text-lg">›</div>

            {/* Step 3: Add to cart */}
            <div className={`flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-full text-xs sm:text-sm font-semibold transition-all duration-300 ${
              currentStep === 3
                ? 'bg-green-500 text-white shadow-md scale-105'
                : 'bg-gray-100 text-gray-400'
            }`}>
              <div className={`flex h-5 w-5 sm:h-6 sm:w-6 items-center justify-center rounded-full text-[10px] sm:text-xs font-bold ${
                currentStep === 3 ? 'bg-white/30 text-white' : 'bg-gray-300 text-white'
              }`}>
                3
              </div>
              <ShoppingCart className="h-3.5 w-3.5 sm:h-4 sm:w-4 hidden sm:block" />
              <span>{t('pack.step3') || 'Ajouter au panier'}</span>
            </div>
          </div>

          {/* ===== SELECTED ITEMS PREVIEW — shows what's been selected ===== */}
          {selectedIds.length > 0 && (
            <div className="flex items-center gap-2 mb-4 px-1 animate-slideUp">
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
                {/* Empty slots */}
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

          {/* ===== PRODUCT GRID ===== */}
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
                    onClick={() => setVisibleCount(prev => prev + getItemsPerRow() * 2)}
                  >
                    <ChevronDown className="h-3.5 w-3.5" />
                    {t('general.loadMore') || 'Charger plus'}
                  </Button>
                </div>
              )}
            </>
          )}

          {/* ===== GIFT SELECTION — step 2 ===== */}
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
                            <Check className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-white" />
                          </div>
                        )}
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

              {/* Pack summary & action — step 3 */}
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
                    onClick={handleAddPack}
                    disabled={giftAdded || !isGiftValid}
                  >
                    {giftAdded ? (
                      <>
                        <Check className="h-5 w-5" />
                        {t('pack.added')}
                      </>
                    ) : (
                      <>
                        <ShoppingCart className="h-5 w-5" />
                        {t('pack.addPack')}
                      </>
                    )}
                  </Button>
                </div>
              )}
            </div>
          )}

          {/* ===== BACK BUTTON — when in gift step, allow going back to products ===== */}
          {currentStep >= 2 && isPackComplete && (
            <div className="flex justify-center mt-3">
              <button
                onClick={() => {
                  setSelectedIds([]);
                  setSelectedGiftId(null);
                  setPersonalizedName('');
                }}
                className="text-xs text-thunder-dimmed hover:text-thunder-accent underline underline-offset-2 transition-colors"
              >
                {t('pack.startOver') || 'Recommencer la sélection'}
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
