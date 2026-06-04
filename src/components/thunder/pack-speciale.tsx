'use client';

import { useState, useMemo } from 'react';
import { Gift, Plus, Check, ShoppingCart } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { useSiteData, type ProductWithRelations } from '@/lib/use-data';
import { useStore } from '@/lib/store';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'sonner';
import { useI18n, useTDb } from '@/lib/i18n';
import { getProductCardUrl } from '@/lib/cloudinary';

const GIFT_OPTIONS = [
  { id: 'porte-cles-nom', nameKey: 'pack.giftPersonalized', emoji: '🔑' },
  { id: 'marque-pages', nameKey: 'pack.giftBookmark', emoji: '🔖' },
];

export function PackSpeciale() {
  const { products: rawProducts, categories, isLoading } = useSiteData();
  const { addToCart, getStock, setCartOpen } = useStore();
  const { t } = useI18n();
  const tDb = useTDb();

  // Get keychain products only
  const keychainProducts = useMemo(() => {
    return rawProducts.filter(p => p.cat === 'keychain' && p.stock > 0);
  }, [rawProducts]);

  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [giftAdded, setGiftAdded] = useState(false);
  const [selectedGift, setSelectedGift] = useState<string>('');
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
  const isGiftValid = selectedGift && (selectedGift !== 'porte-cles-nom' || personalizedName.trim());

  const handleAddPack = () => {
    if (!isPackComplete || !isGiftValid) return;

    // Add all 3 keychains to cart
    selectedIds.forEach(id => {
      const product = keychainProducts.find(p => p.id === id);
      if (product) {
        const defaultColor = product.colors?.[0];
        addToCart({
          id: product.id,
          name: product.name,
          nameAr: product.nameAr ?? undefined,
          color: defaultColor?.name || 'Standard',
          price: product.price,
          img: defaultColor?.img || product.img,
        });
      }
    });

    // Add free gift
    const giftOption = GIFT_OPTIONS.find(g => g.id === selectedGift);
    const giftName = selectedGift === 'porte-cles-nom'
      ? `${t('pack.giftPersonalized')} "${personalizedName.trim()}"`
      : `${t('pack.giftBookmark')}`;

    // Use the emoji as a visual indicator since gift items don't have product images
    const giftEmoji = selectedGift === 'porte-cles-nom' ? '🔑' : '🔖';

    addToCart({
      id: Date.now(), // Unique ID for each gift (avoids collision with real products and duplicate gifts)
      name: giftName,
      color: selectedGift === 'porte-cles-nom' ? `${t('pack.personalizedName')}: ${personalizedName.trim()}` : t('pack.giftBookmark'),
      price: 0,
      img: '',  // Empty img triggers the emoji fallback in cart-drawer
    });

    setGiftAdded(true);
    toast.success(t('pack.packAdded'));

    // Reset after short delay
    setTimeout(() => {
      setSelectedIds([]);
      setGiftAdded(false);
      setSelectedGift('');
      setPersonalizedName('');
      setCartOpen(true);
    }, 1500);
  };

  if (isLoading || keychainProducts.length < 3) return null;

  return (
    <section className="py-6 sm:py-8">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true }}
        transition={{ duration: 0.5 }}
        className="relative overflow-hidden rounded-2xl border-2 border-thunder-accent/30 bg-gradient-to-br from-thunder-accent/10 via-thunder-accent/5 to-green-500/10"
      >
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
              <motion.div
                className="h-full rounded-full bg-gradient-to-r from-thunder-accent to-green-500"
                initial={{ width: 0 }}
                animate={{ width: `${(selectedIds.length / 3) * 100}%` }}
                transition={{ duration: 0.3 }}
              />
            </div>
            <span className="text-xs font-semibold text-thunder-dimmed shrink-0">
              {selectedIds.length}/3
            </span>
          </div>

          {/* Keychain grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-1.5 sm:gap-3 mb-4 sm:mb-6">
            {keychainProducts.slice(0, 10).map((product) => {
              const isSelected = selectedIds.includes(product.id);
              return (
                <motion.button
                  key={product.id}
                  whileTap={{ scale: 0.97 }}
                  onClick={() => toggleSelect(product.id)}
                  className={`relative flex flex-col items-center gap-2 rounded-xl border-2 p-2 sm:p-3 transition-all ${
                    isSelected
                      ? 'border-thunder-accent bg-thunder-accent/10 shadow-lg shadow-thunder-accent/10'
                      : 'border-border bg-card hover:border-thunder-accent/30'
                  }`}
                >
                  {/* Selected check */}
                  {isSelected && (
                    <motion.div
                      initial={{ scale: 0 }}
                      animate={{ scale: 1 }}
                      className="absolute -top-1.5 -right-1.5 h-5 w-5 sm:h-6 sm:w-6 rounded-full bg-thunder-accent flex items-center justify-center shadow-md z-10"
                    >
                      <Check className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-white" />
                    </motion.div>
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
                    <p className="text-[10px] sm:text-xs font-medium text-foreground truncate">{tDb(product, 'name')}</p>
                    <p className="text-xs sm:text-sm font-bold text-thunder-accent">{product.price} {t('general.tnd')}</p>
                  </div>
                </motion.button>
              );
            })}
          </div>

          {/* Gift selection - shown when pack is complete */}
          <AnimatePresence mode="wait">
            {isPackComplete && (
              <motion.div
                initial={{ opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={{ opacity: 0, height: 0 }}
                className="rounded-xl border border-green-500/30 bg-green-500/5 p-3 sm:p-4 space-y-3"
              >
                <div>
                  <p className="text-sm font-semibold text-green-500 flex items-center gap-1.5">
                    <Gift className="h-4 w-4" />
                    {t('pack.chooseGift')}
                  </p>
                </div>

                {/* Gift options */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {GIFT_OPTIONS.map((gift) => (
                    <button
                      key={gift.id}
                      onClick={() => setSelectedGift(gift.id)}
                      className={`flex items-center gap-3 rounded-lg border-2 p-3 transition-all text-left ${
                        selectedGift === gift.id
                          ? 'border-green-500 bg-green-500/10 shadow-md'
                          : 'border-border bg-card hover:border-green-500/30'
                      }`}
                    >
                      <span className="text-2xl">{gift.emoji}</span>
                      <span className="text-sm font-medium text-foreground">{t(gift.nameKey)}</span>
                      {selectedGift === gift.id && (
                        <Check className="h-4 w-4 text-green-500 ml-auto shrink-0" />
                      )}
                    </button>
                  ))}
                </div>

                {/* Personalized name input for porte-clés */}
                {selectedGift === 'porte-cles-nom' && (
                  <motion.div
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="space-y-1.5"
                  >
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
                  </motion.div>
                )}

                {/* Pack summary & action */}
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pt-2 border-t border-green-500/20">
                  <div>
                    <p className="text-xs text-thunder-dimmed">
                      {selectedIds.map(id => tDb(keychainProducts.find(p => p.id === id) || { name: '' }, 'name')).join(' + ')} + 🎁 {t(GIFT_OPTIONS.find(g => g.id === selectedGift)?.nameKey || 'pack.freeGift')}
                      {selectedGift === 'porte-cles-nom' && personalizedName && ` "${personalizedName}"`}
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
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </motion.div>
    </section>
  );
}
