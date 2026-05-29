import { NextResponse } from 'next/server';
import { db } from '@/lib/db';

export async function GET() {
  try {
    const settings = await db.siteSetting.findUnique({ where: { id: 1 } });
    return NextResponse.json(settings);
  } catch (error) {
    console.error('Error fetching settings:', error);
    return NextResponse.json({ error: 'Failed to fetch settings' }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const body = await request.json();
    const settings = await db.siteSetting.upsert({
      where: { id: 1 },
      update: {
        email: body.email ?? '',
        whatsapp: body.whatsapp ?? '',
        instagram: body.instagram ?? '',
        facebook: body.facebook ?? '',
        whatsappUrl: body.whatsappUrl ?? '',
        instagramUrl: body.instagramUrl ?? '',
        facebookUrl: body.facebookUrl ?? '',
        freeZones: body.freeZones ?? '',
        deliveryFee: body.deliveryFee ? parseInt(String(body.deliveryFee)) : 7,
      },
      create: {
        id: 1,
        email: body.email ?? '',
        whatsapp: body.whatsapp ?? '',
        instagram: body.instagram ?? '',
        facebook: body.facebook ?? '',
        whatsappUrl: body.whatsappUrl ?? '',
        instagramUrl: body.instagramUrl ?? '',
        facebookUrl: body.facebookUrl ?? '',
        freeZones: body.freeZones ?? '',
        deliveryFee: body.deliveryFee ? parseInt(String(body.deliveryFee)) : 7,
      },
    });
    return NextResponse.json(settings);
  } catch (error) {
    console.error('Error updating settings:', error);
    return NextResponse.json({ error: 'Failed to update settings' }, { status: 400 });
  }
}
