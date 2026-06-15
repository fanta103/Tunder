'use client';

import { useState, useMemo } from 'react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
} from '@/components/ui/sheet';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Trash2, ShoppingBag, Truck, AlertCircle, MessageCircle, Mail, Loader2, CheckCircle, User, Phone, MapPin, Building, Hash, MailOpen } from 'lucide-react';
import { useStore } from '@/lib/store';
import { useSiteData } from '@/lib/use-data';
import { trackInitiateCheckout, trackPurchase } from '@/lib/tracking';
import { toast } from 'sonner';
import { useI18n, useTDb } from '@/lib/i18n';
import { getCartImageUrl } from '@/lib/cloudinary';

interface BillingDetails {
  firstName: string;
  lastName: string;
  city: string;
  region: string;
  postalCode: string;
  street: string;
  phone: string;
  email: string;
}

const emptyBilling: BillingDetails = {
  firstName: '',
  lastName: '',
  city: '',
  region: '',
  postalCode: '',
  street: '',
  phone: '',
  email: '',
};

const tunisianRegions = [
  'Tunis', 'Ariana', 'Ben Arous', 'Manouba',
  'Nabeul', 'Zaghouan',
  'Bizerte', 'Béja', 'Jendouba', 'Le Kef', 'Siliana',
  'Sousse', 'Monastir', 'Mahdia',
  'Sfax', 'Kairouan', 'Kasserine', 'Sidi Bouzid',
  'Gabès', 'Médenine', 'Tataouine',
  'Gafsa', 'Tozeur', 'Kébili',
];

