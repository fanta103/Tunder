import { NextResponse } from 'next/server';

/**
 * GET /api/upload
 * ----------------
 * Returns the PUBLIC Cloudinary configuration the admin UI needs in
 * order to perform unsigned uploads directly from the browser.
 *
 * Response (200):
 *   { "cloudName": "dlphlsof9", "uploadPreset": "thunder3d_unsigned" }
 *
 * This route is read-only and safe to expose publicly:
 *   - cloudName is already exposed via NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME
 *   - the upload preset is "unsigned" by design (browser-side upload)
 *
 * If env vars are missing, returns 200 with empty strings so the
 * client receives valid JSON (and can surface a clear error) instead
 * of an HTML 404 page that silently breaks .json() parsing.
 */
export async function GET() {
  const cloudName =
    process.env.CLOUDINARY_CLOUD_NAME ??
    process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ??
    '';
  const uploadPreset = process.env.CLOUDINARY_UPLOAD_PRESET ?? '';

  if (!cloudName || !uploadPreset) {
    console.warn(
      '[/api/upload] Missing env vars:',
      `CLOUDINARY_CLOUD_NAME=${cloudName ? 'OK' : 'MISSING'}`,
      `CLOUDINARY_UPLOAD_PRESET=${uploadPreset ? 'OK' : 'MISSING'}`
    );
  }

  return NextResponse.json(
    { cloudName, uploadPreset },
    {
      headers: {
        'Cache-Control': 'no-store, max-age=0',
      },
    }
  );
}
