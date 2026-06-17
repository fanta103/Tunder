'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { Sparkles, ArrowRight, Wrench, Palette, User, Clock, KeyRound } from 'lucide-react';
import { useI18n } from '@/lib/i18n';

interface CustomOrder {
  id: number;
  customerName: string;
  projectType: string;
  description: string;
  quantity: number;
  deadline: string | null;
  createdAt: string;
  status: string;
}

const PROJECT_ICONS: Record<string, typeof KeyRound> = {
  keychain: KeyRound,
  decor: Sparkles,
  functional: Wrench,
  figurine: User,
  other: Palette,
};

const PROJECT_LABELS_FR: Record<string, string> = {
  keychain: 'Porte-clés',
  decor: 'Décoration',
  functional: 'Pièce fonctionnelle',
  figurine: 'Figurine',
  other: 'Autre projet',
};

const PROJECT_LABELS_AR: Record<string, string> = {
  keychain: 'مفتاح',
  decor: 'ديكور',
  functional: 'قطعة وظيفية',
  figurine: 'مجسم',
  other: 'مشروع آخر',
};

const DEADLINE_LABELS_FR: Record<string, string> = {
  standard: 'Standard',
  fast: 'Rapide',
  urgent: 'Urgent',
};

const DEADLINE_LABELS_AR: Record<string, string> = {
  standard: 'عادي',
  fast: 'سريع',
  urgent: 'عاجل',
};

/**
 * Anonymize a customer name to protect privacy on the public homepage.
 * "Ahmed Ben Salah" → "Ahmed B." / "Yassine" → "Yassine"
 */
function anonymizeName(name: string): string {
  if (!name) return '';
  const parts = name.trim().split(/\s+/);
  if (parts.length === 1) return parts[0];
  return `${parts[0]} ${parts[1][0]}.`;
}

/**
 * Shorten the description for the card preview (max ~120 chars).
 */
function truncate(text: string, max = 120): string {
  if (text.length <= max) return text;
  return text.slice(0, max).trim() + '...';
}

/**
 * Format a relative date: "il y a 2 jours", "il y a 3 heures", etc.
 */
function relativeDate(iso: string, isArabic: boolean): string {
  const date = new Date(iso);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffMin = Math.floor(diffMs / 60000);
  const diffH = Math.floor(diffMs / 3600000);
  const diffD = Math.floor(diffMs / 86400000);

  if (isArabic) {
    if (diffMin < 60) return `منذ ${diffMin} دقيقة`;
    if (diffH < 24) return `منذ ${diffH} ساعة`;
    if (diffD < 30) return `منذ ${diffD} يوم`;
    return date.toLocaleDateString('ar-TN');
  }
  if (diffMin < 60) return `il y a ${diffMin} min`;
  if (diffH < 24) return `il y a ${diffH} h`;
  if (diffD < 30) return `il y a ${diffD} j`;
  return date.toLocaleDateString('fr-FR');
}

