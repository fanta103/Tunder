import { NextRequest, NextResponse } from 'next/server';

// Cloudinary config
const CLOUD_NAME = process.env.CLOUDINARY_CLOUD_NAME || 'dlphlsof9';
const UPLOAD_PRESET = process.env.CLOUDINARY_UPLOAD_PRESET || 'thunder3d_unsigned';

// Max file size: 50MB (for videos)
const MAX_FILE_SIZE = 50 * 1024 * 1024;

// Allowed MIME types
const ALLOWED_IMAGE_TYPES = [
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
  'image/svg+xml',
];

const ALLOWED_VIDEO_TYPES = [
  'video/mp4',
  'video/webm',
  'video/quicktime',
  'video/x-msvideo',
];

const ALLOWED_TYPES = [...ALLOWED_IMAGE_TYPES, ...ALLOWED_VIDEO_TYPES];

export async function POST(request: NextRequest) {
  try {
    // Admin authentication
    const adminSecret = process.env.ADMIN_SECRET;
    const authHeader = request.headers.get('Authorization');
    const token = authHeader?.replace('Bearer ', '');

    if (!adminSecret || token !== adminSecret) {
      return NextResponse.json({ error: 'Non autorisé' }, { status: 401 });
    }

    // Parse form data
    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const folder = (formData.get('folder') as string) || 'products';

    if (!file) {
      return NextResponse.json({ error: 'Aucun fichier fourni' }, { status: 400 });
    }

    // Validate file size
    if (file.size > MAX_FILE_SIZE) {
      return NextResponse.json(
        { error: `Fichier trop volumineux. Maximum: ${MAX_FILE_SIZE / 1024 / 1024}MB` },
        { status: 400 }
      );
    }

    // Validate file type
    if (!ALLOWED_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: `Type de fichier non supporté: ${file.type}. Formats acceptés: JPEG, PNG, WebP, GIF, SVG, MP4, WebM, MOV, AVI` },
        { status: 400 }
      );
    }

    // Determine resource type for Cloudinary
    const isVideo = file.type.startsWith('video/');
    const resourceType = isVideo ? 'video' : 'image';

    // If Cloudinary API credentials are available, use signed upload (more secure)
    if (process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET) {
      const cloudinaryModule = await import('cloudinary');
      const cloudinary = cloudinaryModule.v2;
      cloudinary.config({
        cloud_name: CLOUD_NAME,
        api_key: process.env.CLOUDINARY_API_KEY,
        api_secret: process.env.CLOUDINARY_API_SECRET,
        secure: true,
      });

      const bytes = await file.arrayBuffer();
      const buffer = Buffer.from(bytes);
      const base64Data = `data:${file.type};base64,${buffer.toString('base64')}`;

      const result = await cloudinary.uploader.upload(base64Data, {
        folder: `thunder3d/${folder}`,
        resource_type: resourceType,
        ...(isVideo ? {} : { quality: 'auto:good', fetch_format: 'auto' }),
        use_filename: true,
        unique_filename: true,
      });

      return NextResponse.json({ url: result.secure_url }, { status: 200 });
    }

    // Fallback: unsigned upload via Cloudinary REST API
    const cloudinaryUrl = `https://api.cloudinary.com/v1_1/${CLOUD_NAME}/${resourceType}/upload`;

    const cloudinaryForm = new FormData();
    cloudinaryForm.append('file', file);
    cloudinaryForm.append('upload_preset', UPLOAD_PRESET);
    cloudinaryForm.append('folder', `thunder3d/${folder}`);

    const cloudinaryRes = await fetch(cloudinaryUrl, {
      method: 'POST',
      body: cloudinaryForm,
    });

    if (!cloudinaryRes.ok) {
      const errData = await cloudinaryRes.json().catch(() => ({}));
      console.error('Cloudinary upload error:', errData);

      const errMsg = errData?.error?.message || cloudinaryRes.statusText;
      return NextResponse.json(
        { error: `Cloudinary: ${errMsg}` },
        { status: 500 }
      );
    }

    const result = await cloudinaryRes.json();
    return NextResponse.json({ url: result.secure_url }, { status: 200 });
  } catch (error: unknown) {
    console.error('Upload error:', error);
    const message = error instanceof Error ? error.message : 'Erreur lors de l\'upload';
    return NextResponse.json(
      { error: `Échec de l'upload: ${message}` },
      { status: 500 }
    );
  }
}

// GET: return upload config for client-side direct upload
export async function GET() {
  // Only expose the cloud name and preset (safe for client-side)
  // Keep API keys secret
  return NextResponse.json({
    cloudName: CLOUD_NAME,
    uploadPreset: UPLOAD_PRESET,
    hasServerUpload: !!(process.env.CLOUDINARY_API_KEY && process.env.CLOUDINARY_API_SECRET),
  });
}
