/**
 * Sanity CMS Schema Definitions
 * =============================
 * These schemas are ready for when you want to migrate from Prisma/SQLite to Sanity CMS.
 *
 * To use these:
 * 1. Install Sanity: `bun add next-sanity @sanity/client @sanity/image-url`
 * 2. Create a Sanity project at https://www.sanity.io/
 * 3. Copy these schemas into your Sanity studio
 * 4. Set environment variables:
 *    - NEXT_PUBLIC_SANITY_PROJECT_ID=your_project_id
 *    - NEXT_PUBLIC_SANITY_DATASET=production
 *    - SANITY_API_TOKEN=your_api_token
 * 5. Replace API routes with GROQ queries
 *
 * Benefits of migrating to Sanity:
 * - Built-in image CDN with transformations
 * - Real-time content preview
 * - Visual studio editor (no custom admin needed)
 * - Structured content with validation
 * - GROQ query language (powerful filtering)
 * - Free tier: 100K API requests/month, 1GB assets
 */

// ===== PRODUCT SCHEMA =====
export const product = {
  name: 'product',
  title: 'Produit',
  type: 'document',
  fields: [
    {
      name: 'name',
      title: 'Nom',
      type: 'string',
      validation: (Rule: any) => Rule.required(),
    },
    {
      name: 'slug',
      title: 'Slug',
      type: 'slug',
      options: { source: 'name', maxLength: 96 },
      validation: (Rule: any) => Rule.required(),
    },
    {
      name: 'cat',
      title: 'Catégorie',
      type: 'reference',
      to: [{ type: 'category' }],
      validation: (Rule: any) => Rule.required(),
    },
    {
      name: 'price',
      title: 'Prix (TND)',
      type: 'number',
      validation: (Rule: any) => Rule.required().min(0),
    },
    {
      name: 'img',
      title: 'Image principale',
      type: 'image',
      options: { hotspot: true },
      validation: (Rule: any) => Rule.required(),
    },
    {
      name: 'badge',
      title: 'Badge',
      type: 'string',
      options: {
        list: [
          { title: 'Populaire', value: 'Populaire' },
          { title: 'Nouveau', value: 'Nouveau' },
          { title: 'Best-seller', value: 'Best-seller' },
          { title: 'Édition limitée', value: 'Édition limitée' },
        ],
      },
    },
    {
      name: 'desc',
      title: 'Description',
      type: 'text',
      rows: 3,
    },
    {
      name: 'stock',
      title: 'Stock',
      type: 'number',
      initialValue: 10,
      validation: (Rule: any) => Rule.min(0),
    },
    {
      name: 'colors',
      title: 'Couleurs',
      type: 'array',
      of: [{ type: 'productColor' }],
    },
    {
      name: 'media',
      title: 'Média',
      type: 'array',
      of: [
        { type: 'image', title: 'Image' },
        { type: 'productVideo' },
      ],
    },
  ],
  orderings: [
    { title: 'Prix croissant', name: 'priceAsc', by: [{ field: 'price', direction: 'asc' }] },
    { title: 'Prix décroissant', name: 'priceDesc', by: [{ field: 'price', direction: 'desc' }] },
    { title: 'Nom A-Z', name: 'nameAsc', by: [{ field: 'name', direction: 'asc' }] },
  ],
  preview: {
    select: { title: 'name', subtitle: 'cat', media: 'img' },
  },
};

// ===== PRODUCT COLOR (sub-document) =====
export const productColor = {
  name: 'productColor',
  title: 'Couleur du produit',
  type: 'object',
  fields: [
    { name: 'colorId', title: 'ID couleur', type: 'string' },
    { name: 'name', title: 'Nom', type: 'string' },
    { name: 'img', title: 'Image', type: 'image', options: { hotspot: true } },
  ],
  preview: {
    select: { title: 'name', media: 'img' },
  },
};

// ===== PRODUCT VIDEO (sub-document) =====
export const productVideo = {
  name: 'productVideo',
  title: 'Vidéo du produit',
  type: 'object',
  fields: [
    { name: 'url', title: 'URL vidéo', type: 'url' },
  ],
};

// ===== CATEGORY SCHEMA =====
export const category = {
  name: 'category',
  title: 'Catégorie',
  type: 'document',
  fields: [
    {
      name: 'id',
      title: 'ID',
      type: 'string',
      validation: (Rule: any) => Rule.required(),
    },
    {
      name: 'name',
      title: 'Nom',
      type: 'string',
      validation: (Rule: any) => Rule.required(),
    },
    {
      name: 'icon',
      title: 'Icône (Lucide)',
      type: 'string',
      options: {
        list: [
          { title: 'LayoutGrid', value: 'LayoutGrid' },
          { title: 'KeyRound', value: 'KeyRound' },
          { title: 'Coffee', value: 'Coffee' },
          { title: 'MousePointerClick', value: 'MousePointerClick' },
          { title: 'Box', value: 'Box' },
          { title: 'Hand', value: 'Hand' },
          { title: 'Home', value: 'Home' },
          { title: 'Smartphone', value: 'Smartphone' },
        ],
      },
    },
    {
      name: 'order',
      title: 'Ordre',
      type: 'number',
      initialValue: 0,
    },
  ],
  preview: {
    select: { title: 'name', subtitle: 'id' },
  },
};

