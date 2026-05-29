import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const IMAGES = {
  cup: "https://makerworld.bblmw.com/makerworld/model/USf5e1b5f92be8a3/design/f64a777944bc52d4.jpg?x-oss-process=image/resize,w_1000/format,webp",
  cube: "https://z-cdn-media.chatglm.cn/files/87da8e53-8144-4941-9ec4-7a0ecf7e36de.png?auth_key=1880010075-607d0452cf014fdbabce5a073b78cb59-0-7d1ed7263c4e151b782ae193c1379e87",
  click: "https://z-cdn-media.chatglm.cn/files/5621ff44-e903-49dc-ac1b-9370f1928199.png?auth_key=1880010075-fe446ae6756e43e8ac81c1db2a248bd9-0-7c02585fa20a701a0f860d5525699eac",
  fid: "https://z-cdn-media.chatglm.cn/files/04025966-886b-468f-832f-ab6aeeb6118b.png?auth_key=1880010075-5f3b60142ad147818ca2109810f524c4-0-c502c16c340db511bef614fa691e1f7b",
  isl: "https://z-cdn-media.chatglm.cn/files/fb64cef7-ba49-43b0-9870-4235b0e0d68e.png?auth_key=1880010075-556fc05b86994368a321996a1b4f6d33-0-47e4254514b632fbe7c1a90ae4a6d4db",
  mob: "https://z-cdn-media.chatglm.cn/files/d865aab6-627e-448e-87db-1f62cf5446ce.png?auth_key=1880010075-880d673348be46ab98442709ae715b47-0-5b128e9e43f289a1d136053fe82708a8",
  octopusS: "https://z-cdn-media.chatglm.cn/files/4de01d0b-c60a-4813-bcb5-683bacbc6625.jpg?auth_key=1880017890-d1ce26a04ae2462fa2dc347e8926ce38-0-37775eeddda3dfb75418df84f3bdfc0f",
  octopusY: "https://z-cdn-media.chatglm.cn/files/ff2f994a-f8cc-444c-b6ad-08d2c3243927.jpg?auth_key=1880017890-1f5fa81635244ad7b539dcb3549c1ddf-0-de2b44c4259a6e4ccdd8ece27d369123",
  mario: "https://z-cdn-media.chatglm.cn/files/5621ff44-e903-49dc-ac1b-9370f1928199.png?auth_key=1880010075-fe446ae6756e43e8ac81c1db2a248bd9-0-7c02585fa20a701a0f860d5525699eac",
  mini: "https://z-cdn-media.chatglm.cn/files/6c4523d1-3606-4ce0-8792-6d071d86ef85.jpg?auth_key=1880063384-82153b43775a48da8bb428cfa60463f8-0-c203b57f526ac23d2e05ed4ad39f613f",
  gear: "https://z-cdn-media.chatglm.cn/files/09052bb9-7d34-4174-b3e4-0c5499d89b4c.jpg?auth_key=1880063384-263849cdaaf84b4e9a4ad57fa3898198-0-34dd2faca28ea70adf637826e9040bd0",
  foxV1: "https://z-cdn-media.chatglm.cn/files/2f4b08d8-f9e2-4b32-a92d-5e66a7bfe80a.jpg?auth_key=1880012311-1109abbae46c413cb914025742f3a813-0-c122a24d81ecee3cd947d4bf318101d1",
  foxV2: "https://z-cdn-media.chatglm.cn/files/539ba3ee-af82-4170-bd35-ec6e568c2a9e.jpg?auth_key=1880012311-5532c445751d423c80ef566250f556e0-0-153e314778c5595f53d512f65d25cabe",
  foxV3: "https://z-cdn-media.chatglm.cn/files/fc260fac-23fa-4b10-84a0-a2edacadc594.jpg?auth_key=1880012311-426e2d607b31432986340b4d3e00b6a2-0-810849672a21281d623233dba990ad66",
  foxV4: "https://z-cdn-media.chatglm.cn/files/7dc10af9-8d07-4bd2-9025-f1543062567f.jpg?auth_key=1880012311-c5be905630d2402b9c6ee6ab514df83c-0-3b8e9a03f34139659a011ce18591fb7c",
  tigerV1: "https://z-cdn-media.chatglm.cn/files/d22a39c2-bcd1-4e6b-82cc-fdf5e14d6944.jpg?auth_key=1880014408-c92066ddfb694464be813ff682414b33-0-746eb83d8e2c674210dcdbd1343bb9a2",
  tigerV2: "https://z-cdn-media.chatglm.cn/files/d8ae188b-9b0f-4a40-a693-63332cd4c847.jpg?auth_key=1880014408-1dc6b378a9564340a60bc9a0f92f88bc-0-1d2f6accffc5928292735f813446ed78",
  tigerV3: "https://z-cdn-media.chatglm.cn/files/8b495427-deac-409d-90c0-d4d3d3e31e57.jpg?auth_key=1880014408-1fc1718079c64617bb326572edb9c52f-0-48d1c69c6ca392fbd7c315aefcc67793",
  tigerV4: "https://z-cdn-media.chatglm.cn/files/b08d5e76-b127-46dd-83b5-094046777c49.jpg?auth_key=1880014408-13088ff1127c41d78233c687f4afbd53-0-4d99f17e3672a09bd5fdb7271202e6b1",
  tigerV5: "https://z-cdn-media.chatglm.cn/files/c64cff4b-331a-46ca-ada4-c049811e131f.jpg?auth_key=1880014408-9826312c9d3b4e54afe46fa856e3f18c-0-dace75ff4989060a085ea682e4fc880e",
  tigerV6: "https://z-cdn-media.chatglm.cn/files/a9253d65-55eb-41cd-b86d-a04916f34f23.jpg?auth_key=1880014408-5a756cd941be48ff86479d01d8fbc61d-0-53a5de6bc4822030251f2fdc1cefd6e2",
  lionV1: "https://z-cdn-media.chatglm.cn/files/5e4b27d4-712b-41b0-b6d8-0160697778e0.jpg?auth_key=1880015302-2a22bd092f0948c1ab4d37cb4ecfa06d-0-4acf3ce453b69d752b4272dc9d1193c9",
  lionV2: "https://z-cdn-media.chatglm.cn/files/92391386-1e86-4843-b5b6-889c52bfa9b4.jpg?auth_key=1880015302-0c871cc8833d460f8659ee166a81086d-0-1f9312226fe1c4e464d28628518724da",
  lionV3: "https://z-cdn-media.chatglm.cn/files/48ed4ea5-a4da-4487-a259-ec01750fc4ed.jpg?auth_key=1880015302-858ac95446234401a63269f9d12e3d2c-0-6d414a54f7d17d4abfcd4213b153125c",
  lionV4: "https://z-cdn-media.chatglm.cn/files/54256798-85a4-47e2-a3c3-f0d8dcabb0ea.jpg?auth_key=1880015302-c5ef000872514f48892b314cdf9ac769-0-65690b6f57435b46662691fd2b26b732",
  boatM: "https://z-cdn-media.chatglm.cn/files/4857d8e8-0962-4fb0-bc6e-de82fa900529.jpg?auth_key=1880059392-dd9b9d742c77401fa195e7d9e386fd2f-0-3d1c700fc5359ab1c21a2adf9e25c0ac",
  boatP: "https://z-cdn-media.chatglm.cn/files/adcc339d-037e-4d8c-a4cd-14374c102026.jpg?auth_key=1880059392-7ba33d94a3d441f1923c01bfd8c0807a-0-ceba087b165a4ce6bf5934e933a7c2da",
};

