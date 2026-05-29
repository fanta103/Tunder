'use client';

import { Truck } from 'lucide-react';
import { FREE_ZONES } from '@/lib/data';

export function FreeBanner() {
  return (
    <div className="w-full bg-thunder-green/15 border-y border-thunder-green/30 py-2 px-4 text-center">
      <div className="flex items-center justify-center gap-2 text-sm font-medium text-thunder-green">
        <Truck className="h-4 w-4" />
        <span>Livraison GRATUITE — {FREE_ZONES}</span>
      </div>
    </div>
  );
}