// ===== DELIVERY ZONE SCHEMA =====
export const deliveryZone = {
  name: 'deliveryZone',
  title: 'Zone de livraison',
  type: 'document',
  fields: [
    {
      name: 'name',
      title: 'Nom',
      type: 'string',
      validation: (Rule: any) => Rule.required(),
    },
    {
      name: 'type',
      title: 'Type',
      type: 'string',
      options: {
        list: [
          { title: 'Gratuite', value: 'free' },
          { title: 'Payante', value: 'paid' },
        ],
      },
      validation: (Rule: any) => Rule.required(),
    },
    {
      name: 'order',
      title: 'Ordre',
      type: 'number',
      initialValue: 0,
    },
  ],
};

// ===== SITE SETTINGS (singleton) =====
export const siteSettings = {
  name: 'siteSettings',
  title: 'Paramètres du site',
  type: 'document',
  fields: [
    { name: 'email', title: 'Email', type: 'string' },
    { name: 'whatsapp', title: 'WhatsApp', type: 'string' },
    { name: 'instagram', title: 'Instagram', type: 'string' },
    { name: 'facebook', title: 'Facebook', type: 'string' },
    { name: 'whatsappUrl', title: 'URL WhatsApp', type: 'url' },
    { name: 'instagramUrl', title: 'URL Instagram', type: 'url' },
    { name: 'facebookUrl', title: 'URL Facebook', type: 'url' },
    { name: 'freeZones', title: 'Zones gratuites', type: 'string', description: 'Séparées par des virgules' },
    { name: 'deliveryFee', title: 'Frais de livraison (TND)', type: 'number', initialValue: 7 },
  ],
};

// ===== ORDER SCHEMA =====
export const order = {
  name: 'order',
  title: 'Commande',
  type: 'document',
  fields: [
    { name: 'customerName', title: 'Nom client', type: 'string' },
    { name: 'customerPhone', title: 'Téléphone', type: 'string' },
    { name: 'customerZone', title: 'Zone', type: 'string' },
    { name: 'items', title: 'Articles', type: 'text', rows: 5 },
    { name: 'subtotal', title: 'Sous-total', type: 'number' },
    { name: 'deliveryFee', title: 'Frais de livraison', type: 'number' },
    { name: 'total', title: 'Total', type: 'number' },
    {
      name: 'status',
      title: 'Statut',
      type: 'string',
      options: {
        list: [
          { title: 'En attente', value: 'pending' },
          { title: 'Confirmée', value: 'confirmed' },
          { title: 'Expédiée', value: 'shipped' },
          { title: 'Livrée', value: 'delivered' },
          { title: 'Annulée', value: 'cancelled' },
        ],
      },
      initialValue: 'pending',
    },
  ],
  preview: {
    select: { title: 'customerName', subtitle: 'total' },
  },
};

// ===== GROQ Query Examples =====
// These can be used with next-sanity to fetch data

export const GROQ_QUERIES = {
  // Get all products with colors and media
  allProducts: `*[_type == "product"] | order(_createdAt asc) {
    _id, name, slug, cat->id, price, img, badge, desc, stock,
    colors[]{colorId, name, img},
    media[]{type, url, order}
  }`,

  // Get products by category
  productsByCategory: (catId: string) => `*[_type == "product" && cat->id == "${catId}"] {
    _id, name, slug, price, img, badge, stock,
    colors[]{colorId, name, img}
  }`,

  // Get single product by slug
  productBySlug: (slug: string) => `*[_type == "product" && slug.current == "${slug}"][0] {
    _id, name, slug, cat->id, price, img, badge, desc, stock,
    colors[]{colorId, name, img},
    media[]{type, url, order}
  }`,

  // Get all categories ordered
  allCategories: `*[_type == "category"] | order(order asc) {
    _id, id, name, icon, order
  }`,

  // Get all delivery zones
  allDeliveryZones: `*[_type == "deliveryZone"] | order(order asc) {
    _id, name, type, order
  }`,

  // Get site settings
  siteSettings: `*[_type == "siteSettings"][0] {
    email, whatsapp, instagram, facebook,
    whatsappUrl, instagramUrl, facebookUrl,
    freeZones, deliveryFee
  }`,

  // Get all orders
  allOrders: `*[_type == "order"] | order(_createdAt desc) {
    _id, customerName, customerPhone, customerZone,
    items, subtotal, deliveryFee, total, status, _createdAt
  }`,
};
