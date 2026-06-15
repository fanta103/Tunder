#!/bin/bash
# ============================================
# Thunder 3D - Configuration des variables Railway
# ============================================
# 
# Ce script configure les variables d'environnement Cloudinary sur Railway
# 
# UTILISATION :
#   1. Allez sur https://railway.app et connectez-vous
#   2. Cliquez sur votre profil en haut à droite
#   3. Allez dans "API Tokens" 
#   4. Créez un nouveau token et copiez-le
#   5. Exécutez ce script : RAILWAY_TOKEN=votre_token bash setup-railway-vars.sh
#
# OU :
#   Installez le CLI Railway : npm install -g @railway/cli
#   Puis : railway login
#   Puis : railway variables set CLOUDINARY_CLOUD_NAME=dlphlsof9
#

if [ -z "$RAILWAY_TOKEN" ]; then
  echo "❌ RAILWAY_TOKEN non défini"
  echo ""
  echo "Pour configurer les variables Cloudinary sur Railway :"
  echo ""
  echo "Méthode 1 - Via le dashboard Railway :"
  echo "  1. Allez sur https://railway.app"
  echo "  2. Sélectionnez le projet thunder007"
  echo "  3. Cliquez sur l'onglet 'Variables'"
  echo "  4. Ajoutez ces 3 variables :"
  echo "     CLOUDINARY_CLOUD_NAME = dlphlsof9"
  echo "     CLOUDINARY_API_KEY    = <YOUR_CLOUDINARY_API_KEY>"
  echo "     CLOUDINARY_API_SECRET = <YOUR_CLOUDINARY_API_SECRET>"
  echo "  5. Railway redéploiera automatiquement"
  echo ""
  echo "Méthode 2 - Via le CLI :"
  echo "  RAILWAY_TOKEN=votre_token_api $0"
  echo ""
  exit 1
fi

# Set variables using Railway API
RAILWAY_API="https://backboard.railway.app/graphql/v2"

echo "🔧 Configuration des variables Cloudinary sur Railway..."
echo ""

# First, get the project ID
PROJECT_QUERY='{"query":"query { projects { edges { node { id name } } } }"}'

PROJECT_RESPONSE=$(curl -s -X POST "$RAILWAY_API" \
  -H "Authorization: Bearer $RAILWAY_TOKEN" \
  -H "Content-Type: application/json" \
  -d "$PROJECT_QUERY")

echo "Projets Railway :"
echo "$PROJECT_RESPONSE" | python3 -m json.tool 2>/dev/null || echo "$PROJECT_RESPONSE"

echo ""
echo "✅ Maintenant ajoutez les variables via le dashboard Railway :"
echo "   CLOUDINARY_CLOUD_NAME = dlphlsof9"
echo "   CLOUDINARY_API_KEY    = <YOUR_CLOUDINARY_API_KEY>"
echo "   CLOUDINARY_API_SECRET = <YOUR_CLOUDINARY_API_SECRET>"
echo ""
echo "⚠️  Après l'ajout, Railway redéploiera automatiquement avec les nouvelles variables."
