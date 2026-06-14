import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { isAdminAuthenticated } from '@/lib/session';

/**
 * Generate optimized social media captions for a product.
 * Returns captions tailored for each platform with hooks in derja/french.
 * This helps admins quickly create viral content without thinking about captions.
 * Admin-only — contains internal marketing strategy and product pricing intelligence.
 */
export async function GET(request: NextRequest) {
  try {
    // Admin authentication — captions contain marketing strategy and pricing intelligence
    const adminSecret = process.env.ADMIN_SECRET || '';
    const authHeader = request.headers.get('authorization');
    const cookieToken = request.cookies.get('stock_token')?.value;

    if (!isAdminAuthenticated(authHeader, cookieToken, adminSecret)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const productId = searchParams.get('productId');

    if (!productId) {
      return NextResponse.json({ error: 'productId is required' }, { status: 400 });
    }

    const product = await db.product.findUnique({
      where: { id: parseInt(productId) },
      include: { colors: true },
    });

    if (!product) {
      return NextResponse.json({ error: 'Product not found' }, { status: 404 });
    }

    const price = `${product.price} TND`;
    const originalPrice = product.originalPrice ? `${product.originalPrice} TND` : null;
    const discount = product.originalPrice
      ? `${Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100)}%`
      : null;
    const url = `https://thunder3d.vercel.app/products/${product.slug}`;
    const numColors = product.colors.length;

    // Generate multiple hook styles for variety
    const hooks = [
      `⚡ ${price} bark ! Regarde ce ${product.name}`,
      `🔥 ${product.name} — ${price} seulement !`,
      `👀 Tu n'as jamais vu ça... ${product.name} en impression 3D`,
      `🇹🇳 Made in Tunisia ! ${product.name} à ${price}`,
      `${discount ? `💥 Promo ${discount} ! ` : ''}${product.name} — ${price}`,
    ];

    // Instagram caption — long, engaging, with hashtags
    const instagram = `⚡ ${product.name} — ${price}${discount ? ` (au lieu de ${originalPrice} 🔥)` : ''}

${product.desc || `Impression 3D professionnelle — ${product.name}`}

${numColors > 1 ? `🎨 ${numColors} couleurs disponibles\n` : ''}🚚 Livraison toute Tunisie (8 TND)
🆓 GRATUITE à Nabeul Centre, Soliman et Grombalia
💰 Paiement à la livraison

❓ Chnouwa t7eb tfel ? Commente en bas ! 👇
📌 Sauvegarde ce post pour plus tard
👥 Tag quelqu'un qui DOIT voir ça

🛒 Commande: ${url}

#impression3D #tunisie #thunder3d #porteclés #3dprint #cadeautunisie #nabeul #personnalisé #impression3Dtunisie #gadget3d #fidget #décoration3d #madeintunisia #tunisia #tech`;

    // Facebook caption — question-driven for comments
    const facebook = `⚡ ${product.name} — ${price}${discount ? ` (-${discount} 🔥)` : ''}

${product.desc || ''}

${numColors > 1 ? `🎨 ${numColors} couleurs au choix !\n` : ''}🚚 Livraison toute Tunisie | 💰 Paiement à la livraison

❓ Chnouwa la couleur t3ajbek ? Commente en bas !

👉 Commande ici: ${url}

#impression3D #tunisie #thunder3d #cadeau`;

    // WhatsApp broadcast — short, punchy, link-focused
    const whatsapp = `⚡ ${product.name} — ${price}${discount ? ` (Promo ${discount}!)` : ''}

${numColors > 1 ? `🎨 ${numColors} couleurs | ` : ''}🚚 Livraison Tunisie | 💰 Cash à la livraison

👉 Commande: ${url}

Partagé depuis Thunder 3D 🔥`;

    // Story text — ultra short for overlay
    const story = `⚡ ${product.name}
${price}${discount ? ` au lieu de ${originalPrice}` : ''}
👉 Lien en bio`;

    // Reel caption — trending style
    const reel = `Attends... c'est IMPRIMÉ en 3D ? 🤯

${product.name} — ${price} 🔥
${numColors > 1 ? `🎨 ${numColors} couleurs\n` : ''}👉 Lien en bio!

#impression3D #3dprint #tunisie #fyp #viral #thunder3d`;

    return NextResponse.json({
      product: {
        id: product.id,
        name: product.name,
        price: product.price,
        slug: product.slug,
        numColors,
      },
      hooks,
      captions: {
        instagram,
        facebook,
        whatsapp,
        story,
        reel,
      },
      hashtags: {
        trending: ['#impression3D', '#tunisie', '#3dprint', '#fyp', '#viral', '#madeintunisia'],
        product: [`#${product.cat}`, '#thunder3d', '#cadeautunisie', '#porteclés3d'],
        location: ['#nabeul', '#tunis', '#sousse', '#sfax', '#tunisia'],
      },
    });
  } catch (error) {
    console.error('Caption generation error:', error);
    return NextResponse.json({ error: 'Failed to generate captions' }, { status: 500 });
  }
}
