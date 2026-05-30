'use client';

import { MessageCircle } from 'lucide-react';
import { useSiteData } from '@/lib/use-data';

export function WhatsAppButton() {
  const { settings } = useSiteData();
  const whatsappUrl = settings?.whatsappUrl || 'https://wa.me/21650036264';

  return (
    <a
      href={whatsappUrl}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Contacter sur WhatsApp"
      className="fixed bottom-4 right-4 sm:bottom-6 sm:right-6 z-50 flex h-12 w-12 sm:h-14 sm:w-14 items-center justify-center rounded-full bg-green-500 text-white shadow-lg hover:bg-green-600 transition-all hover:scale-110 active:scale-95"
    >
      <MessageCircle className="h-6 w-6 sm:h-7 sm:w-7" />
    </a>
  );
}
