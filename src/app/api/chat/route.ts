import { NextResponse } from 'next/server';

const ZAI_BASE_URL = 'https://internal-api.z.ai/v1';
const ZAI_API_KEY = 'Z.ai';

export async function POST(request: Request) {
  try {
    const { messages } = await request.json();

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json({ error: 'Messages are required' }, { status: 400 });
    }

    // Read env vars at request time (not module load time) for Vercel serverless
    const zaiToken = process.env.ZAI_TOKEN || '';
    const zaiChatId = process.env.ZAI_CHAT_ID || '';
    const zaiUserId = process.env.ZAI_USER_ID || '';

    if (!zaiToken) {
      console.error('Chat API error: ZAI_TOKEN env var not set');
      return NextResponse.json(
        { error: 'Service non configuré (token manquant). Contactez-nous sur WhatsApp.', debug: !zaiToken ? 'NO_TOKEN' : 'OK' },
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

    if (zaiChatId) {
      headers['X-Chat-Id'] = zaiChatId;
    }
    if (zaiUserId) {
      headers['X-User-Id'] = zaiUserId;
    }
    if (zaiToken) {
      headers['X-Token'] = zaiToken;
    }

    console.log('Chat API: Sending request to Z.ai with headers, token length:', zaiToken.length);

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
      return NextResponse.json(
        { error: 'Erreur API Z.ai', status: response.status, detail: errorText.substring(0, 200) },
        { status: 500 }
      );
    }

    const data = await response.json();
    const assistantMessage = data.choices?.[0]?.message?.content || 'Désolé, je n\'ai pas pu répondre. Essayez de me reposer la question.';

    return NextResponse.json({ message: assistantMessage });
  } catch (error: any) {
    console.error('Chat API error:', error.message, error.stack);
    return NextResponse.json(
      { error: 'Erreur lors de la communication avec l\'assistant', detail: error.message },
      { status: 500 }
    );
  }
}
