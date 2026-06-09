'use client';

import { useState } from 'react';
import { Share2, MessageCircle, Facebook, Link2, Check, ChevronDown, ChevronUp, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { toast } from 'sonner';
import { trackGAEvent } from '@/lib/tracking';

interface SocialShareProps {
  productName: string;
  productPrice: number;
  productImage?: string;
  productSlug: string;
  category?: string;
}

/**
 * Generates an optimized share text in Tunisian derja for maximum engagement.
 * These hooks are designed to stop the scroll and generate comments.
 */
function generateShareText(productName: string, price: number, slug: string): {
  whatsapp: string;
  facebook: string;
  twitter: string;
  generic: string;
} {
  // UTM parameters to track which platform brings the most traffic
  const baseUrl = 'https://thunder3d.vercel.app';
  const productPath = `/products/${slug}`;
  const urlWhatsApp = `${baseUrl}${productPath}?utm_source=whatsapp&utm_medium=share&utm_campaign=product_share`;
  const urlFacebook = `${baseUrl}${productPath}?utm_source=facebook&utm_medium=share&utm_campaign=product_share`;
  const urlTwitter = `${baseUrl}${productPath}?utm_source=twitter&utm_medium=share&utm_campaign=product_share`;
  const urlGeneric = `${baseUrl}${productPath}?utm_source=direct&utm_medium=share&utm_campaign=product_share`;
  const priceTND = `${price} TND`;

  return {
    // WhatsApp: Hook en derja + prix choc + CTA + UTM
    whatsapp: `⚡ ${price} TND bark ! Regarde ce ${productName} imprimé en 3D 🤩\n\n🚚 Livraison toute Tunisie | 💰 Paiement à la livraison\n\n👉 Commande ici: ${urlWhatsApp}\n\nPartagé depuis Thunder 3D 🔥`,

    // Facebook: Question pour forcer les commentaires + UTM
    facebook: `🔥 ${productName} — ${priceTND} seulement !\n\nImpression 3D made in Tunisia 🇹🇳\n❓ T'aimes quoi comme couleur ? Commente en bas !\n\n🛒 Commande: ${urlFacebook}`,

    // Twitter: Court et percutant + UTM
    twitter: `${productName} à ${priceTND} ! 🇹🇳 Impression 3D Tunisie ⚡ ${urlTwitter}`,

    // Generic (clipboard / native share) + UTM
    generic: `⚡ ${productName} — ${priceTND} | Impression 3D Tunisie\n${urlGeneric}`,
  };
}

export function SocialShare({ productName, productPrice, productImage, productSlug, category }: SocialShareProps) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);

  const shareTexts = generateShareText(productName, productPrice, productSlug);
  const productUrl = `https://thunder3d.vercel.app/products/${productSlug}?utm_source=share_button&utm_medium=app&utm_campaign=product_share`;

  // Get WhatsApp number from settings (localStorage for client component)
  const whatsappNumber = typeof window !== 'undefined'
    ? (document.querySelector('meta[name="whatsapp-number"]')?.getAttribute('content') || '')
    : '';

  const trackShare = (platform: string) => {
    trackGAEvent('share', {
      method: platform,
      content_type: 'product',
      item_id: productSlug,
      item_name: productName,
    });
  };

  const handleWhatsAppShare = () => {
    trackShare('whatsapp');
    const text = encodeURIComponent(shareTexts.whatsapp);
    // Use WhatsApp Business number if available, otherwise generic link
    const waBase = whatsappNumber ? `https://wa.me/${whatsappNumber}` : 'https://wa.me/';
    window.open(`${waBase}?text=${text}`, '_blank');
  };

  const handleFacebookShare = () => {
    trackShare('facebook');
    // Facebook sharing with UTM-tracked URL for proper OG preview
    const fbShareUrl = `https://thunder3d.vercel.app/products/${productSlug}?utm_source=facebook&utm_medium=share&utm_campaign=product_share`;
    const fbUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(fbShareUrl)}`;
    window.open(fbUrl, '_blank', 'width=600,height=400');
  };

  const handleTwitterShare = () => {
    trackShare('twitter');
    const text = encodeURIComponent(shareTexts.twitter);
    window.open(`https://twitter.com/intent/tweet?text=${text}`, '_blank', 'width=600,height=400');
  };

  const handleCopyLink = async () => {
    trackShare('copy');
    try {
      await navigator.clipboard.writeText(shareTexts.generic);
      setCopied(true);
      toast.success('Lien copié ! Partage-le avec tes amis 🔥');
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error('Erreur lors de la copie');
    }
  };

  const handleNativeShare = async () => {
    if (navigator.share) {
      try {
        trackShare('native');
        await navigator.share({
          title: `${productName} — Thunder 3D`,
          text: shareTexts.generic,
          url: productUrl,
        });
      } catch {
        // User cancelled
      }
    } else {
      setExpanded(!expanded);
    }
  };

  return (
    <div className="space-y-2">
      {/* Main share button */}
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          onClick={handleNativeShare}
          className="flex-1 h-11 gap-2 border-thunder-accent/30 text-thunder-accent hover:bg-thunder-accent/10"
        >
          <Share2 className="h-4 w-4" />
          Partager ce produit
        </Button>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => setExpanded(!expanded)}
          className="text-thunder-dimmed"
          aria-label={expanded ? 'Masquer les options' : 'Plus d\'options de partage'}
        >
          {expanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
        </Button>
      </div>

      {/* Expanded social share options */}
      {expanded && (
        <div className="grid grid-cols-4 gap-2 animate-fadeIn">
          {/* WhatsApp — Green, primary for Tunisia */}
          <Button
            variant="outline"
            onClick={handleWhatsAppShare}
            className="h-16 flex-col gap-1 border-green-500/30 text-green-600 hover:bg-green-500/10 dark:text-green-400"
          >
            <MessageCircle className="h-5 w-5" />
            <span className="text-[10px] font-medium">WhatsApp</span>
          </Button>

          {/* Facebook */}
          <Button
            variant="outline"
            onClick={handleFacebookShare}
            className="h-16 flex-col gap-1 border-blue-500/30 text-blue-600 hover:bg-blue-500/10 dark:text-blue-400"
          >
            <Facebook className="h-5 w-5" />
            <span className="text-[10px] font-medium">Facebook</span>
          </Button>

          {/* Twitter/X */}
          <Button
            variant="outline"
            onClick={handleTwitterShare}
            className="h-16 flex-col gap-1 border-slate-400/30 text-slate-600 hover:bg-slate-500/10 dark:text-slate-300"
          >
            <X className="h-5 w-5" />
            <span className="text-[10px] font-medium">X</span>
          </Button>

          {/* Copy link */}
          <Button
            variant="outline"
            onClick={handleCopyLink}
            className="h-16 flex-col gap-1 border-thunder-accent/30 text-thunder-accent hover:bg-thunder-accent/10"
          >
            {copied ? <Check className="h-5 w-5 text-green-500" /> : <Link2 className="h-5 w-5" />}
            <span className="text-[10px] font-medium">{copied ? 'Copié !' : 'Copier'}</span>
          </Button>
        </div>
      )}

      {/* Quick WhatsApp share — always visible on mobile (most used in Tunisia) */}
      <Button
        onClick={handleWhatsAppShare}
        className="w-full h-11 gap-2 bg-green-600 hover:bg-green-700 text-white"
      >
        <MessageCircle className="h-4 w-4" />
        Envoyer sur WhatsApp
      </Button>
    </div>
  );
}
