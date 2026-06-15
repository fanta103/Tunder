# 🚀 Thunder 3D - Upload d'Images et Vidéos

## Ce qui a été ajouté

- ✅ Upload d'images depuis votre PC via Cloudinary
- ✅ Upload de vidéos depuis votre PC
- ✅ Boutons "Upload" dans le dashboard admin
- ✅ Lecteur vidéo dans la fiche produit
- ✅ Aperçu des images uploadées
- ✅ Détection automatique du type (image/vidéo)

## Configuration Railway (OBLIGATOIRE)

Ajoutez ces 3 variables dans votre projet Railway :

1. Allez sur https://railway.app
2. Sélectionnez votre projet thunder007
3. Cliquez sur l'onglet "Variables"
4. Ajoutez :

```
CLOUDINARY_CLOUD_NAME = dlphlsof9
CLOUDINARY_API_KEY    = <YOUR_CLOUDINARY_API_KEY>
CLOUDINARY_API_SECRET = <YOUR_CLOUDINARY_API_SECRET>
```

5. Cliquez sur "Deploy" pour redéployer

## Comment pousser le code sur GitHub

### Méthode rapide (recommandée)

Sur votre PC local, dans le terminal :

```bash
cd votre-dossier/malek
git pull origin main

# Remplacer les fichiers modifiés
# (copiez les fichiers depuis thunder3d-upload-files/ vers votre repo)

npm install cloudinary

git add -A
git commit -m "feat: Add Cloudinary image/video upload from PC"
git push origin main
```

Railway redéploiera automatiquement !

## Comment utiliser

1. Ouvrez votre site https://thunder007.up.railway.app/
2. Cliquez sur l'icône ⚙️ (Administration)
3. Entrez la clé : Thunder3D2024!
4. Dans l'onglet "Produits", cliquez sur "Ajouter" ou modifiez un produit
5. À côté du champ "Image principale", cliquez sur **Upload**
6. Choisissez une image ou vidéo depuis votre PC
7. L'image/vidéo est uploadée sur Cloudinary et l'URL est remplie automatiquement !

## Pour les médias supplémentaires

1. Dans la section "Médias" du formulaire produit
2. Cliquez sur "Ajouter"
3. Choisissez le type : Image ou Vidéo
4. Cliquez sur le bouton 🖼️ (image) ou 🎬 (vidéo) pour uploader
5. Ou collez une URL directement