// Mapping: delivery zone name → gouvernorat (auto-fill region from city)
const cityToRegionMap: Record<string, string> = {
  // Grand Tunis
  'Tunis': 'Tunis', 'La Marsa': 'Tunis', 'Carthage': 'Tunis', 'Sidi Bou Said': 'Tunis',
  'Le Bardo': 'Tunis', 'La Goulette': 'Tunis', 'El Ouardia': 'Tunis', 'Bab Souika': 'Tunis',
  'Ariana': 'Ariana', 'Raoued': 'Ariana', 'Ettadhamen': 'Ariana', 'Sidi Thabet': 'Ariana',
  'Ben Arous': 'Ben Arous', 'Hammam Lif': 'Ben Arous', 'Mohamedia': 'Ben Arous',
  'Mornag': 'Ben Arous', 'Ezzahra': 'Ben Arous', 'Radès': 'Ben Arous',
  'Manouba': 'Manouba', 'Oued Ellil': 'Manouba', 'Tebourba': 'Manouba', 'Djedeida': 'Manouba',
  // Cap Bon / Nabeul
  'Nabeul Centre': 'Nabeul', 'Nabeul': 'Nabeul', 'Hammamet': 'Nabeul', 'Soliman': 'Nabeul',
  'Grombalia': 'Nabeul', 'Korba': 'Nabeul', 'Kelibia': 'Nabeul', 'Menzel Temime': 'Nabeul',
  'Béni Khalled': 'Nabeul', 'Menzel Bouzelfa': 'Nabeul', 'Dar Chaabane': 'Nabeul',
  'Bou Argoub': 'Nabeul', 'Takelsa': 'Nabeul',
  'Zaghouan': 'Zaghouan', 'Zriba': 'Zaghouan', 'Fahs': 'Zaghouan', 'Bir Salah': 'Zaghouan',
  // Nord-Ouest
  'Bizerte': 'Bizerte', 'Menzel Bourguiba': 'Bizerte', 'Raf Raf': 'Bizerte',
  'Zarzouna': 'Bizerte', 'Sejnane': 'Bizerte', 'Aousja': 'Bizerte',
  'Béja': 'Béja', 'Testour': 'Béja', 'Nefza': 'Béja', 'Téboursouk': 'Béja', 'Amdoun': 'Béja',
  'Jendouba': 'Jendouba', 'Tabarka': 'Jendouba', 'Aïn Draham': 'Jendouba',
  'Fernana': 'Jendouba', 'Ghardimaou': 'Jendouba', 'Bou Salem': 'Jendouba',
  'Le Kef': 'Le Kef', 'Dahmani': 'Le Kef', 'Ksour': 'Le Kef', 'Tajerouine': 'Le Kef',
  'Siliana': 'Siliana', 'Le Krib': 'Siliana', 'Gaafour': 'Siliana',
  'Bou Arada': 'Siliana', 'Makthar': 'Siliana',
  // Centre-Est
  'Sousse': 'Sousse', 'Hammam Sousse': 'Sousse', 'Akouda': 'Sousse',
  'Bouficha': 'Sousse', 'Hergla': 'Sousse', 'Enfidha': 'Sousse', 'Kalaâ Kebira': 'Sousse',
  'Monastir': 'Monastir', 'Ksar Hellal': 'Monastir', 'Moknine': 'Monastir',
  'Jemmal': 'Monastir', 'Bembla': 'Monastir', 'Sayada': 'Monastir', 'Lemta': 'Monastir',
  'Mahdia': 'Mahdia', 'Chebba': 'Mahdia', 'El Jem': 'Mahdia',
  'Sidi Bouzid': 'Sidi Bouzid', 'Meknassy': 'Sidi Bouzid', 'Jilma': 'Sidi Bouzid',
  // Sud
  'Sfax': 'Sfax', 'Sakiet Ezzit': 'Sfax', 'Agareb': 'Sfax',
  'Kairouan': 'Kairouan', 'Sbikha': 'Kairouan', 'Hajeb El Ayoun': 'Kairouan', 'Bou Hajla': 'Kairouan',
  'Kasserine': 'Kasserine', 'Sbeitla': 'Kasserine', 'Thala': 'Kasserine', 'Foussana': 'Kasserine',
  'Gabès': 'Gabès', 'Matmata': 'Gabès', 'El Hamma': 'Gabès', 'Mareth': 'Gabès',
  'Médenine': 'Médenine', 'Djerba': 'Médenine', 'Zarzis': 'Médenine',
  'Ben Guerdane': 'Médenine', 'Houmt Souk': 'Médenine', 'Midoun': 'Médenine',
  'Tataouine': 'Tataouine', 'Remada': 'Tataouine', 'Dehiba': 'Tataouine',
  'Gafsa': 'Gafsa', 'Métlaoui': 'Gafsa', 'Redeyef': 'Gafsa', 'El Ksar': 'Gafsa',
  'Tozeur': 'Tozeur', 'Nefta': 'Tozeur', 'Degache': 'Tozeur', 'Hamma': 'Tozeur',
  'Kébili': 'Kébili', 'Douz': 'Kébili', 'El Faouar': 'Kébili',
};

function getRegionFromCity(cityName: string): string {
  if (cityToRegionMap[cityName]) return cityToRegionMap[cityName];
  const clean = cityName.replace(/\s*\(\+.*\)\s*/, '').trim();
  if (cityToRegionMap[clean]) return cityToRegionMap[clean];
  for (const key of Object.keys(cityToRegionMap)) {
    if (clean.startsWith(key) || key.startsWith(clean)) return cityToRegionMap[key];
  }
  for (const region of tunisianRegions) {
    if (clean.includes(region) || region.includes(clean)) return region;
  }
  return '';
}

