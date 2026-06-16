'use client';

import { useState, useMemo, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import {
  Upload,
  X,
  Check,
  Loader2,
  KeyRound,
  Palette,
  Wrench,
  User,
  Clock,
  ImageIcon,
  Send,
  ArrowLeft,
  Sparkles,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Card, CardContent } from '@/components/ui/card';
import { useSiteData } from '@/lib/use-data';
import { useI18n } from '@/lib/i18n';
import { toast } from 'sonner';

// Pricing config (must match the server-side config in /api/custom-orders/route.ts)
const PROJECT_TYPES = [
  { id: 'keychain', icon: KeyRound, labelFr: 'Porte-clés / Petit objet', labelAr: 'مفتاح / كائن صغير', min: 8, max: 25 },
  { id: 'decor', icon: Sparkles, labelFr: 'Décoration / Sculpture', labelAr: 'ديكور / نحت', min: 20, max: 80 },
  { id: 'functional', icon: Wrench, labelFr: 'Pièce fonctionnelle', labelAr: 'قطعة وظيفية', min: 15, max: 100 },
  { id: 'figurine', icon: User, labelFr: 'Figurine / Buste', labelAr: 'مجسم / تمثال', min: 30, max: 150 },
  { id: 'other', icon: Sparkles, labelFr: 'Autre projet', labelAr: 'مشروع آخر', min: 10, max: 200 },
];

const DEADLINES = [
  { id: 'standard', labelFr: 'Standard (5-7 jours)', labelAr: 'عادي (5-7 أيام)', multiplier: 1.0 },
  { id: 'fast', labelFr: 'Rapide (3-5 jours, +30%)', labelAr: 'سريع (3-5 أيام، +30%)', multiplier: 1.3 },
  { id: 'urgent', labelFr: 'Très urgent (1-2 jours, +50%)', labelAr: 'عاجل جدًا (1-2 أيام، +50%)', multiplier: 1.5 },
];

const AVAILABLE_COLORS = [
  'Noir', 'Blanc', 'Rouge', 'Bleu', 'Vert', 'Jaune',
  'Orange', 'Violet', 'Rose', 'Or', 'Argent', 'Multi-couleur',
];

interface FormState {
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  customerZone: string;
  projectType: string;
  description: string;
  colors: string[];
  quantity: number;
  deadline: string;
  referenceImage: string | null;
}

const INITIAL_FORM: FormState = {
  customerName: '',
  customerPhone: '+216 ',
  customerEmail: '',
  customerZone: '',
  projectType: '',
  description: '',
  colors: [],
  quantity: 1,
  deadline: 'standard',
  referenceImage: null,
};

export function CustomOrderClient() {
  const router = useRouter();
  const { t, dir } = useI18n();
  const isRTL = dir === 'rtl';
  const isArabic = dir === 'rtl';
  const { deliveryZones } = useSiteData();

  const [form, setForm] = useState<FormState>(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingImage, setUploadingImage] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [estimate, setEstimate] = useState<{ min: number; max: number } | null>(null);

  // --- Live price estimate (matches server-side logic) ---
  const liveEstimate = useMemo(() => {
    if (!form.projectType) return null;
    const project = PROJECT_TYPES.find((p) => p.id === form.projectType);
    if (!project) return null;

    const deadlineMult = DEADLINES.find((d) => d.id === form.deadline)?.multiplier || 1.0;

    // Quantity discount
    let discount = 1.0;
    if (form.quantity >= 10) discount = 0.8;
    else if (form.quantity >= 5) discount = 0.9;
    else if (form.quantity >= 3) discount = 0.95;

    const minPerUnit = project.min * discount * deadlineMult;
    const maxPerUnit = project.max * discount * deadlineMult;

    return {
      min: Math.round(minPerUnit * form.quantity),
      max: Math.round(maxPerUnit * form.quantity),
    };
  }, [form.projectType, form.quantity, form.deadline]);

  // --- Image upload to Cloudinary (via /api/upload config) ---
  const handleImageUpload = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      toast.error('Veuillez sélectionner une image');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      toast.error('Image trop volumineuse (max 10 MB)');
      return;
    }

    setUploadingImage(true);
    try {
      // Get Cloudinary config
      const configRes = await fetch('/api/upload');
      if (!configRes.ok) throw new Error('Upload config unavailable');
      const config = await configRes.json();

      // Upload to Cloudinary
      const formData = new FormData();
      formData.append('file', file);
      formData.append('upload_preset', config.uploadPreset);
      formData.append('folder', 'thunder3d/custom-orders');

      const uploadRes = await fetch(
        `https://api.cloudinary.com/v1_1/${config.cloudName}/image/upload`,
        { method: 'POST', body: formData }
      );

      if (!uploadRes.ok) throw new Error('Upload failed');
      const result = await uploadRes.json();

      setForm((prev) => ({ ...prev, referenceImage: result.secure_url }));
      toast.success('Image téléchargée');
    } catch (err) {
      toast.error("Erreur lors du téléchargement de l'image");
      console.error(err);
    } finally {
      setUploadingImage(false);
    }
  };

  const removeImage = () => {
    setForm((prev) => ({ ...prev, referenceImage: null }));
  };

  // --- Toggle a color in the selection ---
  const toggleColor = (color: string) => {
    setForm((prev) => ({
      ...prev,
      colors: prev.colors.includes(color)
        ? prev.colors.filter((c) => c !== color)
        : [...prev.colors, color],
    }));
  };

  // --- Submit the form ---
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Final validation
    if (!form.customerName.trim()) return toast.error('Le nom est requis');
    if (!form.customerPhone.trim() || form.customerPhone.length < 6) return toast.error('Téléphone invalide');
    if (!form.customerZone) return toast.error('Veuillez sélectionner un gouvernorat');
    if (!form.projectType) return toast.error('Veuillez sélectionner un type de projet');
    if (!form.description.trim() || form.description.trim().length < 10) {
      return toast.error('Veuillez décrire votre projet (minimum 10 caractères)');
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/custom-orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Erreur lors de la soumission');
      }

      setEstimate(data.estimate);
      setSubmitted(true);
      toast.success('Demande envoyée avec succès !');
      // Scroll to top to show the success message
      const lenis = (window as any).__lenis;
      if (lenis) {
        lenis.scrollTo(0, { duration: 0.8 });
      } else {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Erreur');
    } finally {
      setSubmitting(false);
    }
  };

  // --- Success screen ---
  if (submitted) {
    return (
      <div className="min-h-screen bg-background text-foreground pt-20" dir={dir}>
        <div className="mx-auto max-w-2xl px-4 py-12">
          <Card className="bg-card/50 border-thunder-accent/30">
            <CardContent className="p-8 text-center">
              <div className="h-16 w-16 mx-auto mb-4 rounded-full bg-green-500/20 flex items-center justify-center">
                <Check className="h-8 w-8 text-green-500" />
              </div>
              <h1 className="text-2xl sm:text-3xl font-bold mb-3">
                {isArabic ? 'تم إرسال طلبك!' : 'Demande envoyée !'}
              </h1>
              <p className="text-muted-foreground mb-6">
                {isArabic
                  ? 'شكراً لك. سنتواصل معك قريباً لتأكيد التفاصيل والسعر النهائي.'
                  : 'Merci ! Nous vous contacterons bientôt pour confirmer les détails et le prix final.'}
              </p>

              {estimate && (
                <div className="bg-thunder-accent/10 border border-thunder-accent/30 rounded-lg p-4 mb-6">
                  <p className="text-sm text-muted-foreground mb-1">
                    {isArabic ? 'تقدير السعر' : 'Estimation du prix'}
                  </p>
                  <p className="text-2xl font-bold text-thunder-accent">
                    {estimate.min} - {estimate.max} TND
                  </p>
                  <p className="text-xs text-muted-foreground mt-2">
                    {isArabic
                      ? 'السعر النهائي يتم تأكيده بعد مراجعة طلبك'
                      : 'Le prix final sera confirmé après examen de votre demande'}
                  </p>
                </div>
              )}

              <div className="flex flex-col sm:flex-row gap-3 justify-center">
                <Button onClick={() => router.push('/')} variant="outline" className="gap-2">
                  <ArrowLeft className="h-4 w-4" />
                  {isArabic ? 'العودة للرئيسية' : 'Retour à l\'accueil'}
                </Button>
                <Button
                  onClick={() => {
                    setForm(INITIAL_FORM);
                    setSubmitted(false);
                    setEstimate(null);
                  }}
                  className="gap-2 bg-thunder-accent hover:bg-thunder-accent/90"
                >
                  {isArabic ? 'طلب جديد' : 'Nouvelle demande'}
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // --- Form ---
  return (
    <div className="min-h-screen bg-background text-foreground pt-20" dir={dir}>
      <div className="mx-auto max-w-3xl px-3 sm:px-4 py-8 sm:py-12">
        {/* Header */}
        <div className="mb-8 text-center">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-thunder-accent/10 text-thunder-accent text-xs font-semibold mb-3">
            <Sparkles className="h-3 w-3" />
            {isArabic ? 'خدمة مخصصة' : 'Service Sur Mesure'}
          </div>
          <h1 className="text-3xl sm:text-4xl font-extrabold mb-3">
            {isArabic ? 'طلب حسب الطلب' : 'Commande sur Mesure'}
          </h1>
          <p className="text-muted-foreground text-sm sm:text-base max-w-2xl mx-auto">
            {isArabic
              ? 'صف لنا مشروعك وسنقوم بطباعته خصيصاً لك. احصل على تقدير سعر فوري ومجاني.'
              : 'Décrivez votre projet, nous l\'imprimons sur mesure pour vous. Obtenez une estimation de prix instantanée et gratuite.'}
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Step 1: Project type */}
          <Card className="bg-card/50">
            <CardContent className="p-5 sm:p-6">
              <h2 className="text-lg font-bold mb-1 flex items-center gap-2">
                <span className="h-6 w-6 rounded-full bg-thunder-accent text-white text-xs flex items-center justify-center">1</span>
                {isArabic ? 'نوع المشروع' : 'Type de projet'}
              </h2>
              <p className="text-xs text-muted-foreground mb-4">
                {isArabic ? 'اختر النوع الأقرب لمشروعك' : 'Choisissez le type le plus proche de votre projet'}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {PROJECT_TYPES.map((p) => {
                  const Icon = p.icon;
                  const isSelected = form.projectType === p.id;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setForm((prev) => ({ ...prev, projectType: p.id }))}
                      className={`flex items-center gap-3 p-3 rounded-lg border text-left transition-all ${
                        isSelected
                          ? 'border-thunder-accent bg-thunder-accent/10'
                          : 'border-border hover:border-thunder-accent/50 bg-card'
                      }`}
                    >
                      <Icon className={`h-5 w-5 shrink-0 ${isSelected ? 'text-thunder-accent' : 'text-muted-foreground'}`} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">
                          {isArabic ? p.labelAr : p.labelFr}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {p.min} - {p.max} TND
                        </p>
                      </div>
                      {isSelected && <Check className="h-4 w-4 text-thunder-accent" />}
                    </button>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Step 2: Description */}
          <Card className="bg-card/50">
            <CardContent className="p-5 sm:p-6">
              <h2 className="text-lg font-bold mb-1 flex items-center gap-2">
                <span className="h-6 w-6 rounded-full bg-thunder-accent text-white text-xs flex items-center justify-center">2</span>
                {isArabic ? 'وصف المشروع' : 'Description du projet'}
              </h2>
              <p className="text-xs text-muted-foreground mb-4">
                {isArabic
                  ? 'كلما كنت دقيقاً، كلما كان تقديرنا أدق'
                  : 'Plus vous êtes précis, plus notre estimation sera précise'}
              </p>
              <Textarea
                value={form.description}
                onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                placeholder={isArabic
                  ? 'اكتب وصفاً مفصلاً: الأبعاد، الاستخدام، التفاصيل الخاصة...'
                  : 'Décrivez en détail : dimensions, usage, détails spéciaux...'}
                rows={5}
                maxLength={2000}
                className="bg-card resize-none"
              />
              <p className="text-xs text-muted-foreground mt-1 text-right">
                {form.description.length} / 2000
              </p>

              {/* Colors */}
              <div className="mt-4">
                <Label className="text-sm font-medium flex items-center gap-2 mb-2">
                  <Palette className="h-4 w-4" />
                  {isArabic ? 'الألوان المرغوبة' : 'Couleurs souhaitées'}
                  <span className="text-muted-foreground font-normal">({isArabic ? 'اختياري' : 'optionnel'})</span>
                </Label>
                <div className="flex flex-wrap gap-2">
                  {AVAILABLE_COLORS.map((color) => {
                    const isSelected = form.colors.includes(color);
                    return (
                      <button
                        key={color}
                        type="button"
                        onClick={() => toggleColor(color)}
                        className={`px-3 py-1.5 text-xs rounded-full border transition-all ${
                          isSelected
                            ? 'border-thunder-accent bg-thunder-accent/10 text-thunder-accent'
                            : 'border-border text-muted-foreground hover:border-thunder-accent/50'
                        }`}
                      >
                        {isArabic ? color : color}
                        {isSelected && <Check className="inline h-3 w-3 ml-1" />}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Quantity + Deadline */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mt-4">
                <div>
                  <Label className="text-sm font-medium mb-2 block">
                    {isArabic ? 'الكمية' : 'Quantité'}
                  </Label>
                  <div className="flex items-center gap-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="h-9 w-9"
                      onClick={() => setForm((prev) => ({ ...prev, quantity: Math.max(1, prev.quantity - 1) }))}
                    >
                      −
                    </Button>
                    <Input
                      type="number"
                      min={1}
                      max={100}
                      value={form.quantity}
                      onChange={(e) => {
                        const v = parseInt(e.target.value) || 1;
                        setForm((prev) => ({ ...prev, quantity: Math.max(1, Math.min(100, v)) }));
                      }}
                      className="text-center bg-card w-20"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="icon"
                      className="h-9 w-9"
                      onClick={() => setForm((prev) => ({ ...prev, quantity: Math.min(100, prev.quantity + 1) }))}
                    >
                      +
                    </Button>
                  </div>
                  {form.quantity >= 3 && (
                    <p className="text-xs text-green-500 mt-1">
                      {form.quantity >= 10 ? '-20%' : form.quantity >= 5 ? '-10%' : '-5%'} {isArabic ? 'خصم الكمية' : 'remise quantité'}
                    </p>
                  )}
                </div>

                <div>
                  <Label className="text-sm font-medium mb-2 block flex items-center gap-2">
                    <Clock className="h-4 w-4" />
                    {isArabic ? 'المهلة' : 'Délai'}
                  </Label>
                  <div className="space-y-2">
                    {DEADLINES.map((d) => (
                      <button
                        key={d.id}
                        type="button"
                        onClick={() => setForm((prev) => ({ ...prev, deadline: d.id }))}
                        className={`w-full text-left px-3 py-2 text-xs rounded-lg border transition-all ${
                          form.deadline === d.id
                            ? 'border-thunder-accent bg-thunder-accent/10 text-thunder-accent'
                            : 'border-border hover:border-thunder-accent/50 bg-card'
                        }`}
                      >
                        {isArabic ? d.labelAr : d.labelFr}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Step 3: Reference image */}
          <Card className="bg-card/50">
            <CardContent className="p-5 sm:p-6">
              <h2 className="text-lg font-bold mb-1 flex items-center gap-2">
                <span className="h-6 w-6 rounded-full bg-thunder-accent text-white text-xs flex items-center justify-center">3</span>
                {isArabic ? 'صورة مرجعية' : 'Image de référence'}
                <span className="text-muted-foreground font-normal text-sm">({isArabic ? 'اختياري' : 'optionnel'})</span>
              </h2>
              <p className="text-xs text-muted-foreground mb-4">
                {isArabic
                  ? 'إذا كان لديك صورة ملهمة (انستغرام، بنترست، إلخ)'
                  : 'Si vous avez une image d\'inspiration (Instagram, Pinterest, etc.)'}
              </p>

              {form.referenceImage ? (
                <div className="relative inline-block">
                  <img
                    src={form.referenceImage}
                    alt="Référence"
                    className="h-40 w-auto rounded-lg border border-border"
                  />
                  <button
                    type="button"
                    onClick={removeImage}
                    className="absolute -top-2 -right-2 h-6 w-6 rounded-full bg-red-500 text-white flex items-center justify-center hover:bg-red-600"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </div>
              ) : (
                <label className="flex flex-col items-center justify-center border-2 border-dashed border-border rounded-lg p-6 cursor-pointer hover:border-thunder-accent/50 transition-colors">
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (file) handleImageUpload(file);
                    }}
                  />
                  {uploadingImage ? (
                    <>
                      <Loader2 className="h-8 w-8 text-thunder-accent animate-spin mb-2" />
                      <p className="text-sm text-muted-foreground">{isArabic ? 'جاري التحميل...' : 'Téléchargement...'}</p>
                    </>
                  ) : (
                    <>
                      <ImageIcon className="h-8 w-8 text-muted-foreground mb-2" />
                      <p className="text-sm font-medium">
                        {isArabic ? 'انقر للتحميل' : 'Cliquez pour télécharger'}
                      </p>
                      <p className="text-xs text-muted-foreground mt-1">
                        {isArabic ? 'JPG, PNG, WebP — حد أقصى 10 ميغابايت' : 'JPG, PNG, WebP — max 10 MB'}
                      </p>
                    </>
                  )}
                </label>
              )}
            </CardContent>
          </Card>

          {/* Step 4: Contact info */}
          <Card className="bg-card/50">
            <CardContent className="p-5 sm:p-6">
              <h2 className="text-lg font-bold mb-1 flex items-center gap-2">
                <span className="h-6 w-6 rounded-full bg-thunder-accent text-white text-xs flex items-center justify-center">4</span>
                {isArabic ? 'معلومات الاتصال' : 'Vos coordonnées'}
              </h2>
              <p className="text-xs text-muted-foreground mb-4">
                {isArabic ? 'نتواصل معك لتأكيد الطلب' : 'Pour vous contacter et confirmer la commande'}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <Label className="text-sm font-medium mb-1 block">
                    {isArabic ? 'الاسم *' : 'Nom *'}
                  </Label>
                  <Input
                    value={form.customerName}
                    onChange={(e) => setForm((prev) => ({ ...prev, customerName: e.target.value }))}
                    placeholder={isArabic ? 'اسمك الكامل' : 'Votre nom complet'}
                    className="bg-card"
                    maxLength={100}
                  />
                </div>
                <div>
                  <Label className="text-sm font-medium mb-1 block">
                    {isArabic ? 'الهاتف *' : 'Téléphone *'}
                  </Label>
                  <Input
                    value={form.customerPhone}
                    onChange={(e) => setForm((prev) => ({ ...prev, customerPhone: e.target.value }))}
                    placeholder="+216 XX XXX XXX"
                    className="bg-card"
                  />
                </div>
                <div>
                  <Label className="text-sm font-medium mb-1 block">
                    {isArabic ? 'البريد الإلكتروني' : 'Email'}
                    <span className="text-muted-foreground font-normal"> ({isArabic ? 'اختياري' : 'optionnel'})</span>
                  </Label>
                  <Input
                    type="email"
                    value={form.customerEmail}
                    onChange={(e) => setForm((prev) => ({ ...prev, customerEmail: e.target.value }))}
                    placeholder="vous@example.com"
                    className="bg-card"
                  />
                </div>
                <div>
                  <Label className="text-sm font-medium mb-1 block">
                    {isArabic ? 'الولاية *' : 'Gouvernorat *'}
                  </Label>
                  <select
                    value={form.customerZone}
                    onChange={(e) => setForm((prev) => ({ ...prev, customerZone: e.target.value }))}
                    className="w-full h-9 px-3 rounded-md bg-card border border-border text-sm"
                  >
                    <option value="">{isArabic ? 'اختر' : 'Sélectionner'}</option>
                    {deliveryZones.map((z) => (
                      <option key={z.id} value={z.name}>
                        {z.name} {z.type === 'free' ? (isArabic ? '(مجاني)' : '(gratuit)') : ''}
                      </option>
                    ))}
                    <option value="autre">{isArabic ? 'ولاية أخرى' : 'Autre gouvernorat'}</option>
                  </select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Price estimate + Submit */}
          {liveEstimate && (
            <div className="sticky bottom-4 z-10">
              <Card className="bg-thunder-accent/10 border-thunder-accent/30 backdrop-blur-md">
                <CardContent className="p-4 flex items-center justify-between gap-4 flex-wrap">
                  <div>
                    <p className="text-xs text-muted-foreground">
                      {isArabic ? 'تقدير السعر' : 'Estimation du prix'}
                    </p>
                    <p className="text-xl sm:text-2xl font-bold text-thunder-accent">
                      {liveEstimate.min} - {liveEstimate.max} TND
                    </p>
                  </div>
                  <Button
                    type="submit"
                    disabled={submitting}
                    className="gap-2 bg-thunder-accent hover:bg-thunder-accent/90"
                  >
                    {submitting ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        {isArabic ? 'جاري الإرسال...' : 'Envoi...'}
                      </>
                    ) : (
                      <>
                        <Send className="h-4 w-4" />
                        {isArabic ? 'إرسال الطلب' : 'Envoyer ma demande'}
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>
            </div>
          )}

          {!liveEstimate && (
            <div className="flex justify-end">
              <Button
                type="submit"
                disabled={submitting}
                className="gap-2 bg-thunder-accent hover:bg-thunder-accent/90"
              >
                {submitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    {isArabic ? 'جاري الإرسال...' : 'Envoi...'}
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4" />
                    {isArabic ? 'إرسال الطلب' : 'Envoyer ma demande'}
                  </>
                )}
              </Button>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
