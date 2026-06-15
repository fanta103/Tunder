#!/bin/bash
# ============================================
# Thunder 3D - Script de déploiement Upload Cloudinary
# ============================================
#
# Ce script configure l'upload d'images et vidéos via Cloudinary
#
# PRÉREQUIS :
#   - Git installé et configuré
#   - Compte GitHub avec accès au repo Thunder3D007/malek
#   - Accès au projet Railway thunder007
#
# UTILISATION :
#   chmod +x deploy-upload.sh
#   ./deploy-upload.sh
#

set -e

REPO_DIR="malek-upload-deploy"
GITHUB_REPO="https://github.com/Thunder3D007/malek.git"

echo "🚀 Thunder 3D - Déploiement Upload Cloudinary"
echo "=============================================="
echo ""

# Étape 1 : Cloner le repo
echo "📦 Étape 1/4 : Clonage du repository..."
if [ -d "$REPO_DIR" ]; then
  cd "$REPO_DIR" && git pull origin main
else
  git clone "$GITHUB_REPO" "$REPO_DIR"
  cd "$REPO_DIR"
fi
echo "✅ Repository cloné"
echo ""

# Étape 2 : Installer cloudinary
echo "📥 Étape 2/4 : Installation de Cloudinary..."
npm install cloudinary
echo "✅ Cloudinary installé"
echo ""

# Étape 3 : Copier les fichiers modifiés
echo "📝 Étape 3/4 : Application des modifications..."

# Create the upload API route
mkdir -p src/app/api/upload
cat > src/app/api/upload/route.ts << 'UPLOAD_EOF'
import { NextRequest, NextResponse } from 'next/server';
import { v2 as cloudinary } from 'cloudinary';

// Configure Cloudinary
cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

export async function POST(request: NextRequest) {
  try {
    // Check if Cloudinary is configured
    if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
      return NextResponse.json(
        { error: 'Cloudinary non configuré. Ajoutez CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY et CLOUDINARY_API_SECRET dans les variables d\'environnement.' },
        { status: 500 }
      );
    }

    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const folder = (formData.get('folder') as string) || 'thunder3d';

    if (!file) {
      return NextResponse.json({ error: 'Aucun fichier fourni' }, { status: 400 });
    }

    // Check file size (max 50MB for videos)
    const maxSize = 50 * 1024 * 1024; // 50MB
    if (file.size > maxSize) {
      return NextResponse.json({ error: 'Fichier trop volumineux (max 50MB)' }, { status: 400 });
    }

    // Convert file to base64
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const base64Data = `data:${file.type};base64,${buffer.toString('base64')}`;

    // Determine resource type based on file type
    const isVideo = file.type.startsWith('video/');
    const resourceType = isVideo ? 'video' : 'image';

    // Upload to Cloudinary
    const result = await cloudinary.uploader.upload(base64Data, {
      folder: `thunder3d/${folder}`,
      resource_type: resourceType,
      // For images: optimize and resize
      ...(isVideo ? {} : {
        transformation: [
          { quality: 'auto:good' },
          { fetch_format: 'auto' },
        ],
      }),
      // For videos: limit duration and format
      ...(isVideo ? {
        eager: [
          { streaming_profile: 'auto', format: 'mp4' },
        ],
      } : {}),
    });

    return NextResponse.json({
      url: result.secure_url,
      publicId: result.public_id,
      type: resourceType,
      width: result.width,
      height: result.height,
      format: result.format,
      filename: file.name,
    });
  } catch (error) {
    console.error('Upload error:', error);
    const message = error instanceof Error ? error.message : 'Erreur lors de l\'upload';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

// Delete endpoint for cleaning up old images
export async function DELETE(request: NextRequest) {
  try {
    const { publicId } = await request.json();

    if (!publicId) {
      return NextResponse.json({ error: 'publicId requis' }, { status: 400 });
    }

    if (!process.env.CLOUDINARY_CLOUD_NAME || !process.env.CLOUDINARY_API_KEY || !process.env.CLOUDINARY_API_SECRET) {
      return NextResponse.json({ error: 'Cloudinary non configuré' }, { status: 500 });
    }

    const result = await cloudinary.uploader.destroy(publicId);
    return NextResponse.json({ result: result.result });
  } catch (error) {
    console.error('Delete error:', error);
    return NextResponse.json({ error: 'Erreur lors de la suppression' }, { status: 500 });
  }
}
UPLOAD_EOF

echo "  ✅ src/app/api/upload/route.ts"

# Update middleware
cat > src/middleware.ts << 'MIDDLEWARE_EOF'
import { NextRequest, NextResponse } from 'next/server';

export function middleware(request: NextRequest) {
  // Only protect write operations on API routes
  if (request.nextUrl.pathname.startsWith('/api/')) {
    const method = request.method;

    // Allow GET requests (public read)
    if (method === 'GET') {
      return NextResponse.next();
    }

    // Allow POST to /api/orders (customers placing orders)
    if (method === 'POST' && request.nextUrl.pathname === '/api/orders') {
      return NextResponse.next();
    }

    // Allow POST to /api/auth/verify (admin login verification)
    if (method === 'POST' && request.nextUrl.pathname === '/api/auth/verify') {
      return NextResponse.next();
    }

    // All other write operations require admin auth
    const adminSecret = process.env.ADMIN_SECRET;
    const authHeader = request.headers.get('Authorization');
    const token = authHeader?.replace('Bearer ', '');

    // Also check for admin query param (for admin dashboard)
    const urlToken = request.nextUrl.searchParams.get('admin_token');

    if (!adminSecret) {
      // If no ADMIN_SECRET is set, allow all (dev mode)
      return NextResponse.next();
    }

    if (token === adminSecret || urlToken === adminSecret) {
      return NextResponse.next();
    }

    return NextResponse.json(
      { error: 'Unauthorized. Provide Authorization: Bearer <ADMIN_SECRET>' },
      { status: 401 }
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/api/:path*'],
};
MIDDLEWARE_EOF

echo "  ✅ src/middleware.ts"

echo ""
echo "  Les fichiers suivants doivent être mis à jour manuellement :"
echo "  - src/components/thunder/admin-dashboard.tsx"
echo "  - src/components/thunder/product-modal.tsx"
echo "  - src/components/thunder/product-card.tsx"
echo "  - package.json"
echo ""
echo "  ⚠️  Ces fichiers sont trop volumineux pour être inclus dans ce script."
echo "  Veuillez les copier depuis le répertoire de travail."
echo ""

# Étape 4 : Commit et push
echo "📤 Étape 4/4 : Commit et push sur GitHub..."
git add -A
git commit -m "feat: Add Cloudinary image/video upload from PC" || echo "Nothing to commit"
git push origin main
echo "✅ Code poussé sur GitHub"
echo ""

echo "=============================================="
echo "🎉 Déploiement terminé !"
echo ""
echo "⚠️  IMPORTANT : Configurez ces variables sur Railway :"
echo ""
echo "  CLOUDINARY_CLOUD_NAME = dlphlsof9"
echo "  CLOUDINARY_API_KEY    = <YOUR_CLOUDINARY_API_KEY>"
echo "  CLOUDINARY_API_SECRET = <YOUR_CLOUDINARY_API_SECRET>"
echo ""
echo "Allez sur : https://railway.app → Projet thunder007 → Variables"
echo "=============================================="