async function main() {
  console.log('🌱 Seeding database...');

  // Seed Categories - Updated to match 3dworld.tn style navigation
  const categoriesData = [
    { id: "all", name: "Tous les modèles", icon: "LayoutGrid", order: 0 },
    { id: "keychain", name: "Porte-clés", icon: "KeyRound", order: 1 },
    { id: "gifts", name: "Cadeaux", icon: "Gift", order: 2 },
    { id: "homedecor", name: "Décoration", icon: "Paintbrush", order: 3 },
    { id: "gadgets", name: "Gadgets", icon: "Cpu", order: 4 },
    { id: "custom3d", name: "3D sur Mesure", icon: "PenTool", order: 5 },
  ];

  for (const cat of categoriesData) {
    await prisma.category.upsert({
      where: { id: cat.id },
      update: { name: cat.name, icon: cat.icon, order: cat.order },
      create: cat,
    });
  }
  console.log('✅ Categories seeded');

  // Seed Products - Updated with new categories and promo prices
  const productsData = [
    // === PORTE-CLÉS ===
    {
      id: 1, name: "Renard Flexible", slug: "renard-flexible", cat: "keychain", price: 12, originalPrice: 15, img: IMAGES.foxV1,
      badge: "Flash",
      desc: "Porte-clés renard super flexible. Orange, blanc et noir avec articulation fluide.",
      stock: 10,
      colors: [],
      media: [
        { type: "image", url: IMAGES.foxV1, order: 0 },
        { type: "image", url: IMAGES.foxV2, order: 1 },
        { type: "image", url: IMAGES.foxV3, order: 2 },
        { type: "image", url: IMAGES.foxV4, order: 3 },
      ],
    },
    {
      id: 2, name: "Tigre Flexible — Taro", slug: "tigre-flexible-taro", cat: "keychain", price: 12, originalPrice: 15, img: IMAGES.tigerV1,
      badge: "Flash",
      desc: "Porte-clés tigre magnétique super flexible Taro. Rayures orange, blanc et noir.",
      stock: 10,
      colors: [],
      media: [
        { type: "image", url: IMAGES.tigerV1, order: 0 },
        { type: "image", url: IMAGES.tigerV2, order: 1 },
        { type: "image", url: IMAGES.tigerV3, order: 2 },
        { type: "image", url: IMAGES.tigerV4, order: 3 },
        { type: "image", url: IMAGES.tigerV5, order: 4 },
        { type: "image", url: IMAGES.tigerV6, order: 5 },
      ],
    },
    {
      id: 3, name: "Lion Flexible", slug: "lion-flexible", cat: "keychain", price: 12, originalPrice: 15, img: IMAGES.lionV1,
      badge: "Flash",
      desc: "Porte-clés lion magnétique super flexible. Brun-orange avec crinière détaillée.",
      stock: 10,
      colors: [],
      media: [
        { type: "image", url: IMAGES.lionV1, order: 0 },
        { type: "image", url: IMAGES.lionV2, order: 1 },
        { type: "image", url: IMAGES.lionV3, order: 2 },
        { type: "image", url: IMAGES.lionV4, order: 3 },
      ],
    },

    // === CADEAUX ===
    {
      id: 14, name: "Tirelire Bateau Pirate – Gardien du Trésor", slug: "tirelire-bateau-pirate", cat: "gifts", price: 30, originalPrice: 50, img: IMAGES.boatM,
      badge: "Promo",
      desc: "Magnifique tirelire bateau pirate 3D imprimé. Coque détaillée, voiles blanches, mâts. Le cadeau parfait pour les amateurs de piraterie !",
      stock: 5,
      colors: [
        { colorId: "marron", name: "Marron", img: IMAGES.boatM },
        { colorId: "salmon", name: "Saumon", img: IMAGES.boatP },
      ],
      media: [
        { type: "image", url: IMAGES.boatM, order: 0 },
        { type: "image", url: IMAGES.boatP, order: 1 },
      ],
    },
    {
      id: 6, name: "Cube Puzzle Géométrique — Or", slug: "cube-puzzle-geometrique-or", cat: "gifts", price: 22, img: IMAGES.cube,
      badge: "Populaire",
      desc: "Cube puzzle géométrique intriqué avec pièces dorées et turquoise. Un cadeau intellectuel et décoratif.",
      stock: 10,
      colors: [],
      media: [
        { type: "image", url: IMAGES.cube, order: 0 },
      ],
    },
    {
      id: 8, name: "Tableau Islamique Calligraphie", slug: "tableau-islamique-calligraphie", cat: "gifts", price: 30, originalPrice: 45, img: IMAGES.isl,
      badge: "Promo",
      desc: "Tableau mural islamique circulaire avec calligraphie arabe blanche. Un cadeau spirituel et élégant.",
      stock: 10,
      colors: [],
      media: [
        { type: "image", url: IMAGES.isl, order: 0 },
      ],
    },

    // === DÉCORATION ===
    {
      id: 17, name: "Tableau Islamique Calligraphie — Grand", slug: "tableau-islamique-grand", cat: "homedecor", price: 30, originalPrice: 50, img: IMAGES.isl,
      badge: "Promo",
      desc: "Tableau mural islamique grand format avec calligraphie arabe détaillée. Pièce maîtresse pour votre intérieur.",
      stock: 8,
      colors: [],
      media: [
        { type: "image", url: IMAGES.isl, order: 0 },
      ],
    },
    {
      id: 7, name: "Fleur Articulée Jaune", slug: "fleur-articulee-jaune", cat: "homedecor", price: 16, img: IMAGES.fid,
      badge: "Populaire",
      desc: "Fleur articulée jaune. Les pétales s'ouvrent et se ferment en douceur. Parfaite comme décoration ou gadget anti-stress.",
      stock: 10,
      colors: [],
      media: [
        { type: "image", url: IMAGES.fid, order: 0 },
      ],
    },

    // === GADGETS ===
    {
      id: 4, name: "Support Pieuvre Articulé", slug: "support-pieuvre-articule", cat: "gadgets", price: 25, img: IMAGES.octopusS,
      badge: "Populaire",
      desc: "Support de tasse articulé en forme de pieuvre. 2 couleurs au choix. Un gadget pratique et fun !",
      stock: 10,
      colors: [
        { colorId: "salmon", name: "Saumon", img: IMAGES.octopusS },
        { colorId: "yellow", name: "Jaune", img: IMAGES.octopusY },
      ],
      media: [
        { type: "image", url: IMAGES.octopusS, order: 0 },
      ],
    },
    {
      id: 5, name: "Clicker Champignon Mario", slug: "clicker-champignon-mario", cat: "gadgets", price: 12, img: IMAGES.mario,
      badge: "Best-seller",
      desc: "Clicker champignon style Super Mario. Son clic craquant ! 3 couleurs. Le gadget fidget incontournable !",
      stock: 10,
      colors: [
        { colorId: "red", name: "Rouge", img: IMAGES.mario },
        { colorId: "blue", name: "Bleu", img: IMAGES.mario },
        { colorId: "yellow", name: "Jaune", img: IMAGES.mario },
      ],
      media: [
        { type: "image", url: IMAGES.mario, order: 0 },
      ],
    },
    {
      id: 9, name: "Support Robot Mecha", slug: "support-robot-mecha", cat: "gadgets", price: 25, img: IMAGES.mob,
      badge: "Populaire",
      desc: "Support téléphone robot mecha noir et or avec rangement câble. Un gadget geek par excellence !",
      stock: 10,
      colors: [],
      media: [
        { type: "image", url: IMAGES.mob, order: 0 },
      ],
    },
    {
      id: 15, name: "Support Smartphone Miniature", slug: "support-smartphone-miniature", cat: "gadgets", price: 18, img: IMAGES.mini,
      badge: "Nouveau",
      desc: "Support smartphone miniature pliable, léger et portable. Idéal pour voyages et usage quotidien.",
      stock: 10,
      colors: [],
      media: [
        { type: "image", url: IMAGES.mini, order: 0 },
      ],
    },
    {
      id: 16, name: "Support Téléphone Inclinable", slug: "support-telephone-inclinable", cat: "gadgets", price: 28, img: IMAGES.gear,
      badge: "Populaire",
      desc: "Support téléphone inclinable créatif en forme de engrenage. Design créatif noir avec pièces bleues.",
      stock: 10,
      colors: [],
      media: [
        { type: "image", url: IMAGES.gear, order: 0 },
        { type: "image", url: IMAGES.gear, order: 1 },
      ],
    },
  ];

  for (const p of productsData) {
    // Check if product exists
    const existing = await prisma.product.findUnique({ where: { slug: p.slug } });
    if (existing) {
      // Update existing product
      await prisma.product.update({
        where: { slug: p.slug },
        data: {
          name: p.name,
          cat: p.cat,
          price: p.price,
          originalPrice: p.originalPrice ?? null,
          img: p.img,
          badge: p.badge,
          desc: p.desc,
          stock: p.stock,
        },
      });
      // Delete old colors and media, then recreate
      await prisma.productColor.deleteMany({ where: { productId: existing.id } });
      await prisma.productMedia.deleteMany({ where: { productId: existing.id } });
      if (p.colors.length > 0) {
        await prisma.productColor.createMany({
          data: p.colors.map((c) => ({ ...c, productId: existing.id })),
        });
      }
      if (p.media.length > 0) {
        await prisma.productMedia.createMany({
          data: p.media.map((m) => ({ ...m, productId: existing.id })),
        });
      }
    } else {
      // Create new product
      await prisma.product.create({
        data: {
          id: p.id,
          name: p.name,
          slug: p.slug,
          cat: p.cat,
          price: p.price,
          originalPrice: p.originalPrice ?? null,
          img: p.img,
          badge: p.badge,
          desc: p.desc,
          stock: p.stock,
          colors: {
            create: p.colors,
          },
          media: {
            create: p.media,
          },
        },
      });
    }
  }
  console.log('✅ Products seeded');

  // Clean up old categories that are no longer used
  const validCatIds = categoriesData.map(c => c.id);
  const allCats = await prisma.category.findMany();
  for (const cat of allCats) {
    if (!validCatIds.includes(cat.id)) {
      await prisma.category.delete({ where: { id: cat.id } });
    }
  }
  console.log('✅ Old categories cleaned up');

  // Seed Delivery Zones
  const deliveryZonesData = [
    { name: "Nabeul Centre", type: "free", order: 0 },
    { name: "Soliman", type: "free", order: 1 },
    { name: "Grombalia", type: "free", order: 2 },
    { name: "Tunis (+7 TND)", type: "paid", order: 3 },
    { name: "Ariana (+7 TND)", type: "paid", order: 4 },
    { name: "Ben Arous (+7 TND)", type: "paid", order: 5 },
    { name: "Manouba (+7 TND)", type: "paid", order: 6 },
    { name: "Nabeul (hors centre) (+7 TND)", type: "paid", order: 7 },
    { name: "Zaghouan (+7 TND)", type: "paid", order: 8 },
    { name: "Bizerte (+7 TND)", type: "paid", order: 9 },
    { name: "Béja (+7 TND)", type: "paid", order: 10 },
    { name: "Jendouba (+7 TND)", type: "paid", order: 11 },
    { name: "Le Kef (+7 TND)", type: "paid", order: 12 },
    { name: "Siliana (+7 TND)", type: "paid", order: 13 },
    { name: "Sousse (+7 TND)", type: "paid", order: 14 },
    { name: "Monastir (+7 TND)", type: "paid", order: 15 },
    { name: "Mahdia (+7 TND)", type: "paid", order: 16 },
    { name: "Sfax (+7 TND)", type: "paid", order: 17 },
    { name: "Kairouan (+7 TND)", type: "paid", order: 18 },
    { name: "Kasserine (+7 TND)", type: "paid", order: 19 },
    { name: "Sidi Bouzid (+7 TND)", type: "paid", order: 20 },
    { name: "Gabès (+7 TND)", type: "paid", order: 21 },
    { name: "Médenine (+7 TND)", type: "paid", order: 22 },
    { name: "Tataouine (+7 TND)", type: "paid", order: 23 },
    { name: "Gafsa (+7 TND)", type: "paid", order: 24 },
    { name: "Tozeur (+7 TND)", type: "paid", order: 25 },
    { name: "Kébili (+7 TND)", type: "paid", order: 26 },
  ];

  // Delete existing zones and recreate (simple approach for idempotency)
  await prisma.deliveryZone.deleteMany();
  for (const zone of deliveryZonesData) {
    await prisma.deliveryZone.create({ data: zone });
  }
  console.log('✅ Delivery zones seeded');

  // Seed Site Settings
  await prisma.siteSetting.upsert({
    where: { id: 1 },
    update: {
      email: "zitounalab1997@gmail.com",
      whatsapp: "+21650036264",
      instagram: "thunder3d.tn",
      facebook: "Thunder 3D",
      whatsappUrl: "https://wa.me/21650036264",
      instagramUrl: "https://instagram.com/thunder3d.tn",
      facebookUrl: "https://facebook.com/Thunder3Dtn",
      freeZones: "Nabeul Centre, Soliman, Grombalia",
      deliveryFee: 7,
    },
    create: {
      id: 1,
      email: "zitounalab1997@gmail.com",
      whatsapp: "+21650036264",
      instagram: "thunder3d.tn",
      facebook: "Thunder 3D",
      whatsappUrl: "https://wa.me/21650036264",
      instagramUrl: "https://instagram.com/thunder3d.tn",
      facebookUrl: "https://facebook.com/Thunder3Dtn",
      freeZones: "Nabeul Centre, Soliman, Grombalia",
      deliveryFee: 7,
    },
  });
  console.log('✅ Site settings seeded');

  console.log('🎉 Seeding complete!');
}

main()
  .catch((e) => {
    console.error('❌ Seed error:', e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
