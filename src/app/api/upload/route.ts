import { NextRequest, NextResponse } from 'next/server';
import { isAdminAuthenticated } from '@/lib/session';

// Cloudinary cloud name: support both the existing NEXT_PUBLIC_ var and a server-only var
function getCloudName(): string | undefined {
  return process.env.CLOUDINARY_CLOUD_NAME || process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
}

const UPLOAD_PRESET = 'thunder3d_unsigned';

// GET /api/upload — Returns Cloudinary configuration for client-side direct upload
// REQUIRES admin auth — unsigned upload credentials must not be public
export async function GET(request: NextRequest) {
  // Admin authentication required
  const adminSecret = process.env.ADMIN_SECRET || '';
  const authHeader = request.headers.get('authorization');
  const cookieToken = request.cookies.get('stock_token')?.value;

  if (!isAdminAuthenticated(authHeader, cookieToken, adminSecret)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const cloudName = getCloudName();

  if (!cloudName) {
    return NextResponse.json(
      { error: 'Cloudinary cloud name is not configured' },
      { status: 500 }
    );
  }

  return NextResponse.json({
    cloudName,
    uploadPreset: UPLOAD_PRESET,
  });
}

// POST /api/upload — Server-side upload to Cloudinary (fallback / for server use)
export async function POST(request: NextRequest) {
  try {
    const cloudName = getCloudName();
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (!cloudName) {
      return NextResponse.json(
        { error: 'Cloudinary cloud name is not configured' },
        { status: 500 }
      );
    }

    // Admin authentication (supports session tokens and raw secret)
    const adminSecret = process.env.ADMIN_SECRET || '';
    const authHeader = request.headers.get('authorization');
    const cookieToken = request.cookies.get('stock_token')?.value;

    if (!isAdminAuthenticated(authHeader, cookieToken, adminSecret)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const folder = (formData.get('folder') as string) || 'thunder3d/products';

    if (!file) {
      return NextResponse.json({ error: 'No file provided' }, { status: 400 });
    }

    const isVideo = file.type.startsWith('video/');
    const resourceType = isVideo ? 'video' : 'image';

    // Upload to Cloudinary using unsigned upload preset (server-side proxy)
    const cloudinaryForm = new FormData();
    cloudinaryForm.append('file', file);
    cloudinaryForm.append('upload_preset', UPLOAD_PRESET);
    cloudinaryForm.append('folder', folder);

    const cloudinaryUrl = `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`;
    const cloudinaryRes = await fetch(cloudinaryUrl, {
      method: 'POST',
      body: cloudinaryForm,
    });

    if (!cloudinaryRes.ok) {
      const errData = await cloudinaryRes.json().catch(() => ({}));
      return NextResponse.json(
        { error: errData?.error?.message || 'Cloudinary upload failed' },
        { status: 502 }
      );
    }

    const result = await cloudinaryRes.json();
    return NextResponse.json({
      url: result.secure_url,
      publicId: result.public_id,
      width: result.width,
      height: result.height,
      format: result.format,
      resourceType: result.resource_type,
    });
  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json({ error: 'Upload failed' }, { status: 500 });
  }
}

// DELETE /api/upload — Delete a file from Cloudinary by publicId
export async function DELETE(request: NextRequest) {
  try {
    const cloudName = getCloudName();
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (!cloudName || !apiKey || !apiSecret) {
      return NextResponse.json(
        { error: 'Cloudinary credentials not configured for delete operations' },
        { status: 500 }
      );
    }

    // Admin authentication (supports session tokens and raw secret)
    const adminSecret = process.env.ADMIN_SECRET || '';
    const authHeader = request.headers.get('authorization');
    const cookieToken = request.cookies.get('stock_token')?.value;

    if (!isAdminAuthenticated(authHeader, cookieToken, adminSecret)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { publicId, resourceType = 'image' } = await request.json();

    if (!publicId) {
      return NextResponse.json({ error: 'publicId is required' }, { status: 400 });
    }

    // Generate Cloudinary signature
    const timestamp = Math.floor(Date.now() / 1000);
    const crypto = await import('crypto');
    const signatureStr = `public_id=${publicId}&timestamp=${timestamp}${apiSecret}`;
    const signature = crypto.createHash('sha1').update(signatureStr).digest('hex');

    const deleteForm = new FormData();
    deleteForm.append('public_id', publicId);
    deleteForm.append('timestamp', timestamp.toString());
    deleteForm.append('api_key', apiKey);
    deleteForm.append('signature', signature);

    const deleteUrl = `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/destroy`;
    const deleteRes = await fetch(deleteUrl, {
      method: 'POST',
      body: deleteForm,
    });

    if (!deleteRes.ok) {
      const errData = await deleteRes.json().catch(() => ({}));
      return NextResponse.json(
        { error: errData?.error?.message || 'Cloudinary delete failed' },
        { status: 502 }
      );
    }

    const result = await deleteRes.json();
    return NextResponse.json({ result: result.result });
  } catch (error) {
    console.error('Delete error:', error);
    return NextResponse.json({ error: 'Delete failed' }, { status: 500 });
  }
}
