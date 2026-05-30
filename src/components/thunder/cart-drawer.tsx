'use client';

import { useState, useMemo } from 'react';
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetFooter,
} from '@/components/ui/sheet';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Trash2, ShoppingBag, Truck, AlertCircle, MessageCircle, Mail, Loader2, CheckCircle, User, Phone } from 'lucide-react';
import { useStore } from '@/lib/store';
import { useSiteData } from '@/lib/use-data';
import { toast } from 'sonner';

export function CartDrawer() {
  const { deliveryZones, settings } = useSiteData();
  const {
    cart, cartOpen, setCartOpen,
    removeFromCart, clearCart,
    getCartTotal, getCartCount,
    getDeliveryFee, updateQuantity,
  } = useStore();

  const [deliveryZone, setDeliveryZone] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [orderPlaced, setOrderPlaced] = useState(false);
  const [placingOrder, setPlacingOrder] = useState(false);
  const [sendingEmailOrder, setSendingEmailOrder] = useState(false);
  const [emailOrderSent, setEmailOrderSent] = useState(false);

  const cartTotal = getCartTotal();
  const cartCount = getCartCount();
  const deliveryFee = getDeliveryFee(deliveryZone, settings?.freeZones, settings?.deliveryFee);
  const total = cartTotal + deliveryFee;

  const freeZoneList = useMemo(() => {
    return settings?.freeZones ? settings.freeZones.split(',').map((z) => z.trim()) : ['Nabeul Centre', 'Soliman', 'Grombalia'];
  }, [settings]);

  const isFreeZone = freeZoneList.includes(deliveryZone);
  const showDeliveryWarning = deliveryZone && !isFreeZone;

  const canPlaceOrder = cart.length > 0 && deliveryZone && customerName.trim() && customerPhone.trim();
  const canEmailOrder = cart.length > 0 && customerName.trim() && customerPhone.trim();

  const resetOrderForm = () => {
    setOrderPlaced(false);
    setEmailOrderSent(false);
    setCustomerName('');
    setCustomerPhone('');
    setDeliveryZone('');
  };

  const handlePlaceOrder = async () => {
    if (!canPlaceOrder) {
      toast.error('Veuillez remplir tous les champs obligatoires');
      return;
    }

    setPlacingOrder(true);
    try {
      const items = cart.map((item) => `• ${item.name} (${item.color}) x${item.quantity} = ${item.price * item.quantity} TND`).join('\n');
      const itemsJson = cart.map((item) => ({
        name: item.name,
        color: item.color,
        quantity: item.quantity,
        price: item.price,
        total: item.price * item.quantity,
      }));

      // Create order in database
      const res = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          customerZone: deliveryZone,
          items: JSON.stringify(itemsJson),
          subtotal: cartTotal,
          deliveryFee,
          total,
        }),
      });

      if (!res.ok) {
        throw new Error('Erreur lors de la création de la commande');
      }

      setOrderPlaced(true);
      toast.success('Commande envoyée avec succès !');

      // Also open WhatsApp with order details
      const fee = settings?.deliveryFee ?? 7;
      const whatsappMessage = `Bonjour ! Je souhaite commander :\n\n${items}\n\nNom : ${customerName}\nTéléphone : ${customerPhone}\nSous-total : ${cartTotal} TND\nLivraison : ${isFreeZone ? 'Gratuite' : `${fee} TND`}\nZone : ${deliveryZone}\nTotal : ${total} TND\n\nMerci !`;
      const whatsappUrl = settings?.whatsappUrl || `https://wa.me/21650036264`;
      window.open(`${whatsappUrl}?text=${encodeURIComponent(whatsappMessage)}`, '_blank');

      // Clear cart after successful order
      clearCart();
    } catch (err) {
      toast.error('Erreur lors de la commande. Veuillez réessayer via WhatsApp.');
      // Fallback: open WhatsApp directly
      handleWhatsAppOrder();
    } finally {
      setPlacingOrder(false);
    }
  };

  const handleWhatsAppOrder = () => {
    if (cart.length === 0) {
      toast.error('Votre panier est vide');
      return;
    }

    const fee = settings?.deliveryFee ?? 7;
    const items = cart.map((item) => `• ${item.name} (${item.color}) x${item.quantity} = ${item.price * item.quantity} TND`).join('\n');
    const customerInfo = customerName.trim() ? `\nNom : ${customerName}\nTéléphone : ${customerPhone}` : '';
    const message = `Bonjour ! Je souhaite commander :\n\n${items}${customerInfo}\n\nSous-total : ${cartTotal} TND\nLivraison : ${deliveryZone ? (isFreeZone ? 'Gratuite' : `${fee} TND`) : 'À confirmer'}\nZone : ${deliveryZone || 'À préciser'}\nTotal : ${deliveryZone ? `${total} TND` : 'À confirmer'}\n\nMerci !`;
    const whatsappUrl = settings?.whatsappUrl || `https://wa.me/21650036264`;
    const url = `${whatsappUrl}?text=${encodeURIComponent(message)}`;
    window.open(url, '_blank');
  };

  const handleEmailOrder = async () => {
    if (cart.length === 0) {
      toast.error('Votre panier est vide');
      return;
    }

    if (!customerName.trim() || !customerPhone.trim()) {
      toast.error('Veuillez remplir votre nom et téléphone');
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

      const res = await fetch('/api/send-order-email', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          customerZone: deliveryZone,
          items: itemsJson,
          subtotal: cartTotal,
          deliveryFee,
          total,
          source: 'cart',
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Erreur lors de l\'envoi');
      }

      setEmailOrderSent(true);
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
    if (!open && (orderPlaced || emailOrderSent)) {
      resetOrderForm();
    }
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

        {orderPlaced || emailOrderSent ? (
          /* Order success */
          <div className="flex-1 flex flex-col items-center justify-center p-8 text-center">
            <div className="h-16 w-16 rounded-full bg-green-500/15 flex items-center justify-center mb-4">
              <CheckCircle className="h-8 w-8 text-green-500" />
            </div>
            <h3 className="text-lg font-bold text-foreground mb-2">
              {emailOrderSent ? 'Commande envoyée par email !' : 'Commande envoyée !'}
            </h3>
            <p className="text-sm text-thunder-dimmed mb-6">
              {emailOrderSent
                ? 'Votre commande a été envoyée par email avec succès. Nous vous contacterons bientôt pour confirmer.'
                : 'Votre commande a été envoyée avec succès. Vous allez être redirigé vers WhatsApp pour confirmer les détails.'}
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
                      <img
                        src={item.img}
                        alt={item.name}
                        className="h-16 w-16 rounded-md object-cover shrink-0"
                      />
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
              <SheetFooter className="border-t border-border p-4 space-y-3">
                {/* Customer info */}
                <div className="space-y-2 w-full">
                  <Label className="text-xs font-medium text-thunder-dimmed flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5" />
                    Vos informations *
                  </Label>
                  <div className="grid grid-cols-2 gap-2">
                    <Input
                      placeholder="Nom complet"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      className="h-9 text-sm bg-card"
                    />
                    <Input
                      placeholder="Téléphone"
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      className="h-9 text-sm bg-card"
                    />
                  </div>
                </div>

                {/* Delivery zone selector */}
                <div className="space-y-2 w-full">
                  <label className="text-xs font-medium text-thunder-dimmed flex items-center gap-1.5">
                    <Truck className="h-3.5 w-3.5" />
                    Zone de livraison *
                  </label>
                  <Select value={deliveryZone} onValueChange={setDeliveryZone}>
                    <SelectTrigger className="w-full h-9 text-sm bg-card">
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
                  {deliveryZone && (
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

                {/* Total */}
                <div className="space-y-1 w-full text-sm">
                  <div className="flex justify-between text-thunder-dimmed">
                    <span>Sous-total</span>
                    <span>{cartTotal} TND</span>
                  </div>
                  <div className="flex justify-between text-thunder-dimmed">
                    <span>Livraison</span>
                    <span>{deliveryZone ? (isFreeZone ? 'Gratuite' : `${settings?.deliveryFee ?? 7} TND`) : '—'}</span>
                  </div>
                  <div className="flex justify-between font-bold text-foreground text-base pt-1">
                    <span>Total</span>
                    <span className="text-thunder-accent">{deliveryZone ? `${total} TND` : '—'}</span>
                  </div>
                </div>

                {/* Actions */}
                <div className="flex flex-col gap-2 w-full">
                  <Button
                    className="w-full bg-thunder-accent hover:bg-thunder-accent-light text-white gap-2"
                    onClick={handlePlaceOrder}
                    disabled={!canPlaceOrder || placingOrder}
                  >
                    {placingOrder ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <CheckCircle className="h-4 w-4" />
                    )}
                    {placingOrder ? 'Envoi en cours...' : 'Commander'}
                  </Button>
                  <Button
                    className="w-full bg-green-600 hover:bg-green-700 text-white gap-2"
                    onClick={handleWhatsAppOrder}
                  >
                    <MessageCircle className="h-4 w-4" />
                    Commander via WhatsApp
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full border-thunder-accent/30 text-thunder-accent hover:bg-thunder-accent/10 gap-2"
                    onClick={handleEmailOrder}
                    disabled={sendingEmailOrder || !canEmailOrder}
                  >
                    {sendingEmailOrder ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Mail className="h-4 w-4" />
                    )}
                    {sendingEmailOrder ? 'Envoi en cours...' : 'Commander par email'}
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
    </Sheet>
  );
}
