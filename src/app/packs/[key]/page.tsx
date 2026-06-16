import { Metadata } from 'next';
import { db } from '@/lib/db';
import { notFound } from 'next/navigation';
import { PackDetailClient } from './client';

const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || 'https://thunder3d.vercel.app';

interface PageProps {
  params: Promise<{ key: string }>;
}

export const revalidate = 60;

// Fetch pack config from DB and find the one matching the key
async function getPackByKey(key: string) {
  const settings = await db.siteSetting.findUnique({ where: { id: 1 } });

  let packConfig: Array<{
    key: string;
    emoji: string;
    nameFr: string;
    nameAr: string;
    badge?: string;
    badgeColor?: string;
    productIds: number[];
    giftProductId: number | null;
    order: number;
    isActive: boolean;
  }> = [];

  if (settings?.packConfig) {
    try {
      const parsed = JSON.parse(settings.packConfig);
      if (Array.isArray(parsed)) packConfig = parsed;
    } catch {
      packConfig = [];
    }
  }

  const pack = packConfig.find(p => p.key === key && p.isActive !== false);
  if (!pack || !pack.productIds || pack.productIds.length === 0) return null;

  // Resolve products
  const products = await db.product.findMany({
    where: {
      id: { in: pack.productIds },
      stock: { gt: 0 },
    },
    include: { colors: { orderBy: { id: 'asc' } }, media: { orderBy: { order: 'asc' } } },
    orderBy: { order: 'asc' },
  });

  // Resolve gift product
  let giftProduct = null;
  if (pack.giftProductId) {
    giftProduct = await db.product.findUnique({
      where: { id: pack.giftProductId },
      include: { colors: true, media: true },
    });
  }

  return {
    key: pack.key,
    emoji: pack.emoji,
    nameFr: pack.nameFr,
    nameAr: pack.nameAr,
    badge: pack.badge || '',
    badgeColor: pack.badgeColor || 'bg-yellow-500 text-white',
    products,
    giftProduct,
  };
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { key } = await params;
  const pack = await getPackByKey(key);

  if (!pack) return { title: 'Pack non trouvé | Thunder 3D' };

  const title = `${pack.nameFr} — Pack Spécial | Thunder 3D`;
  const description = `${pack.nameFr} : ${pack.products.length} produits + 1 cadeau gratuit. Impression 3D Tunisie. Livraison partout en Tunisie.`;

  return {
    title,
    description,
    keywords: [pack.nameFr, 'pack 3D Tunisie', 'impression 3D', 'Thunder 3D', 'gadget 3D', 'cadeau 3D'],
    alternates: {
      canonical: `${SITE_URL}/packs/${key}`,
    },
    openGraph: {
      title,
      description,
      url: `${SITE_URL}/packs/${key}`,
      siteName: 'Thunder 3D',
      type: 'website' as const,
    },
  };
}

export default async function PackPage({ params }: PageProps) {
  const { key } = await params;
  const pack = await getPackByKey(key);

  if (!pack) notFound();

  return <PackDetailClient pack={JSON.parse(JSON.stringify(pack))} />;
}
