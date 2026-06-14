import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { isAdminAuthenticated } from '@/lib/session';

// Brevo API key for sending emails
const BREVO_API_KEY = process.env.BREVO_API_KEY || '';
const GMAIL_USER = process.env.GMAIL_USER || process.env.GMAIL_USER_FALLBACK || 'zitounalab1997@gmail.com';

function sanitizeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');
}

function escapeHtml(input: string): string {
  return input
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

// POST: Send recovery email for a specific abandoned cart
export async function POST(request: NextRequest) {
  try {
    // Admin authentication
    const adminSecret = process.env.ADMIN_SECRET || '';
    const authHeader = request.headers.get('authorization');
    const cookieToken = request.cookies.get('stock_token')?.value;

    if (!isAdminAuthenticated(authHeader, cookieToken, adminSecret)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const { cartId, discountCode } = body;

    if (!cartId) {
      return NextResponse.json({ error: 'Missing cartId' }, { status: 400 });
    }

    const cart = await db.abandonedCart.findUnique({ where: { id: cartId } });

    if (!cart) {
      return NextResponse.json({ error: 'Abandoned cart not found' }, { status: 404 });
    }

    if (cart.recovered) {
      return NextResponse.json({ error: 'Cart already recovered' }, { status: 400 });
    }

    if (cart.emailSent) {
      return NextResponse.json({ error: 'Recovery email already sent' }, { status: 400 });
    }

    // Generate discount code if not provided, sanitize if provided
    const code = discountCode ? sanitizeHtml(String(discountCode)) : `THUNDER10`;

    // Parse cart items
    let itemsHtml = '';
    try {
      const items = typeof cart.items === 'string' ? JSON.parse(cart.items) : cart.items;
      if (Array.isArray(items)) {
        itemsHtml = items.map((item: any) =>
          `<tr>
            <td style="padding:8px 12px;border-bottom:1px solid #eee;">${escapeHtml(item.name || 'Produit')}</td>
            <td style="padding:8px 12px;border-bottom:1px solid #eee;text-align:center;">${escapeHtml(String(item.quantity || 1))}</td>
            <td style="padding:8px 12px;border-bottom:1px solid #eee;text-align:right;">${escapeHtml(String(item.price || 0))} TND</td>
          </tr>`
        ).join('');
      }
    } catch {
      itemsHtml = '<tr><td colspan="3" style="padding:8px 12px;">Produits dans votre panier</td></tr>';
    }

    const recoveryHtml = `
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"></head>
    <body style="margin:0;padding:0;background:#f4f4f4;font-family:Arial,sans-serif;">
      <div style="max-width:600px;margin:30px auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,0.08);">
        <div style="background:linear-gradient(135deg,#f59e0b,#d97706);padding:28px 30px;text-align:center;">
          <h1 style="margin:0;color:#fff;font-size:24px;font-weight:800;">Thunder 3D</h1>
          <p style="margin:6px 0 0;color:#fff;opacity:0.9;font-size:14px;">Votre panier vous attend !</p>
        </div>
        <div style="padding:24px 30px;">
          <p style="margin:0 0 16px;font-size:15px;color:#333;">Bonjour${cart.name ? ` ${escapeHtml(cart.name)}` : ''},</p>
          <p style="margin:0 0 20px;font-size:14px;color:#555;">Vous avez des articles dans votre panier. Utilisez le code ci-dessous pour obtenir <strong>-10% sur votre commande</strong> :</p>
          <div style="background:#fffbeb;border:2px dashed #f59e0b;border-radius:8px;padding:16px;text-align:center;margin:0 0 20px;">
            <p style="margin:0 0 4px;font-size:12px;color:#92400e;">Votre code de réduction</p>
            <p style="margin:0;font-size:24px;font-weight:800;color:#d97706;letter-spacing:2px;">${escapeHtml(code)}</p>
          </div>
          <table style="width:100%;border-collapse:collapse;font-size:13px;color:#444;">
            <thead>
              <tr style="background:#f9fafb;">
                <th style="padding:10px 14px;text-align:left;border-bottom:2px solid #e5e7eb;">Produit</th>
                <th style="padding:10px 14px;text-align:center;border-bottom:2px solid #e5e7eb;">Qté</th>
                <th style="padding:10px 14px;text-align:right;border-bottom:2px solid #e5e7eb;">Prix</th>
              </tr>
            </thead>
            <tbody>${itemsHtml}</tbody>
          </table>
          <div style="text-align:right;margin-top:12px;font-size:16px;font-weight:700;color:#d97706;">
            Total : ${escapeHtml(String(cart.total))} TND
          </div>
          <div style="text-align:center;margin:24px 0 0;">
            <a href="https://thunder3d.vercel.app" style="background:linear-gradient(135deg,#f59e0b,#d97706);color:#fff;padding:12px 32px;border-radius:8px;text-decoration:none;font-weight:600;font-size:15px;display:inline-block;">Retrouver mon panier</a>
          </div>
        </div>
        <div style="padding:18px 30px;text-align:center;font-size:12px;color:#999;border-top:1px solid #eee;">
          Thunder 3D — ${new Date().toLocaleString('fr-FR', { timeZone: 'Africa/Tunis' })}
        </div>
      </div>
    </body>
    </html>`;

    // Send email via Brevo API
    let emailSent = false;
    if (BREVO_API_KEY) {
      try {
        const response = await fetch('https://api.brevo.com/v3/smtp/email', {
          method: 'POST',
          headers: {
            'api-key': BREVO_API_KEY,
            'Content-Type': 'application/json',
            'Accept': 'application/json',
          },
          body: JSON.stringify({
            sender: { name: 'Thunder 3D', email: GMAIL_USER },
            to: [{ email: cart.email, name: cart.name || cart.email.split('@')[0] }],
            subject: 'Votre panier vous attend ! -10% sur Thunder 3D 🔥',
            htmlContent: recoveryHtml,
          }),
        });

        if (response.ok) {
          emailSent = true;
          console.log('[Recovery] Email sent to', cart.email);
        } else {
          const data = await response.json();
          console.error('[Recovery] Brevo failed:', response.status, JSON.stringify(data));
        }
      } catch (error: any) {
        console.error('[Recovery] Email error:', error.message);
      }
    }

    // Update the abandoned cart record
    await db.abandonedCart.update({
      where: { id: cartId },
      data: { emailSent },
    });

    return NextResponse.json({
      success: true,
      emailSent,
      discountCode: code,
    });
  } catch (error: any) {
    console.error('Error sending recovery email:', error);
    return NextResponse.json({ error: 'Failed to send recovery email', details: 'Internal error' }, { status: 500 });
  }
}
