'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Mail, Phone, Instagram, Facebook, Send } from 'lucide-react';
import { useSiteData } from '@/lib/use-data';
import { toast } from 'sonner';
import { motion } from 'framer-motion';
import { useI18n } from '@/lib/i18n';

export function ContactSection() {
  const { deliveryZones, settings } = useSiteData();
  const { t } = useI18n();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [governorate, setGovernorate] = useState('');
  const [message, setMessage] = useState('');

  const email = settings?.email || '';
  const whatsapp = settings?.whatsapp || '';
  const instagram = settings?.instagram || '';
  const facebook = settings?.facebook || '';
  const whatsappUrl = settings?.whatsappUrl || '';
  const instagramUrl = settings?.instagramUrl || '';
  const facebookUrl = settings?.facebookUrl || '';

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name || !phone || !governorate || !message) {
      toast.error(t('contact.fillAll'));
      return;
    }
    // Send via WhatsApp (more reliable than mailto on mobile)
    const whatsappMessage = `Bonjour Thunder 3D !\n\n${t('contact.name')}: ${name}\n${t('contact.phone')}: ${phone}\n${t('contact.governorate')}: ${governorate}\n\n${t('contact.message')}:\n${message}`;
    const url = `${whatsappUrl || 'https://wa.me/21650036264'}?text=${encodeURIComponent(whatsappMessage)}`;
    window.open(url, '_blank');
    toast.success(t('contact.sent'));
    // Reset form
    setName('');
    setPhone('');
    setGovernorate('');
    setMessage('');
  };

  return (
    <section id="contact" className="py-6 sm:py-8">
      <div className="flex items-center gap-2 sm:gap-3 mb-4 sm:mb-6">
        <div className="h-5 w-1 sm:h-6 sm:w-1 rounded-full bg-thunder-accent" />
        <h2 className="text-lg sm:text-xl lg:text-2xl font-bold text-foreground">{t('contact.title')}</h2>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        {/* Form */}
        <motion.form
          initial={{ opacity: 0, x: -20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          className="space-y-3 sm:space-y-4 rounded-xl border border-border bg-card p-3 sm:p-6"
          onSubmit={handleSubmit}
        >
          <div className="space-y-1.5 sm:space-y-2">
            <Label htmlFor="name" className="text-xs sm:text-sm">{t('contact.name')}</Label>
            <Input
              id="name"
              placeholder={t('contact.namePlaceholder')}
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="bg-thunder-surface border-border h-9 sm:h-10 text-sm"
            />
          </div>

          <div className="space-y-1.5 sm:space-y-2">
            <Label htmlFor="phone" className="text-xs sm:text-sm">{t('contact.phone')}</Label>
            <Input
              id="phone"
              placeholder="+216 ..."
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="bg-thunder-surface border-border h-9 sm:h-10 text-sm"
            />
          </div>

          <div className="space-y-1.5 sm:space-y-2">
            <Label htmlFor="governorate" className="text-xs sm:text-sm">{t('contact.governorate')}</Label>
            <Select value={governorate} onValueChange={setGovernorate}>
              <SelectTrigger className="w-full bg-thunder-surface border-border h-9 sm:h-10 text-sm">
                <SelectValue placeholder={t('contact.selectGovernorate')} />
              </SelectTrigger>
              <SelectContent>
                {deliveryZones.map((z) => (
                  <SelectItem key={z.name} value={z.name}>
                    {z.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5 sm:space-y-2">
            <Label htmlFor="message" className="text-xs sm:text-sm">{t('contact.message')}</Label>
            <Textarea
              id="message"
              placeholder={t('contact.messagePlaceholder')}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              rows={3}
              className="bg-thunder-surface border-border resize-none text-sm"
            />
          </div>

          <Button
            type="submit"
            className="w-full bg-green-600 hover:bg-green-700 text-white gap-2 h-9 sm:h-10 text-sm"
          >
            <Send className="h-3.5 w-3.5 sm:h-4 sm:w-4" />
            {t('contact.sendWhatsApp')}
          </Button>
        </motion.form>

        {/* Contact links */}
        <motion.div
          initial={{ opacity: 0, x: 20 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true }}
          className="space-y-3 sm:space-y-4"
        >
          <div className="rounded-xl border border-border bg-card p-3 sm:p-6 space-y-3 sm:space-y-4">
            <h3 className="font-semibold text-foreground mb-3 sm:mb-4 text-sm sm:text-base">{t('contact.contactUs')}</h3>

            {email && (
              <a
                href={`mailto:${email}`}
                className="flex items-center gap-2 sm:gap-3 p-2 sm:p-3 rounded-lg bg-thunder-surface border border-border hover:border-thunder-accent/40 transition-all group"
              >
                <div className="h-8 w-8 sm:h-10 sm:w-10 rounded-full bg-thunder-accent/15 flex items-center justify-center group-hover:bg-thunder-accent/25 transition-colors shrink-0">
                  <Mail className="h-4 w-4 sm:h-5 sm:w-5 text-thunder-accent" />
                </div>
                <div>
                  <p className="text-[10px] sm:text-xs text-thunder-dimmed">Email</p>
                  <p className="text-xs sm:text-sm font-medium text-foreground">{email}</p>
                </div>
              </a>
            )}

            {whatsappUrl && (
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 sm:gap-3 p-2 sm:p-3 rounded-lg bg-thunder-surface border border-border hover:border-green-500/40 transition-all group"
              >
                <div className="h-8 w-8 sm:h-10 sm:w-10 rounded-full bg-green-500/15 flex items-center justify-center group-hover:bg-green-500/25 transition-colors shrink-0">
                  <Phone className="h-4 w-4 sm:h-5 sm:w-5 text-green-500" />
                </div>
                <div>
                  <p className="text-[10px] sm:text-xs text-thunder-dimmed">WhatsApp</p>
                  <p className="text-xs sm:text-sm font-medium text-foreground">{whatsapp}</p>
                </div>
              </a>
            )}

            {instagramUrl && (
              <a
                href={instagramUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 sm:gap-3 p-2 sm:p-3 rounded-lg bg-thunder-surface border border-border hover:border-pink-500/40 transition-all group"
              >
                <div className="h-8 w-8 sm:h-10 sm:w-10 rounded-full bg-pink-500/15 flex items-center justify-center group-hover:bg-pink-500/25 transition-colors shrink-0">
                  <Instagram className="h-4 w-4 sm:h-5 sm:w-5 text-pink-500" />
                </div>
                <div>
                  <p className="text-[10px] sm:text-xs text-thunder-dimmed">Instagram</p>
                  <p className="text-xs sm:text-sm font-medium text-foreground">@{instagram}</p>
                </div>
              </a>
            )}

            {facebookUrl && (
              <a
                href={facebookUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-2 sm:gap-3 p-2 sm:p-3 rounded-lg bg-thunder-surface border border-border hover:border-blue-500/40 transition-all group"
              >
                <div className="h-8 w-8 sm:h-10 sm:w-10 rounded-full bg-blue-500/15 flex items-center justify-center group-hover:bg-blue-500/25 transition-colors shrink-0">
                  <Facebook className="h-4 w-4 sm:h-5 sm:w-5 text-blue-500" />
                </div>
                <div>
                  <p className="text-[10px] sm:text-xs text-thunder-dimmed">Facebook</p>
                  <p className="text-xs sm:text-sm font-medium text-foreground">{facebook}</p>
                </div>
              </a>
            )}
          </div>
        </motion.div>
      </div>
    </section>
  );
}
