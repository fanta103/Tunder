'use client';

import { Zap, Mail, Phone, Truck } from 'lucide-react';
import { useSiteData } from '@/lib/use-data';
import { useI18n } from '@/lib/i18n';

export function Footer() {
  const { settings } = useSiteData();
  const { t } = useI18n();
  const email = settings?.email || '';
  const whatsapp = settings?.whatsapp || '';
  const freeZones = settings?.freeZones || 'Nabeul Centre, Soliman, Grombalia';
  const deliveryFee = settings?.deliveryFee ?? 8;

  return (
    <footer className="mt-auto border-t border-border bg-card/50">
      <div className="mx-auto max-w-7xl px-3 sm:px-4 py-6 sm:py-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-6 sm:gap-8">
          {/* Brand */}
          <div className="space-y-2 sm:space-y-3">
            <div className="flex items-center gap-2">
              <div className="flex h-7 w-7 sm:h-8 sm:w-8 items-center justify-center rounded-lg bg-thunder-accent">
                <Zap className="h-4 w-4 sm:h-5 sm:w-5 text-white" />
              </div>
              <span className="text-base sm:text-lg font-bold text-thunder-accent">Thunder 3D</span>
            </div>
            <p className="text-xs sm:text-sm text-thunder-dimmed">
              {t('footer.description')}
            </p>
          </div>

          {/* Contact */}
          <div className="space-y-2 sm:space-y-3">
            <h3 className="text-sm sm:text-base font-semibold text-foreground">{t('footer.contact')}</h3>
            <div className="space-y-1.5 sm:space-y-2 text-xs sm:text-sm text-thunder-dimmed">
              {email && (
                <a href={`mailto:${email}`} className="flex items-center gap-2 hover:text-thunder-accent transition-colors">
                  <Mail className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  {email}
                </a>
              )}
              {whatsapp && (
                <a href={`tel:${whatsapp}`} className="flex items-center gap-2 hover:text-thunder-accent transition-colors">
                  <Phone className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
                  {whatsapp}
                </a>
              )}
            </div>
          </div>

          {/* Delivery */}
          <div className="space-y-2 sm:space-y-3">
            <h3 className="text-sm sm:text-base font-semibold text-foreground">{t('footer.delivery')}</h3>
            <div className="space-y-1.5 sm:space-y-2 text-xs sm:text-sm text-thunder-dimmed">
              <div className="flex items-center gap-2">
                <Truck className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-thunder-green" />
                <span>{t('footer.freeDelivery')}: {freeZones}</span>
              </div>
              <div className="flex items-center gap-2">
                <Truck className="h-3.5 w-3.5 sm:h-4 sm:w-4 text-thunder-accent" />
                <span>{t('footer.otherDelivery')}: +{deliveryFee} {t('general.tnd')}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-6 sm:mt-8 border-t border-border pt-3 sm:pt-4 text-center text-[10px] sm:text-xs text-thunder-dimmed">
          © {new Date().getFullYear()} Thunder 3D — {t('footer.rights')}
        </div>
      </div>
    </footer>
  );
}
