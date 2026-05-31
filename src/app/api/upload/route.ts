import { NextRequest, NextResponse } from 'next/server';

const CLOUDINARY_CONFIGURED =
  !!process.env.CLOUDINARY_CLOUD_NAME &&
  !!process.env.CLOUDINARY_API_KEY &&
  !!process.env.CLOUDINARY_API_SECRET;

async function uploadToCloudinary(dataUri: string, folder: string, resourceType: string) {
  const cloudinary = await import('cloudinary');
  const v2 = cloudinary.v2;
  v2.config({
    cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
    api_key: process.env.CLOUDINARY_API_KEY,
    api_secret: process.env.CLOUDINARY_API_SECRET,
  });

  const result = await v2.uploader.upload(dataUri, {
    folder: `thunder3d/${folder}`,
    resource_type: 'auto',
    transformation: folder === 'products' ? [
      { quality: 'auto', fetch_format: 'auto' },
    ] : undefined,
  });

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
        const result = await uploadToCloudinary(dataUri, folder, 'auto');
        return NextResponse.json(result);
      } catch (cloudinaryError: any) {
        console.error('Cloudinary upload failed, using data URI fallback:', cloudinaryError.message);
        // Fall through to data URI
      }
    }

    // Fallback: return the data URI as the URL
    // This works for small images but is not ideal for production
    // Warning: data URIs stored in DB can be very large
    if (buffer.length > 500 * 1024) {
      return NextResponse.json(
        { error: 'Fichier trop volumineux pour le stockage local (max 500KB). Configurez Cloudinary pour des fichiers plus grands.' },
        { status: 400 }
      );
    }

    console.warn('⚠️ Using data URI fallback for upload. Configure Cloudinary for production use.');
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

    const cloudinary = await import('cloudinary');
    const v2 = cloudinary.v2;
    v2.config({
      cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
      api_key: process.env.CLOUDINARY_API_KEY,
      api_secret: process.env.CLOUDINARY_API_SECRET,
    });

    const result = await v2.uploader.destroy(publicId);
    return NextResponse.json({ result: result.result });
  } catch (error: any) {
    console.error('Delete error:', error);
    return NextResponse.json(
      { error: 'Erreur lors de la suppression', details: error.message },
      { status: 500 }
    );
  }
}
