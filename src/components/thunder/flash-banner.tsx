'use client';

import { Zap, Clock, Copy, Check } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useState } from 'react';
import { motion } from 'framer-motion';

export function FlashBanner() {
  const [copied, setCopied] = useState(false);
  const promoCode = 'THUNDER20';

  const handleCopyCode = () => {
    navigator.clipboard.writeText(promoCode).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="relative overflow-hidden rounded-2xl border border-red-500/30 bg-gradient-to-r from-red-600/20 via-orange-500/20 to-amber-500/20"
    >
      {/* Animated background pulse */}
      <div className="absolute inset-0 bg-gradient-to-r from-red-500/10 via-orange-500/10 to-amber-500/10 animate-pulse" />

      <div className="relative px-6 py-5 flex flex-col sm:flex-row items-center gap-4">
        {/* Left - Urgency */}
        <div className="flex items-center gap-3 shrink-0">
          <div className="flex h-12 w-12 items-center justify-center rounded-full bg-red-500/20 border border-red-500/40">
            <Zap className="h-6 w-6 text-red-400" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-widest text-red-400">Hurry Up!</span>
              <Clock className="h-3.5 w-3.5 text-red-400" />
            </div>
            <h3 className="text-lg font-bold text-foreground">Offre Flash de Lancement!</h3>
          </div>
        </div>

        {/* Center - Offer details */}
        <div className="flex-1 text-center sm:text-left">
          <p className="text-sm text-thunder-dimmed">
            Obtenez <span className="font-bold text-red-400">20% de réduction</span> sur les{' '}
            <span className="font-bold text-thunder-accent">Porte-clés 3D</span> !
          </p>
        </div>

        {/* Right - Promo code */}
        <div className="flex items-center gap-2 shrink-0">
          <div className="flex items-center gap-2 rounded-lg border-2 border-dashed border-red-400/50 bg-red-500/10 px-4 py-2">
            <span className="text-xs text-thunder-dimmed">Code:</span>
            <span className="text-base font-bold text-red-400 tracking-wider">{promoCode}</span>
          </div>
          <Button
            size="sm"
            variant="outline"
            className="border-red-400/30 text-red-400 hover:bg-red-500/10 h-9"
            onClick={handleCopyCode}
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
          </Button>
        </div>
      </div>
    </motion.div>
  );
}