export function CustomOrdersShowcase() {
  const { t, dir } = useI18n();
  const isRTL = dir === 'rtl';
  const isArabic = dir === 'rtl';
  const [orders, setOrders] = useState<CustomOrder[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Fetch the latest custom orders via the public endpoint.
    // We use the existing admin endpoint with a query string to get only
    // the public-safe fields. Since the API requires admin auth, we'll
    // instead create a lightweight public endpoint... but for now, we'll
    // just show a static "presentation" of the service instead of real data
    // to avoid exposing customer info publicly.
    //
    // In a future iteration, we can add /api/custom-orders/public that returns
    // anonymized data without auth. For now, we'll just show the section
    // with a CTA to /sur-mesure.
    setLoading(false);
  }, []);

  // For now, this section is a "promotion" of the sur-mesure service
  // rather than a list of real orders (privacy).
  return (
    <section className="px-2 sm:px-3 lg:px-4 py-8 sm:py-12" dir={dir}>
      <div className="max-w-[1600px] mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-5 sm:mb-7 flex-wrap gap-2">
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="h-5 w-1 sm:h-6 sm:w-1 rounded-full bg-thunder-accent" />
            <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-foreground">
              {isArabic ? 'خدمة حسب الطلب' : 'Service sur mesure'}
            </h2>
            <span className="text-[10px] sm:text-xs text-thunder-accent bg-thunder-accent/10 px-1.5 sm:px-2 py-0.5 rounded-full inline-flex items-center gap-1">
              <Sparkles className="h-2.5 w-2.5" />
              {isArabic ? 'جديد' : 'Nouveau'}
            </span>
          </div>
        </div>

        {/* Card */}
        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-thunder-accent/10 via-card to-card border border-thunder-accent/20 p-6 sm:p-8">
          {/* Decorative background pattern */}
          <div className="absolute -top-12 -right-12 h-40 w-40 rounded-full bg-thunder-accent/10 blur-3xl pointer-events-none" />
          <div className="absolute -bottom-12 -left-12 h-40 w-40 rounded-full bg-thunder-accent/5 blur-3xl pointer-events-none" />

          <div className="relative flex flex-col lg:flex-row items-start gap-6 lg:gap-10">
            {/* Left: text */}
            <div className="flex-1 min-w-0">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-thunder-accent/20 text-thunder-accent text-xs font-semibold mb-3">
                <Sparkles className="h-3 w-3" />
                {isArabic ? 'طباعة 3D حسب الطلب' : 'Impression 3D sur mesure'}
              </div>
              <h3 className="text-xl sm:text-2xl lg:text-3xl font-extrabold mb-3 leading-tight">
                {isArabic
                  ? 'حوّل فكرتك إلى واقع معنا'
                  : 'Transformez votre idée en réalité'}
              </h3>
              <p className="text-muted-foreground text-sm sm:text-base mb-4 max-w-xl">
                {isArabic
                  ? 'هل لديك فكرة منتج لا تجده في متجرنا؟ صف لنا مشروعك وسنقوم بطباعته خصيصاً لك. Porte-clés، ديكور، قطع وظيفية، مجسمات...'
                  : 'Vous avez une idée de produit que vous ne trouvez pas dans notre boutique ? Décrivez votre projet, nous l\'imprimons en 3D spécialement pour vous. Porte-clés, décoration, pièces fonctionnelles, figurines...'}
              </p>

              {/* Project types chips */}
              <div className="flex flex-wrap gap-2 mb-5">
                {Object.entries(PROJECT_LABELS_FR).map(([id, label]) => {
                  const Icon = PROJECT_ICONS[id] || Palette;
                  return (
                    <div
                      key={id}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-card/80 border border-border text-xs"
                    >
                      <Icon className="h-3 w-3 text-thunder-accent" />
                      <span>{isArabic ? PROJECT_LABELS_AR[id] : label}</span>
                    </div>
                  );
                })}
              </div>

              <Link
                href="/sur-mesure"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-thunder-accent text-white text-sm font-semibold hover:bg-thunder-accent/90 transition-colors"
              >
                {isArabic ? 'اطلب الآن' : 'Commander maintenant'}
                <ArrowRight className={`h-4 w-4 ${isRTL ? 'rotate-180' : ''}`} />
              </Link>
            </div>

            {/* Right: bullet points */}
            <div className="lg:w-80 shrink-0 space-y-3">
              {[
                {
                  icon: Wrench,
                  fr: 'Devis gratuit par email',
                  ar: 'تقدير سعر مجاني عبر البريد',
                },
                {
                  icon: Palette,
                  fr: 'Choix des couleurs et matériaux',
                  ar: 'اختيار الألوان والمواد',
                },
                {
                  icon: Clock,
                  fr: 'Délai flexible (standard à urgent)',
                  ar: 'مهلة مرنة (عادي إلى عاجل)',
                },
                {
                  icon: User,
                  fr: 'Accompagnement personnalisé',
                  ar: 'مرافقة شخصية',
                },
              ].map((item, i) => {
                const Icon = item.icon;
                return (
                  <div key={i} className="flex items-center gap-3 p-3 rounded-lg bg-card/60 border border-border/50">
                    <div className="h-9 w-9 rounded-full bg-thunder-accent/15 flex items-center justify-center shrink-0">
                      <Icon className="h-4 w-4 text-thunder-accent" />
                    </div>
                    <span className="text-sm font-medium">
                      {isArabic ? item.ar : item.fr}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
