import { NextRequest, NextResponse } from 'next/server';
import { v2 as cloudinary } from 'cloudinary';

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME || 'dlphlsof9',
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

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

    // Verify Cloudinary credentials
    if (!process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
      console.error('Missing Cloudinary credentials: CLOUDINARY_API_KEY and/or CLOUDINARY_API_SECRET');
      return NextResponse.json(
        { error: 'Configuration Cloudinary manquante. Vérifiez les variables d\'environnement.' },
        { status: 500 }
      );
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

    // Convert file to base64 for Cloudinary upload
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const base64Data = `data:${file.type};base64,${buffer.toString('base64')}`;

    // Upload to Cloudinary
    const result = await cloudinary.uploader.upload(base64Data, {
      folder: `thunder3d/${folder}`,
      resource_type: resourceType,
      // For images: auto-optimize
      ...(isVideo
        ? {}
        : {
            quality: 'auto:good',
            fetch_format: 'auto',
          }),
      // Overwrite: false by default, use public_id to avoid duplicates
      use_filename: true,
      unique_filename: true,
    });

    return NextResponse.json({ url: result.secure_url }, { status: 200 });
  } catch (error: unknown) {
    console.error('Upload error:', error);

    // Provide a helpful error message
    const message =
      error instanceof Error ? error.message : 'Erreur lors de l\'upload';

    return NextResponse.json(
      { error: `Échec de l'upload: ${message}` },
      { status: 500 }
    );
  }
}
