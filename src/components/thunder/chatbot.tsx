'use client';

import { useState, useRef, useEffect, useMemo, useCallback } from 'react';
import { Bot, X, Send, Loader2, Sparkles, ShoppingCart, Truck, Gift, CheckCircle2, Search } from 'lucide-react';
import { useI18n } from '@/lib/i18n';
import { useChatStore } from '@/lib/chat-store';
import { ChatProductCards } from '@/components/thunder/chat-product-cards';
import type { ChatProduct } from '@/lib/chat/types';

interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  products?: ChatProduct[];
  searchedProducts?: boolean;
}

interface SendOptions {
  similarTo?: string;
}

export function Chatbot() {
  const { isOpen, setOpen, pendingSimilar, clearPending } = useChatStore();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [hasGreeted, setHasGreeted] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const pendingHandled = useRef(false);
  const { t, locale } = useI18n();

  const quickActions = useMemo(
    () => [
      { icon: Gift, label: t('chat.quickGift'), prompt: t('chat.quickGiftPrompt') },
      { icon: ShoppingCart, label: t('chat.quickOrder'), prompt: t('chat.quickOrderPrompt') },
      { icon: Truck, label: t('chat.quickDelivery'), prompt: t('chat.quickDeliveryPrompt') },
    ],
    [t]
  );

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  useEffect(() => {
    scrollToBottom();
  }, [messages, isLoading, isSearching]);

  useEffect(() => {
    if (isOpen && !hasGreeted) {
      setHasGreeted(true);
      setMessages([{ role: 'assistant', content: t('chat.greeting') }]);
    }
  }, [isOpen, hasGreeted, t]);

  const sendMessage = useCallback(
    async (text: string, options: SendOptions = {}) => {
      if ((!text.trim() && !options.similarTo) || isLoading) return;

      const userText = text.trim();
      setInput('');
      setIsLoading(true);
      setIsSearching(
        Boolean(options.similarTo || /produit|product|cadeau|gift|similar|semblable|منتج|هدية|مشابه/i.test(userText))
      );

      setMessages((prev) => {
        const nextMessages: ChatMessage[] = [...prev, { role: 'user', content: userText }];

        void (async () => {
          try {
            const chatPayload = (() => {
              let start = 0;
              while (start < nextMessages.length && nextMessages[start].role === 'assistant') start++;
              return nextMessages.slice(start);
            })();

            const res = await fetch('/api/chat', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                messages: chatPayload.map((m) => ({ role: m.role, content: m.content })),
                locale,
                similarTo: options.similarTo,
              }),
            });

            const data = await res.json();

            if (!res.ok) {
              throw new Error(data.error || 'Request failed');
            }

            setMessages((current) => [
              ...current,
              {
                role: 'assistant',
                content: data.message,
                products: data.products?.length ? data.products : undefined,
                searchedProducts: data.searchedProducts,
              },
            ]);
          } catch {
            setMessages((current) => [...current, { role: 'assistant', content: t('chat.error') }]);
          } finally {
            setIsLoading(false);
            setIsSearching(false);
            inputRef.current?.focus();
          }
        })();

        return nextMessages;
      });
    },
    [isLoading, locale, t]
  );

  useEffect(() => {
    if (!isOpen || !pendingSimilar || pendingHandled.current || !hasGreeted) return;

    pendingHandled.current = true;
    const { slug, name } = pendingSimilar;
    clearPending();

    const prompt = t('chat.similarPrompt').replace('{name}', name);
    sendMessage(prompt, { similarTo: slug });
  }, [isOpen, pendingSimilar, hasGreeted, clearPending, sendMessage, t]);

  useEffect(() => {
    if (!isOpen) {
      pendingHandled.current = false;
    }
  }, [isOpen]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    sendMessage(input);
  };

  return (
    <>
      {isOpen && (
        <div className="fixed bottom-24 right-3 sm:bottom-28 sm:right-6 z-50 w-[calc(100vw-1.5rem)] sm:w-[400px] h-[70vh] sm:h-[520px] flex flex-col rounded-2xl border border-border bg-background shadow-2xl overflow-hidden animate-scaleIn">
          <div className="flex items-center justify-between px-4 py-3 bg-thunder-accent text-white">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-full bg-white/20 flex items-center justify-center">
                <Sparkles className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-bold">{t('chat.title')}</p>
                <p className="text-[10px] text-white/70">{t('chat.subtitle')}</p>
              </div>
            </div>
            <button
              onClick={() => setOpen(false)}
              className="h-7 w-7 rounded-full hover:bg-white/20 flex items-center justify-center transition-colors"
              aria-label={t('product.cancel')}
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 overflow-y-auto p-3 space-y-3 bg-muted/20">
            {messages.map((msg, i) => (
              <div key={i} className={`flex flex-col ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
                {msg.role === 'user' ? (
                  <div className="max-w-[88%] rounded-2xl rounded-br-md bg-foreground text-background px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap shadow-sm">
                    {msg.content}
                  </div>
                ) : (
                  <div className="w-full max-w-[95%] space-y-2">
                    {msg.searchedProducts && (
                      <div className="flex items-center gap-1.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1.5 w-fit">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                        <span className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                          {t('chat.searchComplete')}
                        </span>
                      </div>
                    )}

                    {msg.products && msg.products.length > 0 && (
                      <ChatProductCards products={msg.products} />
                    )}

                    <div className="rounded-2xl rounded-bl-md bg-card border border-border px-3.5 py-2.5 text-sm leading-relaxed whitespace-pre-wrap text-foreground shadow-sm">
                      {msg.content}
                    </div>
                  </div>
                )}
              </div>
            ))}

            {isLoading && (
              <div className="flex flex-col items-start gap-2">
                {isSearching && (
                  <div className="flex items-center gap-1.5 rounded-lg bg-thunder-accent/10 border border-thunder-accent/20 px-2.5 py-1.5">
                    <Search className="h-3.5 w-3.5 text-thunder-accent animate-pulse" />
                    <span className="text-[11px] font-medium text-thunder-accent">{t('chat.searching')}</span>
                  </div>
                )}
                <div className="bg-card border border-border rounded-2xl rounded-bl-md px-4 py-3 flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin text-thunder-accent" />
                  <span className="text-xs text-thunder-dimmed">{t('chat.loading')}</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {messages.length <= 1 && !isLoading && (
            <div className="px-3 pb-2 flex gap-1.5 overflow-x-auto scrollbar-none bg-muted/20">
              {quickActions.map((action) => (
                <button
                  key={action.label}
                  onClick={() => sendMessage(action.prompt)}
                  className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium bg-thunder-accent/10 text-thunder-accent hover:bg-thunder-accent/20 transition-colors border border-thunder-accent/20"
                >
                  <action.icon className="h-3 w-3" />
                  {action.label}
                </button>
              ))}
            </div>
          )}

          <form onSubmit={handleSubmit} className="flex items-center gap-2 p-3 border-t border-border bg-card/80 backdrop-blur-sm">
            <input
              ref={inputRef}
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t('chat.placeholder')}
              maxLength={500}
              className="flex-1 h-10 px-3 rounded-full bg-background border border-border text-sm focus:outline-none focus:border-thunder-accent transition-colors"
              disabled={isLoading}
            />
            <button
              type="submit"
              disabled={!input.trim() || isLoading}
              className="h-10 w-10 rounded-full bg-thunder-accent text-white flex items-center justify-center hover:bg-thunder-accent-light transition-colors disabled:opacity-40 disabled:cursor-not-allowed shrink-0"
              aria-label={t('chat.send')}
            >
              <Send className="h-4 w-4" />
            </button>
          </form>
        </div>
      )}

      <button
        onClick={() => setOpen(!isOpen)}
        className="fixed bottom-24 right-3 sm:bottom-28 sm:right-6 z-50 h-12 w-12 sm:h-14 sm:w-14 rounded-full bg-thunder-accent text-white shadow-lg hover:bg-thunder-accent-light hover:scale-110 active:scale-95 transition-all flex items-center justify-center"
        aria-label={t('chat.title')}
      >
        {isOpen ? <X className="h-5 w-5 sm:h-6 sm:w-6" /> : <Bot className="h-5 w-5 sm:h-6 sm:w-6" />}
      </button>
    </>
  );
}
