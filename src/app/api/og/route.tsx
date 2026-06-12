import { ImageResponse } from 'next/og';

export const runtime = 'edge';

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const slug = searchParams.get('slug');

  if (!slug) {
    return new ImageResponse(
      (
        <div style={{ display: 'flex', background: '#0a0a0f', width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <div style={{ fontSize: 60, fontWeight: 900, color: '#f97316', letterSpacing: -2 }}>Thunder 3D</div>
            <div style={{ fontSize: 24, color: '#94a3b8', marginTop: 8 }}>Impression 3D Tunisie</div>
          </div>
        </div>
      ),
      { width: 1200, height: 630 },
    );
  }

  try {
    // Fetch product data from the Node.js API route instead of importing Prisma directly.
    // Prisma Client is ~1.7 MB which exceeds Vercel's 1 MB Edge Function size limit.
    const baseUrl = process.env.VERCEL_URL
      ? `https://${process.env.VERCEL_URL}`
      : process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

    const res = await fetch(`${baseUrl}/api/products/slug/${encodeURIComponent(slug)}`, {
      headers: { 'Content-Type': 'application/json' },
    });

    if (!res.ok) {
      return new ImageResponse(
        (
          <div style={{ display: 'flex', background: '#0a0a0f', width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ fontSize: 40, color: '#94a3b8' }}>Produit non trouve</div>
          </div>
        ),
        { width: 1200, height: 630 },
      );
    }

    const product = await res.json();

    const hasDiscount = product.originalPrice && product.originalPrice > product.price;
    const discountPct = hasDiscount ? Math.round(((product.originalPrice - product.price) / product.originalPrice) * 100) : 0;

    return new ImageResponse(
      (
        <div style={{ display: 'flex', background: 'linear-gradient(135deg, #0a0a0f 0%, #1a1025 50%, #0a0a0f 100%)', width: '100%', height: '100%', padding: 40 }}>
          <div style={{ display: 'flex', width: '100%', height: '100%', borderRadius: 24, overflow: 'hidden', border: '2px solid rgba(249, 115, 22, 0.3)' }}>
            {/* Left side - Product image */}
            <div style={{ display: 'flex', width: '45%', background: 'rgba(255,255,255,0.03)', alignItems: 'center', justifyContent: 'center', padding: 24 }}>
              {product.img ? (
                <img src={product.img} alt={product.name} style={{ maxWidth: '90%', maxHeight: '90%', objectFit: 'contain', borderRadius: 16 }} />
              ) : (
                <div style={{ fontSize: 120 }}>🖨️</div>
              )}
            </div>

            {/* Right side - Product info */}
            <div style={{ display: 'flex', flexDirection: 'column', width: '55%', padding: '32px 40px', justifyContent: 'center', gap: 16 }}>
              {/* Brand */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                <div style={{ fontSize: 14, fontWeight: 800, color: '#f97316', letterSpacing: 3, textTransform: 'uppercase' }}>Thunder 3D</div>
                <div style={{ fontSize: 12, color: '#64748b', textTransform: 'uppercase', letterSpacing: 1 }}>Impression 3D Tunisie</div>
              </div>

              {/* Badge */}
              {product.badge && (
                <div style={{ display: 'inline-flex', padding: '4px 12px', borderRadius: 999, background: 'rgba(249, 115, 22, 0.2)', border: '1px solid rgba(249, 115, 22, 0.4)', fontSize: 12, fontWeight: 700, color: '#f97316', width: 'fit-content' }}>
                  {product.badge}
                </div>
              )}

              {/* Product name */}
              <div style={{ fontSize: 36, fontWeight: 900, color: '#f1f5f9', lineHeight: 1.2, letterSpacing: -0.5 }}>
                {product.name.length > 40 ? product.name.substring(0, 40) + '...' : product.name}
              </div>

              {/* Category */}
              <div style={{ fontSize: 14, color: '#94a3b8', textTransform: 'capitalize' }}>
                {product.cat}
              </div>

              {/* Price */}
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginTop: 8 }}>
                <div style={{ fontSize: 48, fontWeight: 900, color: '#f97316' }}>
                  {product.price} TND
                </div>
                {hasDiscount && (
                  <>
                    <div style={{ fontSize: 24, color: '#64748b', textDecoration: 'line-through' }}>
                      {product.originalPrice} TND
                    </div>
                    <div style={{ padding: '4px 10px', borderRadius: 999, background: 'rgba(239, 68, 68, 0.2)', border: '1px solid rgba(239, 68, 68, 0.4)', fontSize: 14, fontWeight: 800, color: '#ef4444' }}>
                      -{discountPct}%
                    </div>
                  </>
                )}
              </div>

              {/* CTA */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 12 }}>
                <div style={{ padding: '10px 24px', borderRadius: 12, background: 'linear-gradient(135deg, #f97316, #ea580c)', fontSize: 16, fontWeight: 800, color: 'white' }}>
                  Commander maintenant
                </div>
                <div style={{ fontSize: 12, color: '#64748b' }}>Paiement a la livraison</div>
              </div>

              {/* Delivery */}
              <div style={{ fontSize: 12, color: '#22c55e', marginTop: 4 }}>
                🚚 Livraison toute Tunisie | 💰 Paiement a la livraison
              </div>
            </div>
          </div>
        </div>
      ),
      { width: 1200, height: 630 },
    );
  } catch {
    return new ImageResponse(
      (
        <div style={{ display: 'flex', background: '#0a0a0f', width: '100%', height: '100%', alignItems: 'center', justifyContent: 'center' }}>
          <div style={{ fontSize: 60, fontWeight: 900, color: '#f97316', letterSpacing: -2 }}>Thunder 3D</div>
        </div>
      ),
      { width: 1200, height: 630 },
    );
  }
}
