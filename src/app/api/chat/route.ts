import { NextResponse } from 'next/server';
import { runAgent, sanitizeAIResponse, isProductQuery } from '@/lib/chat/agent';
import { defaultResponse, errorResponse, findRuleResponse } from '@/lib/chat/fallback';
import type { ChatLocale, ChatMessage } from '@/lib/chat/types';

function detectLocale(text: string, hint?: string): ChatLocale {
  if (hint === 'ar' || hint === 'fr' || hint === 'en') return hint;
  if (/[\u0600-\u06FF]/.test(text)) return 'ar';
  if (/\b(hello|hi|thanks|delivery|order|price|gift)\b/i.test(text)) return 'en';
  return 'fr';
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { messages, locale: localeHint, similarTo } = body;

    if (!messages || !Array.isArray(messages) || messages.length === 0) {
      return NextResponse.json({ error: 'Messages are required' }, { status: 400 });
    }

    const validMessages: ChatMessage[] = messages
      .filter(
        (m: { role: string; content: string }) =>
          (m.role === 'user' || m.role === 'assistant') && typeof m.content === 'string'
      )
      .slice(-6)
      .map((m: { role: string; content: string }) => ({
        role: m.role as 'user' | 'assistant',
        content: m.content.replace(/<[^>]*>/g, '').trim(),
      }));

    if (validMessages.length === 0 && !similarTo) {
      return NextResponse.json({ error: 'No valid messages provided' }, { status: 400 });
    }

    const lastUserMessage = [...validMessages].reverse().find((m) => m.role === 'user');
    const lastMessage = lastUserMessage?.content ?? '';

    if (!similarTo && !lastMessage) {
      return NextResponse.json({ error: 'Message is required and cannot be empty' }, { status: 400 });
    }

    if (lastMessage.length > 500) {
      return NextResponse.json({ error: 'Message is too long (max 500 characters)' }, { status: 400 });
    }

    const locale = detectLocale(lastMessage, localeHint);
    const productSearch = similarTo || isProductQuery(lastMessage);

    const agentResult = await runAgent({
      messages: validMessages,
      locale,
      similarToSlug: typeof similarTo === 'string' ? similarTo : undefined,
    });

    if (agentResult?.message) {
      return NextResponse.json({
        message: sanitizeAIResponse(agentResult.message),
        products: agentResult.products ?? [],
        searchedProducts: productSearch && (agentResult.products?.length ?? 0) > 0,
        usedTools: agentResult.usedTools,
      });
    }

    const ruleResponse = findRuleResponse(lastMessage, locale);
    if (ruleResponse) {
      return NextResponse.json({ message: ruleResponse, products: [] });
    }

    return NextResponse.json({ message: defaultResponse(locale), products: [] });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Chat API error';
    console.error('Chat API error:', message);

    return NextResponse.json({ message: errorResponse('fr'), products: [] });
  }
}
