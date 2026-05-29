'use client';

import { Zap, Mail, Phone, Truck } from 'lucide-react';
import { CONTACT, FREE_ZONES, DELIVERY_FEE } from '@/lib/data';

export function Footer() {
  return (
    <footer className="mt-auto border-t border-border bg-card/50">
      <div className="mx-auto max-w-7xl px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Brand */}
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-thunder-accent">
                <Zap className="h-5 w-5 text-white" />
              </div>
              <span className="text-lg font-bold text-thunder-accent">Thunder 3D</span>
            </div>
            <p className="text-sm text-thunder-dimmed">
              Gadgets d&apos;impression 3D en Tunisie. Qualité, créativité et livraison partout.
            </p>
          </div>

          {/* Contact */}
          <div className="space-y-3">
            <h3 className="font-semibold text-thunder-text">Contact</h3>
            <div className="space-y-2 text-sm text-thunder-dimmed">
              <a href={`mailto:${CONTACT.email}`} className="flex items-center gap-2 hover:text-thunder-accent transition-colors">
                <Mail className="h-4 w-4" />
                {CONTACT.email}
              </a>
              <a href={`tel:${CONTACT.whatsapp}`} className="flex items-center gap-2 hover:text-thunder-accent transition-colors">
                <Phone className="h-4 w-4" />
                {CONTACT.whatsapp}
              </a>
            </div>
          </div>

          {/* Delivery */}
          <div className="space-y-3">
            <h3 className="font-semibold text-thunder-text">Livraison</h3>
            <div className="space-y-2 text-sm text-thunder-dimmed">
              <div className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-thunder-green" />
                <span>Gratuite : {FREE_ZONES}</span>
              </div>
              <div className="flex items-center gap-2">
                <Truck className="h-4 w-4 text-thunder-accent" />
                <span>Autres gouvernorats : +{DELIVERY_FEE} TND</span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-8 border-t border-border pt-4 text-center text-xs text-thunder-dimmed">
          © {new Date().getFullYear()} Thunder 3D — Tous droits réservés
        </div>
      </div>
    </footer>
  );
}
