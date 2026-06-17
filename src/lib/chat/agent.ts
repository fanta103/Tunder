import type { AgentOptions, AgentResult, ChatLocale, ChatMessage, ChatProduct, GroqMessage } from './types';
import { buildSystemPrompt, TOOL_DEFINITIONS } from './prompts';
import {
  detectDirectSearchIntent,
  directSearchIntro,
  executeTool,
  isProductQuery,
  prefetchStoreContext,
  runDirectSearchIntent,
  searchSimilarProductsUI,
} from './tools';
import { summarizeSimilarProducts } from './summarize';
import { db } from '@/lib/db';

const GROQ_API_KEY = process.env.GROQ_API_KEY || '';
const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';
const GROQ_MODEL = 'llama-3.3-70b-versatile';
const MAX_AGENT_ITERATIONS = 2;
const MAX_HISTORY = 4;
const MAX_OUTPUT_TOKENS = 250;
const MAX_OLD_MSG_CHARS = 100;

async function callGroq(
  messages: GroqMessage[],
  options: { useTools?: boolean; maxTokens?: number } = {}
): Promise<GroqMessage | null> {
  if (!GROQ_API_KEY) return null;

  const { useTools = false, maxTokens = MAX_OUTPUT_TOKENS } = options;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 20000);

  try {
    const body: Record<string, unknown> = {
      model: GROQ_MODEL,
      messages,
      temperature: 0.2,
      max_tokens: maxTokens,
    };

    if (useTools) {
      body.tools = TOOL_DEFINITIONS;
      body.tool_choice = 'auto';
    }

    const response = await fetch(GROQ_API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${GROQ_API_KEY}`,
      },
      signal: controller.signal,
      body: JSON.stringify(body),
    });

    if (!response.ok) {
      console.error('Groq API error:', response.status, await response.text());
      return null;
    }

    const data = await response.json();
    return data.choices?.[0]?.message ?? null;
  } catch (error) {
    console.error('Groq API error:', error instanceof Error ? error.message : 'failed');
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

function trimHistory(messages: ChatMessage[]): GroqMessage[] {
  const conversational = messages.filter((m) => m.role === 'user' || m.role === 'assistant');
  const recent = conversational.slice(-MAX_HISTORY);

  return recent.map((m, i) => {
    const isLatest = i === recent.length - 1;
    let content = m.content;
    if (!isLatest && content.length > MAX_OLD_MSG_CHARS) {
      content = `${content.slice(0, MAX_OLD_MSG_CHARS)}…`;
    }
    return { role: m.role, content };
  });
}

function detectLocale(messages: ChatMessage[], hint?: ChatLocale): ChatLocale {
  if (hint) return hint;
  const lastUser = [...messages].reverse().find((m) => m.role === 'user');
  const text = lastUser?.content ?? '';
  if (/[\u0600-\u06FF]/.test(text)) return 'ar';
  if (/\b(hello|hi|thanks|delivery|order|price|gift)\b/i.test(text)) return 'en';
  return 'fr';
}

function mergeProducts(target: ChatProduct[], incoming: ChatProduct[]) {
  const seen = new Set(target.map((p) => p.slug));
  for (const product of incoming) {
    if (!seen.has(product.slug)) {
      seen.add(product.slug);
      target.push(product);
    }
  }
}

export async function runAgent(options: AgentOptions): Promise<AgentResult | null> {
  const { messages } = options;
  const locale = detectLocale(messages, options.locale);
  const collectedProducts: ChatProduct[] = [];

  if (options.similarToSlug) {
    const products = await searchSimilarProductsUI(options.similarToSlug);
    const source = await db.product.findUnique({
      where: { slug: options.similarToSlug },
      select: { name: true },
    });
    const message = summarizeSimilarProducts(products, source?.name ?? 'this product', locale);
    return { message, usedTools: ['similar_products'], products };
  }

  const lastUser = [...messages].reverse().find((m) => m.role === 'user');
  const lastQuery = lastUser?.content ?? '';

  const directIntent = detectDirectSearchIntent(lastQuery);
  if (directIntent) {
    const products = await runDirectSearchIntent(directIntent);
    const message =
      products.length > 0
        ? directSearchIntro(directIntent, locale, products.length)
        : locale === 'ar'
          ? 'لم أجد منتجات مطابقة. جرّب صياغة أخرى أو تصفح الكتالوج.'
          : locale === 'en'
            ? 'No matching products found. Try another wording or browse the catalog.'
            : 'Je n’ai pas trouvé de produits correspondants. Reformulez ou parcourez le catalogue.';
    return {
      message,
      usedTools: [`direct_${directIntent.kind}`],
      products: products.length ? products : undefined,
    };
  }

  const prefetched = await prefetchStoreContext(lastQuery);
  if (prefetched) {
    const direct = await callGroq(
      [
        { role: 'system', content: buildSystemPrompt(locale, prefetched) },
        ...trimHistory(messages),
      ],
      { useTools: false }
    );
    if (direct?.content?.trim()) {
      return { message: direct.content.trim(), usedTools: ['prefetch'] };
    }
  }

  const usedTools: string[] = [];
  const groqMessages: GroqMessage[] = [
    { role: 'system', content: buildSystemPrompt(locale) },
    ...trimHistory(messages),
  ];

  for (let i = 0; i < MAX_AGENT_ITERATIONS; i++) {
    const assistantMessage = await callGroq(groqMessages, { useTools: true });
    if (!assistantMessage) return null;

    const toolCalls = assistantMessage.tool_calls;
    if (!toolCalls?.length) {
      const content = assistantMessage.content?.trim();
      if (!content) return null;
      return {
        message: content,
        usedTools,
        products: collectedProducts.length ? collectedProducts : undefined,
      };
    }

    groqMessages.push({
      role: 'assistant',
      content: assistantMessage.content,
      tool_calls: toolCalls,
    });

    for (const toolCall of toolCalls) {
      usedTools.push(toolCall.function.name);

      let parsedArgs: Record<string, unknown> = {};
      try {
        parsedArgs = JSON.parse(toolCall.function.arguments || '{}');
      } catch {
        parsedArgs = {};
      }

      const toolResult = await executeTool(toolCall.function.name, parsedArgs);
      if (toolResult.products?.length) {
        mergeProducts(collectedProducts, toolResult.products);
      }

      groqMessages.push({
        role: 'tool',
        tool_call_id: toolCall.id,
        content: toolResult.content,
      });
    }
  }

  const finalMessage = await callGroq(groqMessages, { useTools: false, maxTokens: MAX_OUTPUT_TOKENS });
  if (!finalMessage?.content?.trim()) return null;

  return {
    message: finalMessage.content.trim(),
    usedTools,
    products: collectedProducts.length ? collectedProducts : undefined,
  };
}

export function sanitizeAIResponse(text: string): string {
  return text
    .replace(/^\s+/, '')
    .replace(/<[^>]*>/g, '')
    .replace(/javascript\s*:/gi, '')
    .replace(/\bon\w+\s*=\s*["'][^"']*["']/gi, '')
    .slice(0, 1500)
    .trim();
}

export { isProductQuery };
