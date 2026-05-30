/**
 * Sanity CMS Configuration Reference
 * ====================================
 * This file provides the configuration needed to migrate from Prisma to Sanity CMS.
 *
 * STEP 1: Install dependencies
 * ----------------------------
 * bun add next-sanity @sanity/client @sanity/image-url
 *
 * STEP 2: Create environment variables (.env.local)
 * --------------------------------------------------
 * NEXT_PUBLIC_SANITY_PROJECT_ID=your_project_id
 * NEXT_PUBLIC_SANITY_DATASET=production
 * SANITY_API_TOKEN=your_api_token
 *
 * STEP 3: Create Sanity client (src/lib/sanity.ts)
 * -------------------------------------------------
 * See the createClient example below
 *
 * STEP 4: Create Sanity Studio route (src/app/studio/[[...index]]/page.tsx)
 * --------------------------------------------------------------------------
 * See the StudioPage example below
 *
 * STEP 5: Update API routes to use GROQ queries instead of Prisma
 * ----------------------------------------------------------------
 * See GROQ_QUERIES in schemas.ts
 */

// ===== SANITY CLIENT SETUP (src/lib/sanity.ts) =====
// Uncomment and configure when ready to migrate:

/*
import { createClient } from '@sanity/client';
import imageUrlBuilder from '@sanity/image-url';

export const sanityClient = createClient({
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID!,
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || 'production',
  apiVersion: '2024-01-01',
  useCdn: true, // Set to false for live preview
  token: process.env.SANITY_API_TOKEN,
});

const builder = imageUrlBuilder(sanityClient);

export function sanityImageUrl(source: any) {
  return builder.image(source);
}
*/

// ===== SANITY STUDIO ROUTE (src/app/studio/[[...index]]/page.tsx) =====
/*
'use client';

import { NextStudio } from 'next-sanity/studio';
import config from '@/sanity/config';

export default function StudioPage() {
  return <NextStudio config={config} />;
}
*/

// ===== SANITY CONFIG (sanity/config.ts) =====
/*
import { defineConfig } from 'sanity';
import { structureTool } from 'sanity/structure';
import {
  product, category, deliveryZone, siteSettings, order,
} from './schemas';

export default defineConfig({
  name: 'thunder3d',
  title: 'Thunder 3D CMS',
  projectId: process.env.NEXT_PUBLIC_SANITY_PROJECT_ID!,
  dataset: process.env.NEXT_PUBLIC_SANITY_DATASET || 'production',
  plugins: [structureTool()],
  schema: {
    types: [product, category, deliveryZone, siteSettings, order],
  },
});
*/

// ===== DATA MIGRATION SCRIPT =====
// Run this after setting up Sanity to migrate your existing data:
/*
import { sanityClient } from '@/lib/sanity';
import { db } from '@/lib/db';

async function migrateToSanity() {
  // Migrate categories
  const categories = await db.category.findMany({ orderBy: { order: 'asc' } });
  for (const cat of categories) {
    await sanityClient.createOrReplace({
      _id: `category-${cat.id}`,
      _type: 'category',
      id: cat.id,
      name: cat.name,
      icon: cat.icon,
      order: cat.order,
    });
  }

  // Migrate products
  const products = await db.product.findMany({
    include: { colors: true, media: { orderBy: { order: 'asc' } } },
  });
  for (const product of products) {
    await sanityClient.createOrReplace({
      _id: `product-${product.slug}`,
      _type: 'product',
      name: product.name,
      slug: { current: product.slug },
      cat: { _ref: `category-${product.cat}`, _type: 'reference' },
      price: product.price,
      badge: product.badge,
      desc: product.desc,
      stock: product.stock,
      colors: product.colors.map(c => ({
        _key: c.colorId,
        colorId: c.colorId,
        name: c.name,
        // Note: images need to be uploaded separately
        // img: await sanityClient.assets.upload('image', ...)
      })),
      media: product.media.map(m => ({
        _key: `media-${m.id}`,
        type: m.type,
        url: m.url,
        order: m.order,
      })),
    });
  }

  console.log('Migration complete!');
}
*/
