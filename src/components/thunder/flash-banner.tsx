'use client';

import { Zap, Clock } from 'lucide-react';
import { motion } from 'framer-motion';

export function FlashBanner() {
  return (
    <motion.div
      initial={{ opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      className="relative overflow-hidden rounded-xl sm:rounded-2xl border border-red-500/30 bg-gradient-to-r from-red-600/20 via-orange-500/20 to-amber-500/20"
    >
      {/* Animated background pulse */}
      <div className="absolute inset-0 bg-gradient-to-r from-red-500/10 via-orange-500/10 to-amber-500/10 animate-pulse" />

      <div className="relative px-3 py-3 sm:px-6 sm:py-5 flex flex-col sm:flex-row items-center gap-3 sm:gap-4">
        {/* Left - Urgency */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          <div className="flex h-9 w-9 sm:h-12 sm:w-12 items-center justify-center rounded-full bg-red-500/20 border border-red-500/40">
            <Zap className="h-4 w-4 sm:h-6 sm:w-6 text-red-400" />
          </div>
          <div>
            <div className="flex items-center gap-1.5 sm:gap-2">
              <span className="text-[10px] sm:text-xs font-bold uppercase tracking-widest text-red-400">Offre Spéciale!</span>
              <Clock className="h-3 w-3 sm:h-3.5 sm:w-3.5 text-red-400" />
            </div>
            <h3 className="text-sm sm:text-lg font-bold text-foreground">Offre Flash de Lancement!</h3>
          </div>
        </div>

        {/* Center - Offer details */}
        <div className="flex-1 text-center sm:text-left">
          <p className="text-xs sm:text-sm text-thunder-dimmed">
            Obtenez <span className="font-bold text-red-400">20% de réduction</span> sur les{' '}
            <span className="font-bold text-thunder-accent">Porte-clés 3D</span> !
          </p>
        </div>
      </div>
    </motion.div>
  );
}
