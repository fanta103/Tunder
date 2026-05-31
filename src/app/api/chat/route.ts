import { NextResponse } from 'next/server';

const ZAI_BASE_URL = 'https://internal-api.z.ai/v1';
const ZAI_API_KEY = 'Z.ai';

// Keywords to responses mapping for rule-based fallback
const ruleResponses: { keywords: string[]; response: string }[] = [
  {
    keywords: ['livraison', 'livré', 'deliver', 'expédi', 'shipping', 'wsel', 'tawsel', 'frais de livraison', 'coûte la livraison', 'cout de livraison'],
    response: '⚡ La livraison est disponible dans toute la Tunisie !\n\n📍 Frais de livraison : 8 TND\n🆓 GRATUITE à Nabeul Centre, Soliman et Grombalia\n💰 Paiement à la livraison uniquement\n\nTu passes commande directement sur le site, on te livre chez toi !',
  },
  {
    keywords: ['prix', 'chtouwa', '9adeh', 'ghali', 'tarif', 'price', 'coût', 'cout', 'combien ça coûte', 'combien ca coute'],
    response: '💰 Les prix varient selon le produit :\n\n🔑 Porte-clés : à partir de 8 TND\n🎁 Cadeaux personnalisés : 10-25 TND\n🏠 Décoration : 15-40 TND\n📱 Gadgets : 8-20 TND\n\nConsulte le catalogue sur le site pour les prix exacts ! Chaque produit a sa fiche détaillée.',
  },
  {
    keywords: ['cadeau', 'gift', 'hadiya', '3tina', 'anniversaire', 'mariage', 'fête', 'mère', 'père', 'valentine', 'amoureux'],
    response: '🎁 Excellente idée ! Thunder 3D a des cadeaux uniques :\n\n🦊 Renard flexible — cadeau tendance !\n✨ Porte-clés personnalisés — à partir de 8 TND\n🖼️ Tableaux calligraphie — décoration chic\n🍄 Clicker Mario — fun garanti !\n🐙 Support pieuvre — original pour le bureau\n\nPour quel type de personne cherches-tu ? Je peux te conseiller mieux !',
  },
  {
    keywords: ['personnali', 'custom', 'sur mesure', '3la 9yass', 'nom', 'prénom', 'texte', 'grave'],
    response: '✨ Oui, on fait de la personnalisation !\n\nOn peut :\n🔹 Graver un nom/prénom sur un porte-clés\n🔹 Créer un objet sur mesure (logo, design)\n🔹 Ajouter un message spécial\n\nPour une demande personnalisée, contacte-nous sur WhatsApp — on te fera un devis rapide ! 📱',
  },
  {
    keywords: ['commander', 'commande', 'achat', 'acheter', 'achter', 'how', 'comment', 'kifesh', 'kiffech'],
    response: '🛒 Commander sur Thunder 3D c\'est simple !\n\n1️⃣ Parcours le catalogue sur le site\n2️⃣ Clique sur un produit pour voir les détails\n3️⃣ Choisis la couleur et ajoute au panier\n4️⃣ Remplis tes infos de livraison\n5️⃣ Valide ta commande !\n\n💰 Paiement à la livraison — aucun risque !\n📞 Un problème ? Contacte-nous sur WhatsApp !',
  },
  {
    keywords: ['paiement', 'payer', 'payment', 'khlas', 'espèce', 'carte', 'virement'],
    response: '💰 Mode de paiement : Cash à la livraison uniquement !\n\n✅ Pas besoin de carte bancaire\n✅ Tu paies quand tu reçois ta commande\n✅ Zéro risque pour toi\n\nOn livre, tu vérifies, tu paies. Simple et sûr ! ⚡',
  },
  {
    keywords: ['qualité', 'quality', 'matière', 'matériau', 'plastique', 'impression', 'filament', 'résistant'],
    response: '🏭 Qualité Thunder 3D :\n\n🔹 Impression 3D professionnelle (FDM & Résine)\n🔹 Filaments premium (PLA, PETG, TPU flexible)\n🔹 Finitions soignées et détaillées\n🔹 Chaque pièce est vérifiée avant envoi\n\nLa qualité est notre priorité ! Si t\'es pas satisfait, contacte-nous. ⚡',
  },
  {
    keywords: ['retour', 'échange', 'remboursement', 'problème', 'cassé', 'endommagé', 'réclamation'],
    response: '🔄 Politique Thunder 3D :\n\n✅ Si le produit est endommagé à la livraison, contacte-nous immédiatement\n✅ Échange possible sous 48h si défaut de fabrication\n✅ On veut que tu sois 100% satisfait !\n\n📞 Contacte-nous sur WhatsApp ou email : zitounalab1997@gmail.com',
  },
  {
    keywords: ['contact', 'whatsapp', 'téléphone', 'email', 'joindre', 'na3tik', 'numero'],
    response: '📞 Contacte-nous :\n\n💬 WhatsApp : Clique sur le bouton vert en bas du site\n📧 Email : zitounalab1997@gmail.com\n\nOn répond rapidement, promis ! ⚡',
  },
  {
    keywords: ['délai', 'temps', 'combien de temps', 'quand', '3adeh', 'yom', 'jours', 'date'],
    response: '⏱️ Délais de livraison :\n\n📍 Grand Tunis & Nabeul : 1-2 jours\n📍 Autres villes : 2-4 jours\n\nTu recevras ta commande rapidement ! On t\'enverra les détails de suivi. 📦',
  },
  {
    keywords: ['renard', 'fox', 'flexible', 'articulé'],
    response: '🦊 Le Renard Flexible est notre best-seller !\n\n✨ Impression 3D articulée — bouge dans tous les sens\n🎨 Plusieurs couleurs disponibles\n💰 Prix accessible\n🎁 Cadeau parfait pour petits et grands !\n\nClique dessus dans le catalogue pour voir les détails et commander !',
  },
  {
    keywords: ['bonjour', 'salut', 'hey', 'hi', 'salem', '3aslema', 'hello', 'coucou'],
    response: 'Hey ! ⚡ Bienvenue chez Thunder 3D !\n\nJe suis ThunderBot, ton assistant. Je peux t\'aider avec :\n🎁 Des idées cadeaux\n📦 Infos livraison\n💰 Les prix\n🛒 Comment commander\n\nQu\'est-ce qui t\'intéresse ?',
  },
  {
    keywords: ['merci', 'choukran', 'thank', 'y3aychek', 'brabi'],
    response: 'De rien ! 😊 Si t\'as d\'autres questions, hésite pas ! Je suis là pour toi.\n\nBonne visite sur Thunder 3D ! ⚡',
  },
  {
    keywords: ['mario', 'champignon', 'clicker', 'jeu', 'game'],
    response: '🍄 Clicker Champignon Mario — L\'addiction commence !\n\n🎮 Son satisfaisant à chaque clic\n🎨 Couleurs vives et fidèles\n💰 Prix mini\n🎁 Parfait comme petit cadeau ou gadget anti-stress\n\nRetrouve-le dans le catalogue !',
  },
  {
    keywords: ['tableau', 'calligraphie', 'décoration', 'mural', 'islamique', 'bismillah'],
    response: '🖼️ Tableaux Calligraphie Islamique :\n\n✨ Designs modernes et élégants\n🕌 Calligraphie arabe (Bismillah, Allah, etc.)\🏠 Parfait pour le salon ou la chambre\n🎨 Plusieurs styles disponibles\n\nUn chef-d\'œuvre pour ta maison ! Consulte le catalogue.',
  },
];

