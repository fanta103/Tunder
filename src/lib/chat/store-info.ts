import { db } from '@/lib/db';

export type StoreTopic = 'delivery' | 'payment' | 'contact' | 'ordering' | 'returns';

export async function getStoreInfo(topic: StoreTopic): Promise<string> {
  const settings = await db.siteSetting.findFirst({ where: { id: 1 } });

  const freeZones = settings?.freeZones
    ? settings.freeZones.split(',').map((z) => z.trim()).filter(Boolean).join(', ')
    : 'Nabeul Centre, Soliman, Grombalia';

  const fee = settings?.deliveryFee ?? 8;
  const email = settings?.email || 'zitounalab1997@gmail.com';

  const lines: Record<StoreTopic, string> = {
    delivery: `Fee ${fee} TND; free ${freeZones}; 1-2d GT/Nabeul, 2-4d elsewhere`,
    payment: 'Cash on delivery only',
    contact: `Contact page on site; ${email}`,
    ordering: 'Browse thunder3d.tn → add to cart → checkout → pay on delivery',
    returns: 'Damaged on arrival: contact within 48h; defect exchange possible',
  };

  return lines[topic];
}
