'use client';

import { useState } from 'react';
import { Gift, Share2, Check, Copy } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';

/**
 * "Share & Save" component — incentivizes social sharing.
 * When a user shares a product, they get a discount code.
 * This creates a viral loop: share → discount → more orders → more shares.
 */
export function ShareAndSave({ productName, productSlug }: { productName: string; productSlug: string }) {
  const [shared, setShared] = useState(false);
  const [codeCopied, setCodeCopied] = useState(false);

  // Generate a simple share discount code
  const discountCode = `THUNDER3D10`;

  const handleShareForDiscount = async () => {
    const url = `https://thunder3d.vercel.app/products/${productSlug}`;
    const text = `⚡ ${productName} sur Thunder 3D ! Impression 3D Tunisie 🇹🇳\n\n🚚 Livraison toute Tunisie | 💰 Paiement à la livraison\n\n👉 ${url}\n\nCode promo: ${discountCode} 🔥`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: `${productName} — Thunder 3D`,
          text,
          url,
        });
        setShared(true);
        toast.success('Merci pour le partage ! 🎉 Utilise ton code promo');
      } catch {
        // User cancelled — still show the option
      }
    } else {
      // Fallback: copy to clipboard
      try {
        await navigator.clipboard.writeText(text);
        setShared(true);
        toast.success('Texte copié ! Partage-le et utilise ton code promo 🎉');
      } catch {
        toast.error('Erreur lors de la copie');
      }
    }
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(discountCode);
      setCodeCopied(true);
      toast.success('Code promo copié ! 📋');
      setTimeout(() => setCodeCopied(false), 2000);
    } catch {
      toast.error('Erreur lors de la copie');
    }
  };

  return (
    <div className="rounded-xl border border-green-500/30 bg-gradient-to-r from-green-500/10 to-thunder-accent/5 p-3 sm:p-4 space-y-3">
      <div className="flex items-center gap-2">
        <Gift className="h-5 w-5 text-green-500" />
        <span className="text-sm font-bold text-green-500">Partage et économise !</span>
      </div>

      <p className="text-xs text-thunder-dimmed">
        Partage <strong>{productName}</strong> avec tes amis et reçois <strong className="text-green-500">-10% de réduction</strong> sur ta prochaine commande !
      </p>

      {!shared ? (
        <Button
          onClick={handleShareForDiscount}
          className="w-full gap-2 bg-green-600 hover:bg-green-700 text-white"
        >
          <Share2 className="h-4 w-4" />
          Partager pour obtenir -10%
        </Button>
      ) : (
        <div className="space-y-2 animate-fadeIn">
          <div className="flex items-center gap-2 text-xs text-green-500 font-medium">
            <Check className="h-4 w-4" />
            Merci pour le partage ! Voici ton code :
          </div>
          <div className="flex items-center gap-2">
            <div className="flex-1 px-3 py-2 bg-green-500/10 border border-green-500/30 rounded-lg font-mono text-sm font-bold text-green-500 tracking-wider text-center">
              {discountCode}
            </div>
            <Button
              variant="outline"
              size="icon"
              onClick={handleCopyCode}
              className="h-10 w-10 border-green-500/30 text-green-500 hover:bg-green-500/10"
            >
              {codeCopied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            </Button>
          </div>
          <p className="text-[10px] text-thunder-dimmed">
            Utilise ce code lors de ta commande pour obtenir 10% de réduction. Valable sur toutes les commandes !
          </p>
        </div>
      )}
    </div>
  );
}
