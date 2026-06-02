// Facebook Pixel event tracking
export function trackFBEvent(eventName: string, params?: Record<string, unknown>) {
  if (typeof window !== 'undefined' && (window as any).fbq) {
    (window as any).fbq('track', eventName, params);
  }
}

// Google Analytics event tracking
export function trackGAEvent(eventName: string, params?: Record<string, unknown>) {
  if (typeof window !== 'undefined' && (window as any).gtag) {
    (window as any).gtag('event', eventName, params);
  }
}

// E-commerce specific events
export function trackViewContent(product: { id: number; name: string; price: number; category: string }) {
  trackFBEvent('ViewContent', {
    content_ids: [product.id.toString()],
    content_name: product.name,
    content_type: 'product',
    value: product.price,
    currency: 'TND',
  });
  trackGAEvent('view_item', {
    items: [{ item_id: product.id.toString(), item_name: product.name, price: product.price / 100, currency: 'TND', item_category: product.category }],
  });
}

export function trackAddToCart(product: { id: number; name: string; price: number; quantity: number }) {
  trackFBEvent('AddToCart', {
    content_ids: [product.id.toString()],
    content_name: product.name,
    value: product.price,
    currency: 'TND',
    num_items: product.quantity,
  });
  trackGAEvent('add_to_cart', {
    items: [{ item_id: product.id.toString(), item_name: product.name, price: product.price / 100, currency: 'TND', quantity: product.quantity }],
  });
}

export function trackInitiateCheckout(total: number, numItems: number) {
  trackFBEvent('InitiateCheckout', {
    value: total,
    currency: 'TND',
    num_items: numItems,
  });
  trackGAEvent('begin_checkout', {
    value: total / 100,
    currency: 'TND',
    items: [],
  });
}

export function trackPurchase(orderId: string, total: number) {
  trackFBEvent('Purchase', {
    value: total,
    currency: 'TND',
    order_id: orderId,
  });
  trackGAEvent('purchase', {
    transaction_id: orderId,
    value: total / 100,
    currency: 'TND',
  });
}
