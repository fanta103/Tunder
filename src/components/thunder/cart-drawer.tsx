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
import { toast } from 'sonner';

interface BillingDetails {
  firstName: string;
  lastName: string;
  city: string;
  region: string;
  postalCode: string;
  street: string;
  phone: string;
  email: string;
  zone: string;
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
  zone: '',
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

export function CartDrawer() {
  const { deliveryZones, settings } = useSiteData();
  const {
    cart, cartOpen, setCartOpen,
    removeFromCart, clearCart,
    getCartTotal, getCartCount,
    getDeliveryFee, updateQuantity,
  } = useStore();

  const [billing, setBilling] = useState<BillingDetails>(emptyBilling);
  const [sendingEmailOrder, setSendingEmailOrder] = useState(false);
  const [emailOrderSent, setEmailOrderSent] = useState(false);
  const [billingModalOpen, setBillingModalOpen] = useState(false);

  const cartTotal = getCartTotal();
  const cartCount = getCartCount();
  const deliveryFee = getDeliveryFee(billing.zone, settings?.freeZones, settings?.deliveryFee);
  const total = cartTotal + deliveryFee;

  const freeZoneList = useMemo(() => {
    return settings?.freeZones ? settings.freeZones.split(',').map((z) => z.trim()) : ['Nabeul Centre', 'Soliman', 'Grombalia'];
  }, [settings]);

  const isFreeZone = freeZoneList.includes(billing.zone);

  const isBillingValid =
    billing.firstName.trim() &&
    billing.lastName.trim() &&
    billing.city.trim() &&
    billing.region.trim() &&
    billing.postalCode.trim() &&
    billing.street.trim() &&
    billing.phone.trim() &&
    billing.email.trim() &&
    billing.zone;

  const canOrder = cart.length > 0 && isBillingValid;

  const resetOrderForm = () => {
    setEmailOrderSent(false);
    setBilling(emptyBilling);
  };

  const handleWhatsAppOrder = () => {
    if (cart.length === 0) {
      toast.error('Votre panier est vide');
      return;
    }

    if (!isBillingValid) {
      toast.error('Veuillez remplir tous les champs de facturation');
      return;
    }

    const fee = settings?.deliveryFee ?? 7;
    const items = cart.map((item) => `• ${item.name} (${item.color}) x${item.quantity} = ${item.price * item.quantity} TND`).join('\n');
    const customerInfo = `\nPrénom : ${billing.firstName}\nNom : ${billing.lastName}\nTéléphone : ${billing.phone}\nEmail : ${billing.email}\nAdresse : ${billing.street}\nVille : ${billing.city}\nRégion : ${billing.region}\nCode postal : ${billing.postalCode}\nZone : ${billing.zone}`;
    const message = `Bonjour ! Je souhaite commander :\n\n${items}${customerInfo}\n\nSous-total : ${cartTotal} TND\nLivraison : ${billing.zone ? (isFreeZone ? 'Gratuite' : `${fee} TND`) : 'À confirmer'}\nTotal : ${billing.zone ? `${total} TND` : 'À confirmer'}\n\nMerci !`;
    const whatsappUrl = settings?.whatsappUrl || `https://wa.me/21650036264`;
    window.open(`${whatsappUrl}?text=${encodeURIComponent(message)}`, '_blank');
    setBillingModalOpen(false);
  };

  const handleEmailOrder = async () => {
    if (cart.length === 0) {
      toast.error('Votre panier est vide');
      return;
    }

    if (!isBillingValid) {
      toast.error('Veuillez remplir tous les champs de facturation');
      return;
    }

    setSendingEmailOrder(true);
    try {
      const itemsJson = cart.map((item) => ({
        name: item.name,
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
          customerZone: billing.zone,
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
      toast.success('Commande envoyée par email avec succès !');
      clearCart();
    } catch (err: any) {
      toast.error(err.message || 'Erreur lors de l\'envoi de la commande par email');
    } finally {
      setSendingEmailOrder(false);
    }
  };

  const handleClearCart = () => {
    clearCart();
    toast.success('Panier vidé');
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
            Panier ({cartCount})
          </SheetTitle>
        </SheetHeader>

        {emailOrderSent ? (
          /* Order success */
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="h-16 w-16 rounded-full bg-green-500/15 flex items-center justify-center mb-4">
              <CheckCircle className="h-8 w-8 text-green-500" />
            </div>
            <h3 className="text-lg font-bold text-foreground mb-2">Commande envoyée par email !</h3>
            <p className="text-sm text-thunder-dimmed mb-6">
              Votre commande a été envoyée par email avec succès. Nous vous contacterons bientôt pour confirmer.
            </p>
            <Button
              className="bg-thunder-accent hover:bg-thunder-accent-light text-white"
              onClick={() => { setCartOpen(false); resetOrderForm(); }}
            >
              Fermer
            </Button>
          </div>
        ) : (
          <>
            {/* Cart items */}
            <div className="flex-1 overflow-y-auto px-4 py-2">
              {cart.length === 0 ? (
                <div className="flex flex-col items-center justify-center py-12 text-thunder-dimmed">
                  <ShoppingBag className="h-12 w-12 mb-3 opacity-30" />
                  <p className="text-sm">Votre panier est vide</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {cart.map((item) => (
                    <div key={`${item.id}-${item.color}`} className="flex gap-3 rounded-lg bg-card border border-border p-3">
                      {item.img && item.img.length > 0 ? (
                        <img
                          src={item.img}
                          alt={item.name}
                          className="h-16 w-16 rounded-md object-cover shrink-0"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            target.style.display = 'none';
                            const fallback = target.nextElementSibling as HTMLElement;
                            if (fallback) fallback.style.display = 'flex';
                          }}
                        />
                      ) : null}
                      <div
                        className={`h-16 w-16 rounded-md shrink-0 items-center justify-center text-2xl ${item.img && item.img.length > 0 ? 'hidden' : 'flex'} bg-thunder-surface`}
                      >
                        {item.price === 0 ? '🎁' : '🖨️'}
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="text-sm font-medium text-foreground truncate">{item.name}</h4>
                        {item.color !== 'default' && item.color !== 'Standard' && (
                          <p className="text-xs text-thunder-dimmed">{item.color}</p>
                        )}
                        <div className="flex items-center gap-2 mt-1">
                          <div className="flex items-center gap-1">
                            <Button
                              variant="outline"
                              size="icon"
                              className="h-6 w-6"
                              onClick={() => updateQuantity(item.id, item.color, Math.max(0, item.quantity - 1))}
                              disabled={item.quantity <= 1}
                            >
                              <span className="text-xs">−</span>
                            </Button>
                            <span className="text-xs font-medium w-5 text-center">{item.quantity}</span>
                            <Button
                              variant="outline"
                              size="icon"
                              className="h-6 w-6"
                              onClick={() => updateQuantity(item.id, item.color, item.quantity + 1)}
                            >
                              <span className="text-xs">+</span>
                            </Button>
                          </div>
                        </div>
                        <div className="flex items-center justify-between mt-1">
                          <span className="text-xs text-thunder-dimmed">
                            {item.price} × {item.quantity} = <span className="font-semibold text-thunder-accent">{item.price * item.quantity} TND</span>
                          </span>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-6 w-6 text-destructive hover:text-destructive"
                            onClick={() => removeFromCart(item.id, item.color)}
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
                    <span>Sous-total</span>
                    <span>{cartTotal} TND</span>
                  </div>
                  <div className="flex justify-between text-thunder-dimmed">
                    <span>Livraison</span>
                    <span>{billing.zone ? (isFreeZone ? 'Gratuite' : `${settings?.deliveryFee ?? 7} TND`) : '—'}</span>
                  </div>
                  <div className="flex justify-between font-bold text-foreground text-base pt-1">
                    <span>Total</span>
                    <span className="text-thunder-accent">{billing.zone ? `${total} TND` : '—'}</span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-col gap-2 w-full">
                  <Button
                    className="w-full bg-thunder-accent hover:bg-thunder-accent-light text-white gap-2"
                    onClick={() => setBillingModalOpen(true)}
                  >
                    <ShoppingBag className="h-4 w-4" />
                    Valider ma commande
                  </Button>
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full text-destructive hover:text-destructive hover:bg-destructive/10"
                    onClick={handleClearCart}
                  >
                    <Trash2 className="h-3.5 w-3.5 mr-1" />
                    Vider le panier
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
              Détails de facturation
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-3 mt-2">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className="text-xs flex items-center gap-1"><User className="h-3 w-3" /> Prénom *</Label>
                <Input
                  placeholder="Prénom"
                  value={billing.firstName}
                  onChange={(e) => updateBilling('firstName', e.target.value)}
                  className="h-9 text-sm bg-card"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs flex items-center gap-1"><User className="h-3 w-3" /> Nom *</Label>
                <Input
                  placeholder="Nom"
                  value={billing.lastName}
                  onChange={(e) => updateBilling('lastName', e.target.value)}
                  className="h-9 text-sm bg-card"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className="text-xs flex items-center gap-1"><Building className="h-3 w-3" /> Ville *</Label>
                <Select value={billing.city} onValueChange={(v) => updateBilling('city', v)}>
                  <SelectTrigger className="w-full h-9 text-sm bg-card">
                    <SelectValue placeholder="Sélectionner votre ville" />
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
                <Label className="text-xs flex items-center gap-1"><MapPin className="h-3 w-3" /> Région / Département *</Label>
                <Select value={billing.region} onValueChange={(v) => updateBilling('region', v)}>
                  <SelectTrigger className="w-full h-9 text-sm bg-card">
                    <SelectValue placeholder="Sélectionner votre région" />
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
                <Label className="text-xs flex items-center gap-1"><Hash className="h-3 w-3" /> Code postal *</Label>
                <Input
                  placeholder="Code postal"
                  value={billing.postalCode}
                  onChange={(e) => updateBilling('postalCode', e.target.value)}
                  className="h-9 text-sm bg-card"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs flex items-center gap-1"><Phone className="h-3 w-3" /> Téléphone *</Label>
                <Input
                  placeholder="Téléphone"
                  type="tel"
                  value={billing.phone}
                  onChange={(e) => updateBilling('phone', e.target.value)}
                  className="h-9 text-sm bg-card"
                />
              </div>
            </div>

            <div className="space-y-1">
              <Label className="text-xs flex items-center gap-1"><MapPin className="h-3 w-3" /> Numéro et nom de rue *</Label>
              <Input
                placeholder="Numéro et nom de rue"
                value={billing.street}
                onChange={(e) => updateBilling('street', e.target.value)}
                className="h-9 text-sm bg-card"
              />
            </div>

            <div className="space-y-1">
              <Label className="text-xs flex items-center gap-1"><MailOpen className="h-3 w-3" /> Adresse e-mail *</Label>
              <Input
                placeholder="Adresse e-mail"
                type="email"
                value={billing.email}
                onChange={(e) => updateBilling('email', e.target.value)}
                className="h-9 text-sm bg-card"
              />
            </div>

            {/* Delivery zone selector - more prominent */}
            <div className="space-y-1.5 rounded-lg border border-thunder-accent/20 bg-thunder-accent/5 p-3">
              <Label className="text-xs font-semibold flex items-center gap-1.5">
                <Truck className="h-3.5 w-3.5 text-thunder-accent" />
                <span className="text-thunder-accent">Zone de livraison *</span>
              </Label>
              <Select value={billing.zone} onValueChange={(v) => updateBilling('zone', v)}>
                <SelectTrigger className="w-full h-9 text-sm bg-card border-thunder-accent/30">
                  <SelectValue placeholder="Sélectionner votre zone" />
                </SelectTrigger>
                <SelectContent>
                  {deliveryZones.map((zone) => (
                    <SelectItem key={zone.name} value={zone.name}>
                      {zone.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {billing.zone && (
                <div className={`flex items-center gap-1.5 text-xs rounded-lg px-3 py-1.5 ${
                  isFreeZone ? 'bg-green-500/10 text-green-500' : 'bg-amber-500/10 text-amber-500'
                }`}>
                  {isFreeZone ? (
                    <Truck className="h-3 w-3" />
                  ) : (
                    <AlertCircle className="h-3 w-3" />
                  )}
                  {isFreeZone ? 'Livraison gratuite !' : `Frais de livraison : ${settings?.deliveryFee ?? 7} TND`}
                </div>
              )}
            </div>

            <Separator />

            {/* Order summary */}
            <div className="space-y-1 w-full text-sm">
              <div className="flex justify-between text-thunder-dimmed">
                <span>Sous-total</span>
                <span>{cartTotal} TND</span>
              </div>
              <div className="flex justify-between text-thunder-dimmed">
                <span>Livraison</span>
                <span>{billing.zone ? (isFreeZone ? 'Gratuite' : `${settings?.deliveryFee ?? 7} TND`) : '—'}</span>
              </div>
              <div className="flex justify-between font-bold text-foreground text-base pt-1">
                <span>Total</span>
                <span className="text-thunder-accent">{billing.zone ? `${total} TND` : '—'}</span>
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
                {sendingEmailOrder ? 'Envoi en cours...' : 'Commander par email'}
              </Button>
              <Button
                className="w-full bg-green-600 hover:bg-green-700 text-white gap-2"
                onClick={handleWhatsAppOrder}
              >
                <MessageCircle className="h-4 w-4" />
                Commander via WhatsApp
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </Sheet>
  );
}
