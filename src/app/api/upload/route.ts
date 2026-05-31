import { NextRequest, NextResponse } from 'next/server';

// Cloudinary config - use env vars first, fallback to direct config
const CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME || 'dlphlsof9';
const API_KEY = process.env.CLOUDINARY_API_KEY || '384987474946662';
const API_SECRET = process.env.CLOUDINARY_API_SECRET || 'C0Rs93GXhp6Fr5kS3kRVM5tcKZU';

const CLOUDINARY_CONFIGURED = !!CLOUD_NAME && !!API_KEY && !!API_SECRET;

async function uploadToCloudinary(dataUri: string, folder: string) {
  // Use Cloudinary REST API directly (no SDK needed)
  const crypto = await import('crypto');
  const timestamp = Math.floor(Date.now() / 1000);

  // Generate signature
  const paramsToSign: Record<string, string> = {
    folder: `thunder3d/${folder}`,
    timestamp: timestamp.toString(),
  };

  if (folder === 'products') {
    paramsToSign.quality = 'auto';
    paramsToSign.fetch_format = 'auto';
  }

  const signatureStr = Object.keys(paramsToSign)
    .sort()
    .map(key => `${key}=${paramsToSign[key]}`)
    .join('&') + API_SECRET;

  const signature = crypto.createHash('sha1').update(signatureStr).digest('hex');

  // Build form data for Cloudinary
  const formData = new URLSearchParams();
  formData.append('file', dataUri);
  formData.append('folder', `thunder3d/${folder}`);
  formData.append('timestamp', timestamp.toString());
  formData.append('api_key', API_KEY);
  formData.append('signature', signature);
  formData.append('resource_type', 'auto');

  if (folder === 'products') {
    formData.append('quality', 'auto');
    formData.append('fetch_format', 'auto');
  }

  const response = await fetch(
    `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/auto/upload`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: formData.toString(),
    }
  );

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`Cloudinary upload failed: ${response.status} ${errorText}`);
  }

  const result = await response.json();

  return {
    url: result.secure_url,
    publicId: result.public_id,
    width: result.width,
    height: result.height,
    format: result.format,
    resourceType: result.resource_type,
  };
}

export async function POST(request: NextRequest) {
  try {
    // Verify admin auth
    const adminSecret = process.env.ADMIN_SECRET;
    const authHeader = request.headers.get('Authorization');
    const token = authHeader?.replace('Bearer ', '');

    if (adminSecret && token !== adminSecret) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }

    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const folder = (formData.get('folder') as string) || 'products';

    if (!file) {
      return NextResponse.json({ error: 'Aucun fichier fourni' }, { status: 400 });
    }

    // Convert file to base64
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const base64 = buffer.toString('base64');
    const mimeType = file.type || 'image/jpeg';
    const dataUri = `data:${mimeType};base64,${base64}`;

    // Try Cloudinary first, fallback to data URI
    if (CLOUDINARY_CONFIGURED) {
      try {
        const result = await uploadToCloudinary(dataUri, folder);
        return NextResponse.json(result);
      } catch (cloudinaryError: any) {
        console.error('Cloudinary upload failed, using data URI fallback:', cloudinaryError.message);
        // Fall through to data URI
      }
    }

    // Fallback: return the data URI as the URL
    if (buffer.length > 500 * 1024) {
      return NextResponse.json(
        { error: 'Fichier trop volumineux pour le stockage local (max 500KB). Configurez Cloudinary pour des fichiers plus grands.' },
        { status: 400 }
      );
    }

    console.warn('Using data URI fallback for upload. Configure Cloudinary for production use.');
    return NextResponse.json({
      url: dataUri,
      publicId: '',
      width: 0,
      height: 0,
      format: mimeType.split('/')[1] || 'jpeg',
      resourceType: mimeType.startsWith('video/') ? 'video' : 'image',
    });
  } catch (error: any) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de l\'upload', details: error.message },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    // Verify admin auth
    const adminSecret = process.env.ADMIN_SECRET;
    const authHeader = request.headers.get('Authorization');
    const token = authHeader?.replace('Bearer ', '');

    if (adminSecret && token !== adminSecret) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }

    const { publicId } = await request.json();

    if (!publicId) {
      return NextResponse.json({ error: 'Public ID requis' }, { status: 400 });
    }

    if (!CLOUDINARY_CONFIGURED) {
      return NextResponse.json({ result: 'ok (no Cloudinary)' });
    }

    // Use Cloudinary REST API directly for delete
    const crypto = await import('crypto');
    const timestamp = Math.floor(Date.now() / 1000);
    const signatureStr = `public_id=${publicId}&timestamp=${timestamp}${API_SECRET}`;
    const signature = crypto.createHash('sha1').update(signatureStr).digest('hex');

    const formData = new URLSearchParams();
    formData.append('public_id', publicId);
    formData.append('timestamp', timestamp.toString());
    formData.append('api_key', API_KEY);
    formData.append('signature', signature);

    const response = await fetch(
      `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/image/destroy`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: formData.toString(),
      }
    );

    const result = await response.json();
    return NextResponse.json({ result: result.result });
  } catch (error: any) {
    console.error('Delete error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la suppression', details: error.message },
      { status: 500 }
    );
  }
}