function findRuleResponse(message: string): string | null {
  const lower = message.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

  // Score each rule by number of keyword matches, with bonus for multi-word phrases
  let bestMatch: string | null = null;
  let bestScore = 0;

  for (const rule of ruleResponses) {
    let score = 0;
    for (const keyword of rule.keywords) {
      const normalizedKeyword = keyword.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      if (lower.includes(normalizedKeyword)) {
        // Bonus for multi-word phrases (more specific match)
        const wordCount = keyword.split(' ').length;
        score += wordCount;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestMatch = rule.response;
    }
  }

  return bestMatch;
}

async function callZaiAPI(messages: { role: string; content: string }[]): Promise<string | null> {
  try {
    const zaiToken = process.env.ZAI_TOKEN || '';
    const zaiChatId = process.env.ZAI_CHAT_ID || '';
    const zaiUserId = process.env.ZAI_USER_ID || '';

    if (!zaiToken) return null;

    const systemPrompt = `Tu es ThunderBot, l'assistant virtuel de Thunder 3D, une boutique tunisienne d'impression 3D. Tu parles en français et en tunisien (derja) selon la préférence du client.

**À propos de Thunder 3D :**
- Boutique en ligne de produits imprimés en 3D en Tunisie
- Produits : porte-clés, cadeaux personnalisés, décoration maison, gadgets, objets 3D sur mesure
- Livraison dans toute la Tunisie : 8 TND (gratuite dans certaines zones comme Nabeul Centre, Soliman, Grombalia)
- Paiement à la livraison uniquement
- Contact WhatsApp : disponible sur le site
- Email : zitounalab1997@gmail.com

**Règles :**
- Réponds brièvement (max 3-4 phrases)
- Si tu ne connais pas la réponse, oriente vers WhatsApp
- Ne jamais inventer de prix ou produits
- Utilise les émojis avec modération
- Adapte-toi à la langue du client (derja ou français)`;

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${ZAI_API_KEY}`,
      'X-Z-AI-From': 'Z',
    };
    if (zaiChatId) headers['X-Chat-Id'] = zaiChatId;
    if (zaiUserId) headers['X-User-Id'] = zaiUserId;
    if (zaiToken) headers['X-Token'] = zaiToken;

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000); // 8s timeout

    const response = await fetch(`${ZAI_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers,
      signal: controller.signal,
      body: JSON.stringify({
        messages: [
          { role: 'system', content: systemPrompt },
          ...messages,
        ],
        temperature: 0.7,
        max_tokens: 500,
        thinking: { type: 'disabled' },
      }),
    });

    clearTimeout(timeout);

    if (!response.ok) return null;

    const data = await response.json();
    return data.choices?.[0]?.message?.content || null;
  } catch {
    return null; // API not available (internal network), fall back to rules
  }
}

