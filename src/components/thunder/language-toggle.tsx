'use client';
import { Globe } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useI18n } from '@/lib/i18n';

export function LanguageToggle() {
  const { locale, setLocale } = useI18n();

  return (
    <Button
      variant="ghost"
      size="icon"
      className="h-8 w-8 sm:h-9 sm:w-9 text-thunder-dimmed hover:text-thunder-accent relative"
      onClick={() => setLocale(locale === 'fr' ? 'ar' : 'fr')}
      aria-label={locale === 'fr' ? 'التبديل إلى العربية' : 'Switch to French'}
      title={locale === 'fr' ? 'العربية' : 'Français'}
    >
      <Globe className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
      <span className="text-[8px] sm:text-[9px] font-bold absolute -bottom-0.5">
        {locale === 'fr' ? 'AR' : 'FR'}
      </span>
    </Button>
  );
}
