#!/bin/bash
# ============================================================
# Thunder 3D — Deployment Script
# ============================================================
# This script pushes your code to GitHub and deploys to Vercel
# ============================================================

set -e

echo "🚀 Thunder 3D — Deployment Script"
echo "=================================="

# ---- CONFIG ----
GITHUB_REPO="https://github.com/Thunder3D007/malek.git"
NEON_DB_URL="postgresql://neondb_owner:npg_QLC8xPFRGT9O@ep-hidden-butterfly-ab4sd7vo.eu-west-2.aws.neon.tech/neondb?sslmode=require"

# ---- STEP 1: Check prerequisites ----
echo ""
echo "📋 Step 1: Checking prerequisites..."

if ! command -v git &> /dev/null; then
    echo "❌ Git is not installed. Please install it first."
    exit 1
fi
echo "✅ Git found"

if ! command -v node &> /dev/null; then
    echo "❌ Node.js is not installed. Please install it first."
    exit 1
fi
echo "✅ Node.js found"

# ---- STEP 2: Initialize git and push to GitHub ----
echo ""
echo "📦 Step 2: Pushing to GitHub..."

# Check if already a git repo
if [ ! -d .git ]; then
    git init
    git branch -M main
fi

# Add remote if not exists
if ! git remote | grep -q origin; then
    git remote add origin $GITHUB_REPO
else
    git remote set-url origin $GITHUB_REPO
fi

# Stage all files
git add -A

# Commit
git add -A
git commit -m "feat: Thunder 3D production deployment" || echo "No new changes to commit"

# Push
echo ""
echo "🔑 You may be prompted for GitHub credentials."
echo "   If you have 2FA enabled, use a Personal Access Token (PAT) as your password."
echo "   Create one at: https://github.com/settings/tokens"
echo ""
git push -u origin main --force

echo "✅ Code pushed to GitHub!"

# ---- STEP 3: Deploy to Vercel ----
echo ""
echo "🌐 Step 3: Deploying to Vercel..."
echo ""
echo "There are two ways to deploy:"
echo ""
echo "OPTION A — Vercel Dashboard (Recommended):"
echo "  1. Go to https://vercel.com/new"
echo "  2. Import the GitHub repo: Thunder3D007/malek"
echo "  3. Set these Environment Variables:"
echo "     DATABASE_URL = $NEON_DB_URL"
echo "     ADMIN_SECRET = <generate one with: openssl rand -hex 32>"
echo "  4. Click Deploy!"
echo ""
echo "OPTION B — Vercel CLI:"
echo "  1. Run: npx vercel login"
echo "  2. Run: npx vercel --prod -e DATABASE_URL=\"$NEON_DB_URL\""
echo ""

echo "🎉 Deployment setup complete!"