export function CartDrawer() {
  const { deliveryZones, settings } = useSiteData();
  const {
    cart, cartOpen, setCartOpen,
    removeFromCart, clearCart,
    getCartTotal, getCartCount,
    getDeliveryFee, updateQuantity,
  } = useStore();
  const { t } = useI18n();
  const tDb = useTDb();

  const [billing, setBilling] = useState<BillingDetails>(emptyBilling);
  const [sendingEmailOrder, setSendingEmailOrder] = useState(false);
  const [emailOrderSent, setEmailOrderSent] = useState(false);
  const [billingModalOpen, setBillingModalOpen] = useState(false);

  const cartTotal = getCartTotal();
  const cartCount = getCartCount();
  const deliveryFee = getDeliveryFee(billing.city, settings?.freeZones, settings?.deliveryFee);
  const total = cartTotal + deliveryFee;

  const freeZoneList = useMemo(() => {
    return settings?.freeZones ? settings.freeZones.split(',').map((z) => z.trim()) : ['Nabeul Centre', 'Soliman', 'Grombalia'];
  }, [settings]);

  const isFreeZone = freeZoneList.includes(billing.city);

  const isBillingValid =
    billing.firstName.trim() &&
    billing.lastName.trim() &&
    billing.city.trim() &&
    billing.region.trim() &&
    billing.postalCode.trim() &&
    billing.street.trim() &&
    billing.phone.trim() &&
    billing.email.trim();

  const canOrder = cart.length > 0 && isBillingValid;

  const resetOrderForm = () => {
    setEmailOrderSent(false);
    setBilling(emptyBilling);
  };

  const handleWhatsAppOrder = () => {
    if (cart.length === 0) {
      toast.error(t('cart.empty'));
      return;
    }

    if (!isBillingValid) {
      toast.error(t('cart.fillBilling'));
      return;
    }

    // Track initiate checkout event
    trackInitiateCheckout(cartTotal, cartCount);

    const fee = settings?.deliveryFee ?? 8;
    const items = cart.map((item) => `• ${tDb(item, 'name')} (${item.color}) x${item.quantity} = ${item.price * item.quantity} ${t('general.tnd')}`).join('\n');
    const customerInfo = `\n${t('cart.firstName')}: ${billing.firstName}\n${t('cart.lastName')}: ${billing.lastName}\n${t('cart.phone')}: ${billing.phone}\n${t('cart.email')}: ${billing.email}\n${t('cart.street')}: ${billing.street}\n${t('cart.city')}: ${billing.city}\n${t('cart.region')}: ${billing.region}\n${t('cart.postalCode')}: ${billing.postalCode}`;
    const message = `Bonjour ! Je souhaite commander :\n\n${items}${customerInfo}\n\n${t('cart.subtotal')}: ${cartTotal} ${t('general.tnd')}\n${t('cart.delivery')}: ${billing.city ? (isFreeZone ? t('cart.freeDelivery') : `${fee} ${t('general.tnd')}`) : t('cart.toConfirm')}\n${t('cart.total')}: ${billing.city ? `${total} ${t('general.tnd')}` : t('cart.toConfirm')}\n\nMerci !`;
    const whatsappUrl = settings?.whatsappUrl || `https://wa.me/21650036264`;
    window.open(`${whatsappUrl}?text=${encodeURIComponent(message)}`, '_blank');
    setBillingModalOpen(false);
  };

  const handleEmailOrder = async () => {
    if (cart.length === 0) {
      toast.error(t('cart.empty'));
      return;
    }

    if (!isBillingValid) {
      toast.error(t('cart.fillBilling'));
      return;
    }

    // Track initiate checkout event
    trackInitiateCheckout(cartTotal, cartCount);

    setSendingEmailOrder(true);
    try {
      const itemsJson = cart.map((item) => ({
        name: tDb(item, 'name'),
        color: item.color,
        quantity: item.quantity,
        price: item.price,
        total: item.price * item.quantity,
      }));

      const customerAddress = `${billing.street}, ${billing.city}, ${billing.region} ${billing.postalCode}`;

      const res = await fetch('/api/send-order-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: `${billing.firstName} ${billing.lastName}`,
          customerPhone: billing.phone.trim(),
          customerEmail: billing.email.trim(),
          customerAddress,
          customerCity: billing.city.trim(),
          customerRegion: billing.region.trim(),
          customerPostalCode: billing.postalCode.trim(),
          customerStreet: billing.street.trim(),
          customerZone: billing.city,
          items: itemsJson,
          subtotal: cartTotal,
          deliveryFee,
          total,
          source: 'cart',
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.details || data.error || 'Erreur lors de l\'envoi');
      }

      setEmailOrderSent(true);
      setBillingModalOpen(false);
      // Track purchase event
      if (data.orderId) {
        trackPurchase(String(data.orderId), total);
      }
      toast.success(t('cart.orderSuccess'));
      clearCart();
    } catch (err: any) {
      toast.error(err.message || 'Erreur lors de l\'envoi de la commande par email');
    } finally {
      setSendingEmailOrder(false);
    }
  };

  const handleClearCart = () => {
    clearCart();
    toast.success(t('cart.cleared'));
  };

  const handleClose = (open: boolean) => {
    setCartOpen(open);
    if (!open && emailOrderSent) {
      resetOrderForm();
    }
  };

  const updateBilling = (field: keyof BillingDetails, value: string) => {
    setBilling({ ...billing, [field]: value });
  };

  return (
    <Sheet open={cartOpen} onOpenChange={handleClose}>
      <SheetContent side="right" className="w-full sm:max-w-md flex flex-col p-0">
        <SheetHeader className="p-4 pb-2">
          <SheetTitle className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-thunder-accent" />
            {t('cart.title')} ({cartCount})
          </SheetTitle>
        </SheetHeader>

        {emailOrderSent ? (
          /* Order success */
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="h-16 w-16 rounded-full bg-green-500/15 flex items-center justify-center mb-4">
              <CheckCircle className="h-8 w-8 text-green-500" />
            </div>
            <h3 className="text-lg font-bold text-foreground mb-2">{t('cart.orderSuccess')}</h3>
            <p className="text-sm text-thunder-dimmed mb-6">
              {t('cart.orderSuccessDesc')}
            </p>
            <Button
              className="bg-thunder-accent hover:bg-thunder-accent-light text-white"
              onClick={() => { setCartOpen(false); resetOrderForm(); }}
            >
              {t('cart.close')}
            </Button>
          </div>
        ) : (
          <>
            {/* Cart items */}
            <div className="flex-1 overflow-y-auto px-4 py-2">
              {cart.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-thunder-dimmed">
                  <ShoppingBag className="h-12 w-12 mb-3 opacity-30" />
                  <p className="text-sm">{t('cart.empty')}</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {cart.map((item) => (
                    <div key={`${item.id}-${item.color}-${item.customization || ''}`} className="flex gap-3 rounded-lg bg-card border border-border p-3">
                      {item.img && item.img.length > 0 ? (
                        <img
                          src={getCartImageUrl(item.img)}
                          alt={tDb(item, 'name')}
                          className="h-12 w-12 rounded-md object-cover shrink-0"
                          loading="lazy"
                          decoding="async"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            target.style.display = 'none';
                            const fallback = target.nextElementSibling as HTMLElement;
                            if (fallback) fallback.style.display = 'flex';
                          }}
                        />
                      ) : null}
                      <div
                        className={`h-12 w-12 rounded-md shrink-0 items-center justify-center text-2xl ${item.img && item.img.length > 0 ? 'hidden' : 'flex'} bg-thunder-surface`}
                      >
                        {item.price === 0 ? '🎁' : '🖨️'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-medium text-foreground truncate">{tDb(item, 'name')}</h4>
                        {item.color !== 'default' && item.color !== 'Standard' && (
                          <p className="text-xs text-thunder-dimmed">{item.color}</p>
                        )}
                        {item.customization && (
                          <p className="text-xs text-thunder-accent truncate">✏️ {item.customization}</p>
                        )}
                        <div className="flex items-center gap-2 mt-1">
                          <div className="flex items-center gap-1">
                            <Button
                              variant="outline"
                              size="icon"
                              className="h-6 w-6"
                              onClick={() => updateQuantity(item.id, item.color, Math.max(0, item.quantity - 1), item.customization)}
                              disabled={item.quantity <= 1}
                            >
                              <span className="text-xs">−</span>
                            </Button>
                            <span className="text-xs font-medium w-5 text-center">{item.quantity}</span>
                            <Button
                              variant="outline"
                              size="icon"
                              className="h-6 w-6"
                              onClick={() => updateQuantity(item.id, item.color, item.quantity + 1, item.customization)}
                            >
                              <span className="text-xs">+</span>
                            </Button>
                          </div>
                        </div>
                        <div className="flex items-center justify-between mt-1">
                          <span className="text-xs text-thunder-dimmed">
                            {item.price} × {item.quantity} = <span className="font-semibold text-thunder-accent">{item.price * item.quantity} {t('general.tnd')}</span>
                          </span>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 text-destructive hover:text-destructive"
                            onClick={() => removeFromCart(item.id, item.color, item.customization, item.packId)}
                          >
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer */}
            {cart.length > 0 && (
              <SheetFooter className="border-t border-border p-3 sm:p-4 space-y-3">
                {/* Total */}
                <div className="space-y-1 w-full text-sm">
                  <div className="flex justify-between text-thunder-dimmed">
                    <span>{t('cart.subtotal')}</span>
                    <span>{cartTotal} {t('general.tnd')}</span>
                  </div>
                  <div className="flex justify-between text-thunder-dimmed">
                    <span>{t('cart.delivery')}</span>
                    <span>{billing.city ? (isFreeZone ? t('cart.freeDelivery') : `${settings?.deliveryFee ?? 8} ${t('general.tnd')}`) : '—'}</span>
                  </div>
                  <div className="flex justify-between font-bold text-foreground text-base pt-1">
                    <span>{t('cart.total')}</span>
                    <span className="text-thunder-accent">{billing.city ? `${total} ${t('general.tnd')}` : '—'}</span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-col gap-2 w-full">
                  <Button
                    className="w-full bg-thunder-accent hover:bg-thunder-accent-light text-white gap-2"
                    onClick={() => setBillingModalOpen(true)}
                  >
                    <ShoppingBag className="h-4 w-4" />
                    {t('cart.validate')}
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full text-destructive hover:text-destructive hover:bg-destructive/10"
                    onClick={handleClearCart}
                  >
                    <Trash2 className="h-3.5 w-3.5 mr-1" />
                    {t('cart.clear')}
                  </Button>
                </div>
              </SheetFooter>
            )}
          </>
        )}
      </SheetContent>

      {/* Billing Details Modal */}
      <Dialog open={billingModalOpen} onOpenChange={setBillingModalOpen}>
        <DialogContent className="sm:max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <User className="h-5 w-5 text-thunder-accent" />
              {t('cart.billing')}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-3 mt-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className="text-xs flex items-center gap-1"><User className="h-3 w-3" /> {t('cart.firstName')} *</Label>
                <Input
                  placeholder={t('cart.firstName')}
                  value={billing.firstName}
                  onChange={(e) => updateBilling('firstName', e.target.value)}
                  className="h-9 text-sm bg-card"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs flex items-center gap-1"><User className="h-3 w-3" /> {t('cart.lastName')} *</Label>
                <Input
                  placeholder={t('cart.lastName')}
                  value={billing.lastName}
                  onChange={(e) => updateBilling('lastName', e.target.value)}
                  className="h-9 text-sm bg-card"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className="text-xs flex items-center gap-1"><Building className="h-3 w-3" /> {t('cart.city')} *</Label>
                <Select value={billing.city} onValueChange={(v) => {
                  updateBilling('city', v);
                  const autoRegion = getRegionFromCity(v);
                  if (autoRegion) updateBilling('region', autoRegion);
                }}>
                  <SelectTrigger className="w-full h-9 text-sm bg-card">
                    <SelectValue placeholder={t('cart.selectCity')} />
                  </SelectTrigger>
                  <SelectContent>
                    {deliveryZones.map((zone) => (
                      <SelectItem key={zone.name} value={zone.name}>
                        {zone.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label className="text-xs flex items-center gap-1"><MapPin className="h-3 w-3" /> {t('cart.region')} {billing.region && <span className="text-[9px] text-green-500 font-normal ml-1">(auto)</span>} *</Label>
                <Select value={billing.region} onValueChange={(v) => updateBilling('region', v)}>
                  <SelectTrigger className={`w-full h-9 text-sm bg-card ${billing.region && getRegionFromCity(billing.city) === billing.region ? 'border-green-500/40 bg-green-500/5' : ''}`}>
                    <SelectValue placeholder={t('cart.selectRegion')} />
                  </SelectTrigger>
                  <SelectContent>
                    {tunisianRegions.map((region) => (
                      <SelectItem key={region} value={region}>
                        {region}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className="text-xs flex items-center gap-1"><Hash className="h-3 w-3" /> {t('cart.postalCode')} *</Label>
                <Input
                  placeholder={t('cart.postalCode')}
                  value={billing.postalCode}
                  onChange={(e) => updateBilling('postalCode', e.target.value)}
                  className="h-9 text-sm bg-card"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs flex items-center gap-1"><Phone className="h-3 w-3" /> {t('cart.phone')} *</Label>
                <Input
                  placeholder={t('cart.phone')}
                  type="tel"
                  value={billing.phone}
                  onChange={(e) => updateBilling('phone', e.target.value)}
                  className="h-9 text-sm bg-card"
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs flex items-center gap-1"><MapPin className="h-3 w-3" /> {t('cart.street')} *</Label>
              <Input
                placeholder={t('cart.street')}
                value={billing.street}
                onChange={(e) => updateBilling('street', e.target.value)}
                className="h-9 text-sm bg-card"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs flex items-center gap-1"><MailOpen className="h-3 w-3" /> {t('cart.email')} *</Label>
              <Input
                placeholder={t('cart.email')}
                type="email"
                value={billing.email}
                onChange={(e) => updateBilling('email', e.target.value)}
                className="h-9 text-sm bg-card"
              />
            </div>

            {/* Delivery fee indicator under Ville */}
            {billing.city && (
              <div className={`flex items-center gap-1.5 text-xs rounded-lg px-3 py-1.5 ${
                isFreeZone ? 'bg-green-500/10 text-green-500' : 'bg-amber-500/10 text-amber-500'
              }`}>
                {isFreeZone ? (
                  <Truck className="h-3 w-3" />
                ) : (
                  <AlertCircle className="h-3 w-3" />
                )}
                {isFreeZone ? t('cart.freeDeliveryZone') : `${t('cart.deliveryFee')}: ${settings?.deliveryFee ?? 8} ${t('general.tnd')}`}
              </div>
            )}

            <Separator />

            {/* Order summary */}
            <div className="space-y-1 w-full text-sm">
              <div className="flex justify-between text-thunder-dimmed">
                <span>{t('cart.subtotal')}</span>
                <span>{cartTotal} {t('general.tnd')}</span>
              </div>
              <div className="flex justify-between text-thunder-dimmed">
                <span>{t('cart.delivery')}</span>
                <span>{billing.city ? (isFreeZone ? t('cart.freeDelivery') : `${settings?.deliveryFee ?? 8} ${t('general.tnd')}`) : '—'}</span>
              </div>
              <div className="flex justify-between font-bold text-foreground text-base pt-1">
                <span>{t('cart.total')}</span>
                <span className="text-thunder-accent">{billing.city ? `${total} ${t('general.tnd')}` : '—'}</span>
              </div>
            </div>

            {/* Action buttons */}
            <div className="flex flex-col gap-2 pt-1">
              <Button
                className="w-full bg-thunder-accent hover:bg-thunder-accent-light text-white gap-2"
                onClick={handleEmailOrder}
                disabled={!canOrder || sendingEmailOrder}
              >
                {sendingEmailOrder ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Mail className="h-4 w-4" />
                )}
                {sendingEmailOrder ? t('cart.sending') : t('cart.orderEmail')}
              </Button>
              <Button
                className="w-full bg-green-600 hover:bg-green-700 text-white gap-2"
                onClick={handleWhatsAppOrder}
              >
                <MessageCircle className="h-4 w-4" />
                {t('cart.orderWhatsApp')}
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </Sheet>
  );
}
