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

// Gouvernorat → villes (cascading dropdown: region first, then city)
const regionCitiesMap: Record<string, string[]> = {
  'Tunis': ['Tunis', 'La Marsa', 'Carthage', 'Sidi Bou Said', 'Le Bardo', 'La Goulette', 'El Ouardia', 'Bab Souika'],
  'Ariana': ['Ariana', 'Raoued', 'Ettadhamen', 'Sidi Thabet', 'Kalaat el-Andalous'],
  'Ben Arous': ['Ben Arous', 'Hammam Lif', 'Mohamedia', 'Mornag', 'Ezzahra', 'Radès'],
  'Manouba': ['Manouba', 'Oued Ellil', 'Tebourba', 'Djedeida'],
  'Nabeul': ['Nabeul Centre', 'Nabeul', 'Hammamet', 'Soliman', 'Grombalia', 'Korba', 'Kelibia', 'Menzel Temime', 'Béni Khalled', 'Menzel Bouzelfa', 'Dar Chaabane', 'Bou Argoub', 'Takelsa'],
  'Zaghouan': ['Zaghouan', 'Zriba', 'Fahs', 'Bir Salah'],
  'Bizerte': ['Bizerte', 'Menzel Bourguiba', 'Raf Raf', 'Zarzouna', 'Sejnane', 'Aousja'],
  'Béja': ['Béja', 'Testour', 'Nefza', 'Téboursouk', 'Amdoun'],
  'Jendouba': ['Jendouba', 'Tabarka', 'Aïn Draham', 'Fernana', 'Ghardimaou', 'Bou Salem'],
  'Le Kef': ['Le Kef', 'Dahmani', 'Ksour', 'Tajerouine', 'Nebeur', 'Sakiet Sidi Youssef'],
  'Siliana': ['Siliana', 'Le Krib', 'Gaafour', 'Bou Arada', 'Makthar'],
  'Sousse': ['Sousse', 'Hammam Sousse', 'Akouda', 'Bouficha', 'Hergla', 'Enfidha', 'Kalaâ Kebira'],
  'Monastir': ['Monastir', 'Ksar Hellal', 'Moknine', 'Jemmal', 'Bembla', 'Sayada', 'Lemta'],
  'Mahdia': ['Mahdia', 'Chebba', 'El Jem'],
  'Sfax': ['Sfax', 'Sakiet Ezzit', 'Agareb'],
  'Kairouan': ['Kairouan', 'Sbikha', 'Hajeb El Ayoun', 'Bou Hajla'],
  'Kasserine': ['Kasserine', 'Sbeitla', 'Thala', 'Foussana'],
  'Sidi Bouzid': ['Sidi Bouzid', 'Meknassy', 'Jilma'],
  'Gabès': ['Gabès', 'Matmata', 'El Hamma', 'Mareth'],
  'Médenine': ['Médenine', 'Djerba', 'Zarzis', 'Ben Guerdane', 'Houmt Souk', 'Midoun'],
  'Tataouine': ['Tataouine', 'Remada', 'Dehiba'],
  'Gafsa': ['Gafsa', 'Métlaoui', 'Redeyef', 'El Ksar'],
  'Tozeur': ['Tozeur', 'Nefta', 'Degache', 'Hamma'],
  'Kébili': ['Kébili', 'Douz', 'El Faouar'],
};

// Find which gouvernorat a delivery zone belongs to
function getRegionFromCity(cityName: string): string {
  const clean = cityName.replace(/\s*\(\+.*\)\s*/, '').trim();
  for (const [region, cities] of Object.entries(regionCitiesMap)) {
    if (cities.some(c => c === clean || c === cityName)) return region;
    if (cities.some(c => clean.startsWith(c) || c.startsWith(clean))) return region;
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
            <div className="flex-1 overflow-y-auto px-4 py-2" data-lenis-prevent>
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
              {/* Gouvernorat — selected FIRST */}
              <div className="space-y-1">
                <Label className="text-xs flex items-center gap-1"><MapPin className="h-3 w-3" /> Gouvernorat *</Label>
                <Select value={billing.region} onValueChange={(v) => {
                  setBilling({ ...billing, region: v, city: '' });
                }}>
                  <SelectTrigger className="w-full h-9 text-sm bg-card">
                    <SelectValue placeholder="Choisir le gouvernorat" />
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
              {/* Ville/Délégation — filtered by selected gouvernorat */}
              <div className="space-y-1">
                <Label className={`text-xs flex items-center gap-1 ${!billing.region ? 'opacity-50' : ''}`}>
                  <Building className="h-3 w-3" /> {t('cart.city')} *
                  {!billing.region && <span className="text-[10px] text-thunder-dimmed ml-1">(choisir d'abord le gouvernorat)</span>}
                </Label>
                <Select value={billing.city} onValueChange={(v) => updateBilling('city', v)} disabled={!billing.region}>
                  <SelectTrigger className={`w-full h-9 text-sm bg-card ${!billing.region ? 'opacity-50' : ''}`}>
                    <SelectValue placeholder={billing.region ? 'Choisir la ville' : '—'} />
                  </SelectTrigger>
                  <SelectContent>
                    {billing.region && regionCitiesMap[billing.region]
                      ? regionCitiesMap[billing.region].map((city) => (
                          <SelectItem key={city} value={city}>
                            {city}
                          </SelectItem>
                        ))
                      : null
                    }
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