export async function POST(request: Request) {
  try {
    const { messages } = await request.json();

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json({ error: 'Messages are required' }, { status: 400 });
    }

    const lastMessage = messages[messages.length - 1]?.content || '';

    // 1. Try Z.ai API first (when available, e.g. on internal network)
    const aiResponse = await callZaiAPI(messages);
    if (aiResponse) {
      return NextResponse.json({ message: aiResponse });
    }

    // 2. Fall back to rule-based responses
    const ruleResponse = findRuleResponse(lastMessage);
    if (ruleResponse) {
      return NextResponse.json({ message: ruleResponse });
    }

    // 3. Default response for unrecognized queries
    return NextResponse.json({
      message: 'Hmm, je ne suis pas sûr de comprendre 🤔\n\nJe peux t\'aider avec :\n🎁 Idées cadeaux\n📦 Infos livraison\n💰 Les prix\n🛒 Comment commander\n\nOu contacte-nous directement sur WhatsApp pour plus d\'aide !',
    });
  } catch (error: any) {
    console.error('Chat API error:', error.message);

    // Even on error, try rule-based response
    try {
      const { messages } = await request.json();
      const lastMessage = messages?.[messages.length - 1]?.content || '';
      const ruleResponse = findRuleResponse(lastMessage);
      if (ruleResponse) {
        return NextResponse.json({ message: ruleResponse });
      }
    } catch {}

    return NextResponse.json({
      message: 'Désolé, une erreur est survenue. Réessaie ou contacte-nous sur WhatsApp !',
    });
  }
}
