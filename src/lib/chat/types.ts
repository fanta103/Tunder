export type ChatRole = 'user' | 'assistant' | 'system' | 'tool';

export interface ChatMessage {
  role: ChatRole;
  content: string;
  tool_call_id?: string;
}

export interface ToolCall {
  id: string;
  name: string;
  arguments: string;
}

export interface GroqMessage {
  role: string;
  content: string | null;
  tool_calls?: Array<{
    id: string;
    type: 'function';
    function: { name: string; arguments: string };
  }>;
  tool_call_id?: string;
}

export type ChatLocale = 'fr' | 'ar' | 'en';

export interface AgentResult {
  message: string;
  usedTools: string[];
  products?: ChatProduct[];
}

export interface ChatProduct {
  name: string;
  nameAr?: string | null;
  slug: string;
  category: string;
  price: number;
  originalPrice?: number | null;
  img: string;
  stock: number;
  inStock: boolean;
  lowStock: boolean;
}

export interface AgentOptions {
  messages: ChatMessage[];
  locale?: ChatLocale;
  similarToSlug?: string;
}
