import { NextRequest, NextResponse } from 'next/server';

export async function POST(request: NextRequest) {
  try {
    // Check Cloudinary configuration
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (!cloudName || !apiKey || !apiSecret) {
      return NextResponse.json(
        { error: 'Cloudinary non configuré. Vérifiez les variables d\'environnement.' },
        { status: 500 }
      );
    }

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

    // Validate file size (max 50MB)
    const maxSize = 50 * 1024 * 1024;
    if (file.size > maxSize) {
      return NextResponse.json({ error: 'Fichier trop volumineux (max 50MB)' }, { status: 400 });
    }

    // Determine resource type
    const isVideo = file.type.startsWith('video/');
    const resourceType = isVideo ? 'video' : 'image';

    // Convert file to base64
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const base64 = buffer.toString('base64');
    const dataUri = `data:${file.type};base64,${base64}`;

    // Build timestamp and signature for Cloudinary unsigned upload
    const timestamp = Math.floor(Date.now() / 1000).toString();

    // Create signature string
    const crypto = await import('crypto');
    const signatureStr = `folder=thunder3d/${folder}&timestamp=${timestamp}${apiSecret}`;
    const signature = crypto.createHash('sha1').update(signatureStr).digest('hex');

    // Upload to Cloudinary via REST API
    const uploadUrl = `https://api.cloudinary.com/v1_1/${cloudName}/${resourceType}/upload`;

    const uploadFormData = new FormData();
    uploadFormData.append('file', dataUri);
    uploadFormData.append('folder', `thunder3d/${folder}`);
    uploadFormData.append('api_key', apiKey);
    uploadFormData.append('timestamp', timestamp);
    uploadFormData.append('signature', signature);

    // Image optimizations
    if (!isVideo) {
      uploadFormData.append('quality', 'auto:good');
      uploadFormData.append('fetch_format', 'auto');
    }

    const uploadResponse = await fetch(uploadUrl, {
      method: 'POST',
      body: uploadFormData,
    });

    if (!uploadResponse.ok) {
      const errorData = await uploadResponse.json().catch(() => ({}));
      console.error('Cloudinary upload error:', errorData);
      throw new Error((errorData as any).error?.message || 'Erreur Cloudinary');
    }

    const result = await uploadResponse.json();

    return NextResponse.json({
      url: result.secure_url,
      publicId: result.public_id,
      type: resourceType,
      width: result.width,
      height: result.height,
      format: result.format,
      filename: file.name,
    });
  } catch (error: any) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { error: error.message || 'Erreur lors de l\'upload' },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { publicId } = await request.json();

    if (!publicId) {
      return NextResponse.json({ error: 'publicId requis' }, { status: 400 });
    }

    // Verify admin auth
    const adminSecret = process.env.ADMIN_SECRET;
    const authHeader = request.headers.get('Authorization');
    const token = authHeader?.replace('Bearer ', '');

    if (adminSecret && token !== adminSecret) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }

    const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
    const apiKey = process.env.CLOUDINARY_API_KEY;
    const apiSecret = process.env.CLOUDINARY_API_SECRET;

    if (!cloudName || !apiKey || !apiSecret) {
      return NextResponse.json({ error: 'Cloudinary non configuré' }, { status: 500 });
    }

    // Create signature for destroy
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const crypto = await import('crypto');
    const signatureStr = `public_id=${publicId}&timestamp=${timestamp}${apiSecret}`;
    const signature = crypto.createHash('sha1').update(signatureStr).digest('hex');

    const destroyUrl = `https://api.cloudinary.com/v1_1/${cloudName}/image/destroy`;
    const destroyFormData = new FormData();
    destroyFormData.append('public_id', publicId);
    destroyFormData.append('api_key', apiKey);
    destroyFormData.append('timestamp', timestamp);
    destroyFormData.append('signature', signature);

    const destroyResponse = await fetch(destroyUrl, {
      method: 'POST',
      body: destroyFormData,
    });

    const result = await destroyResponse.json();
    return NextResponse.json({ result: result.result });
  } catch (error: any) {
    console.error('Delete error:', error);
    return NextResponse.json(
      { error: error.message || 'Erreur lors de la suppression' },
      { status: 500 }
    );
  }
}
