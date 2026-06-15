'use client';

import { Zap, Mail, Phone, Truck, Facebook, Instagram } from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import { useSiteData } from '@/lib/use-data';
import { useI18n } from '@/lib/i18n';
import { getCategorySEOById } from '@/lib/category-seo';

export function Footer() {
  const { settings, categories } = useSiteData();
  const { t } = useI18n();
  const email = settings?.email || '';
  const whatsapp = settings?.whatsapp || '';
  const freeZones = settings?.freeZones || 'Nabeul Centre, Soliman, Grombalia';
  const deliveryFee = settings?.deliveryFee ?? 8;

  return (
    <footer className="mt-auto border-t border-border bg-card/50">
      <div className="px-2 sm:px-3 lg:px-4 py-6 sm:py-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 sm:gap-8">
          {/* Brand */}
          <div className="space-y-2 sm:space-y-3">
            <div className="flex items-center gap-2">
              <div className="relative">
                <Image src="/logo.png" alt="Thunder 3D" width={36} height={36} priority className="h-8 w-8 sm:h-9 sm:w-9 drop-shadow-[0_1px_2px_rgba(0,0,0,0.5)] dark:drop-shadow-none" />
              </div>
              <Link href="/" className="text-base sm:text-lg font-bold hover:underline">
                <span className="text-foreground">Thunder </span>
                <span className="bg-gradient-to-br from-amber-600 via-yellow-500 to-amber-700 bg-clip-text text-transparent" style={{ filter: 'drop-shadow(0 1px 1px rgba(0,0,0,0.3))' }}>3D</span>
              </Link>
            </div>
            <p className="text-xs sm:text-sm text-thunder-dimmed">
              Impression 3D Tunisie — Boutique N°1 de gadgets imprimés en 3D.
              Porte-clés flexibles, décoration, fidgets et produits personnalisés.
            </p>
            {/* Social Links */}
            <div className="flex items-center gap-3 pt-1">
              <a
                href="https://www.facebook.com/thunder3d.tn"
                target="_blank"
                rel="noopener noreferrer"
                className="text-thunder-dimmed hover:text-thunder-accent transition-colors"
                aria-label="Facebook"
              >
                <Facebook className="h-5 w-5" />
              </a>
              <a
                href="https://www.instagram.com/thunder3d.tn"
                target="_blank"
                rel="noopener noreferrer"
                className="text-thunder-dimmed hover:text-thunder-accent transition-colors"
                aria-label="Instagram"
              >
                <Instagram className="h-5 w-5" />
              </a>
              <a
                href={`https://wa.me/21650036264`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-thunder-dimmed hover:text-green-500 transition-colors"
                aria-label="WhatsApp"
              >
                <svg className="h-5 w-5" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413z"/>
                </svg>
              </a>
            </div>
          </div>

          {/* Categories — Internal Links for SEO */}
          <div className="space-y-2 sm:space-y-3">
            <h3 className="text-sm sm:text-base font-semibold text-foreground">Nos Catégories</h3>
            <ul className="space-y-1.5 text-xs sm:text-sm text-thunder-dimmed">
              {categories && categories.length > 0 ? categories.slice(0, 6).map((cat: any) => {
                const seo = getCategorySEOById(cat.id);
                return (
                  <li key={cat.id}>
                    <Link href={seo ? `/categories/${seo.slug}` : `/?cat=${cat.id}`} className="hover:text-thunder-accent transition-colors">
                      {cat.name}
                    </Link>
                  </li>
                );
              }) : (
                <>
                  <li><Link href="/categories/porte-cles-flexible" className="hover:text-thunder-accent transition-colors">Porte-clés 3D</Link></li>
                  <li><Link href="/categories/decoration-3d" className="hover:text-thunder-accent transition-colors">Décoration 3D</Link></li>
                  <li><Link href="/categories/editions-speciales" className="hover:text-thunder-accent transition-colors">Spéciale</Link></li>
                </>
              )}
            </ul>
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
            {/* Legal links — trust signals for SEO */}
            <div className="pt-2 space-y-1.5">
              <Link href="/privacy" className="block text-xs text-thunder-dimmed hover:text-thunder-accent transition-colors py-1 min-h-[44px] flex items-center">
                Politique de confidentialité
              </Link>
              <Link href="/terms" className="block text-xs text-thunder-dimmed hover:text-thunder-accent transition-colors py-1 min-h-[44px] flex items-center">
                Conditions générales de vente
              </Link>
            </div>
          </div>
        </div>

        <div className="mt-6 sm:mt-8 border-t border-border pt-3 sm:pt-4 text-center text-[10px] sm:text-xs text-thunder-dimmed">
          © {new Date().getFullYear()} Thunder 3D — Impression 3D Tunisie — {t('footer.rights')}
        </div>
      </div>
    </footer>
  );
}
