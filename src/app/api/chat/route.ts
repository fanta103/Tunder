import { NextResponse } from 'next/server';

const ZAI_BASE_URL = 'https://internal-api.z.ai/v1';
const ZAI_API_KEY = 'Z.ai';

// Chat ID et token pour l'authentification Z.ai
// Ces valeurs sont stockées dans les env vars Vercel
const ZAI_CHAT_ID = process.env.ZAI_CHAT_ID || '';
const ZAI_TOKEN = process.env.ZAI_TOKEN || '';
const ZAI_USER_ID = process.env.ZAI_USER_ID || '';

export async function POST(request: Request) {
  try {
    const { messages } = await request.json();

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json({ error: 'Messages are required' }, { status: 400 });
    }

    if (!ZAI_TOKEN) {
      console.error('Chat API error: ZAI_TOKEN env var not set');
      return NextResponse.json(
        { error: 'Service non configuré. Contactez-nous sur WhatsApp.' },
        { status: 500 }
      );
    }

    const systemPrompt = `Tu es ThunderBot, l'assistant virtuel de Thunder 3D, une boutique tunisienne d'impression 3D. Tu parles en français et en tunisien (derja) selon la préférence du client.

**À propos de Thunder 3D :**
- Boutique en ligne de produits imprimés en 3D en Tunisie
- Produits : porte-clés, cadeaux personnalisés, décoration maison, gadgets, objets 3D sur mesure
- Livraison dans toute la Tunisie : 8 TND (gratuite dans certaines zones comme Nabeul Centre, Soliman, Grombalia)
- Paiement à la livraison uniquement
- Contact WhatsApp : disponible sur le site
- Email : zitounalab1997@gmail.com

**Ton rôle :**
- Aider les clients à choisir des produits adaptés à leurs besoins
- Répondre aux questions sur les produits, la livraison, les prix
- Conseiller sur les cadeaux (anniversaire, mariage, fête des mères, etc.)
- Expliquer les options de personnalisation
- Guider vers la commande (par email ou WhatsApp)
- Être sympa, chaleureux et professionnel

**Règles :**
- Réponds brièvement et clairement (max 3-4 phrases sauf si le client demande des détails)
- Si tu ne connais pas la réponse, oriente vers WhatsApp ou email
- Ne jamais inventer de prix ou de produits qui n'existent pas
- Utilise les émojis avec modération (⚡🎉🎁 uniquement quand c'est pertinent)
- Si le client parle en derja/tunisien, réponds en derja
- Si le client parle en français, réponds en français`;

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${ZAI_API_KEY}`,
      'X-Z-AI-From': 'Z',
    };

    if (ZAI_CHAT_ID) {
      headers['X-Chat-Id'] = ZAI_CHAT_ID;
    }
    if (ZAI_USER_ID) {
      headers['X-User-Id'] = ZAI_USER_ID;
    }
    if (ZAI_TOKEN) {
      headers['X-Token'] = ZAI_TOKEN;
    }

    const response = await fetch(`${ZAI_BASE_URL}/chat/completions`, {
      method: 'POST',
      headers,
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

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Z.ai API error:', response.status, errorText);
      throw new Error(`API returned ${response.status}`);
    }

    const data = await response.json();
    const assistantMessage = data.choices?.[0]?.message?.content || 'Désolé, je n\'ai pas pu répondre. Essayez de me reposer la question.';

    return NextResponse.json({ message: assistantMessage });
  } catch (error: any) {
    console.error('Chat API error:', error.message);
    return NextResponse.json(
      { error: 'Erreur lors de la communication avec l\'assistant' },
      { status: 500 }
    );
  }
}
