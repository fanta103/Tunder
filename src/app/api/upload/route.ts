import { NextResponse } from 'next/server';

// GET /api/upload — Return Cloudinary upload config for client-side unsigned uploads
export async function GET() {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || 'dlphlsof9';
  const uploadPreset = 'thunder3d_unsigned';

  return NextResponse.json({ cloudName, uploadPreset });
}
