'use client';

import { useState, useEffect, useCallback } from 'react';
import { X, Mail, Percent, CheckCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useStore } from '@/lib/store';
import { useI18n } from '@/lib/i18n';

export function AbandonedCartPopup() {
  const { cart, getCartTotal, getCartCount } = useStore();
  const { t } = useI18n();
  const [visible, setVisible] = useState(false);
  const [dismissed, setDismissed] = useState(false);
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const cartCount = getCartCount();
  const cartTotal = getCartTotal();

  // Show popup after 30 seconds if cart has items and user hasn't dismissed
  useEffect(() => {
    // Check if user has permanently dismissed
    const dontShow = localStorage.getItem('thunder3d-no-abandoned-popup');
    if (dontShow === 'true') return;

    if (cartCount === 0 || dismissed) return;

    const timer = setTimeout(() => {
      setVisible(true);
    }, 30000); // 30 seconds

    return () => clearTimeout(timer);
  }, [cartCount, dismissed]);

  // Hide popup if cart becomes empty
  useEffect(() => {
    if (cartCount === 0) {
      setVisible(false);
    }
  }, [cartCount]);

  const handleDismiss = useCallback(() => {
    setVisible(false);
    setDismissed(true);
  }, []);

  const handleDontShowAgain = useCallback(() => {
    localStorage.setItem('thunder3d-no-abandoned-popup', 'true');
    setVisible(false);
    setDismissed(true);
  }, []);

  const handleSubmit = async () => {
    if (!email.trim() || !email.includes('@')) return;

    setSubmitting(true);
    try {
      const items = cart.map((item) => ({
        name: item.name,
        color: item.color,
        quantity: item.quantity,
        price: item.price,
      }));

      await fetch('/api/abandoned-carts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          email: email.trim(),
          items,
          total: cartTotal,
        }),
      });

      setSubmitted(true);
    } catch {
      // Silently fail - don't bother the user
    } finally {
      setSubmitting(false);
    }
  };

  if (!visible) return null;

  return (
    <div className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-6 sm:bottom-6 z-[60] max-w-sm mx-auto sm:mx-0">
      <div className="bg-card border border-thunder-accent/30 rounded-xl shadow-2xl p-4 sm:p-5 animate-in slide-in-from-bottom-4 duration-300">
        <button
          onClick={handleDismiss}
          className="absolute top-2 right-2 text-thunder-dimmed hover:text-foreground transition-colors"
          aria-label={t('cart.close')}
        >
          <X className="h-4 w-4" />
        </button>

        {submitted ? (
          <div className="text-center space-y-2 py-2">
            <div className="h-10 w-10 rounded-full bg-green-500/15 flex items-center justify-center mx-auto">
              <CheckCircle className="h-5 w-5 text-green-500" />
            </div>
            <p className="text-sm font-semibold text-foreground">{t('cartpopup.success')}</p>
            <p className="text-xs text-thunder-dimmed">-10%: <span className="font-bold text-thunder-accent">THUNDER10</span></p>
            <Button
              size="sm"
              variant="ghost"
              className="text-xs text-thunder-dimmed mt-1"
              onClick={handleDismiss}
            >
              {t('cart.close')}
            </Button>
          </div>
        ) : (
          <div className="space-y-3">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-full bg-thunder-accent/20 flex items-center justify-center shrink-0">
                <Percent className="h-4 w-4 text-thunder-accent" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-foreground">{t('cartpopup.title')}</h3>
                <p className="text-xs text-thunder-dimmed">{t('cartpopup.description')}</p>
              </div>
            </div>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <Mail className="absolute left-2.5 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-thunder-dimmed" />
                <Input
                  type="email"
                  placeholder={t('cartpopup.email')}
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
                  className="pl-8 h-9 text-xs bg-background border-border"
                />
              </div>
              <Button
                size="sm"
                className="h-9 bg-thunder-accent hover:bg-thunder-accent-light text-white text-xs shrink-0 gap-1"
                onClick={handleSubmit}
                disabled={submitting || !email.trim() || !email.includes('@')}
              >
                {submitting ? <Loader2 className="h-3 w-3 animate-spin" /> : null}
                {submitting ? '...' : '-10%'}
              </Button>
            </div>

            <button
              onClick={handleDontShowAgain}
              className="block mx-auto text-[10px] text-thunder-dimmed hover:text-foreground transition-colors"
            >
              {t('cartpopup.noShowAgain')}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
