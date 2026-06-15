import { NextResponse } from 'next/server';

// GET /api/upload — Return Cloudinary upload config for client-side uploads
// The upload preset must be an UNSIGNED preset configured in Cloudinary settings
export async function GET() {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || 'dlphlsof9';
  const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET || '';

  if (!uploadPreset) {
    return NextResponse.json(
      { error: 'Upload preset not configured. Set CLOUDINARY_UPLOAD_PRESET env var.' },
      { status: 500 }
    );
  }

  return NextResponse.json({ cloudName, uploadPreset });
}
