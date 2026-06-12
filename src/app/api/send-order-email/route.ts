import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import nodemailer from 'nodemailer';

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function formatItemsHtml(items: { name: string; color: string; quantity: number; price: number; total: number }[]): string {
  return items
    .map(
      (item) => `
      <tr>
        <td style="padding:10px 14px;border-bottom:1px solid #eee;">${escapeHtml(item.name)}</td>
        <td style="padding:10px 14px;border-bottom:1px solid #eee;text-align:center;">${escapeHtml(item.color)}</td>
        <td style="padding:10px 14px;border-bottom:1px solid #eee;text-align:center;">${item.quantity}</td>
        <td style="padding:10px 14px;border-bottom:1px solid #eee;text-align:right;">${item.price} TND</td>
        <td style="padding:10px 14px;border-bottom:1px solid #eee;text-align:right;font-weight:600;">${item.total} TND</td>
      </tr>`
    )
    .join('');
}

// ============================================================
// EMAIL CONFIGURATION
// ============================================================
const GMAIL_USER = process.env.GMAIL_USER || 'zitounalab1997@gmail.com';
const GMAIL_APP_PASSWORD = process.env.GMAIL_APP_PASSWORD || '';
const RESEND_API_KEY = process.env.RESEND_API_KEY || '';
const BREVO_API_KEY = process.env.BREVO_API_KEY || '';

// Validate at least one email service is configured
if (!RESEND_API_KEY && !BREVO_API_KEY && !GMAIL_APP_PASSWORD) {
  console.warn('[Email] WARNING: No email service configured. Set RESEND_API_KEY, BREVO_API_KEY, or GMAIL_APP_PASSWORD.');
}

const SHOP_EMAIL = 'zitounalab1997@gmail.com';

// ============================================================
// METHOD 1: Resend API (HTTPS port 443 - works on Railway)
// Can ONLY send to the verified email (zitounalab1997@gmail.com)
// ============================================================
async function sendViaResend(to: string, subject: string, html: string, replyTo?: string): Promise<boolean> {
  try {
    const body: Record<string, unknown> = {
      from: 'Thunder 3D <onboarding@resend.dev>',
      to: [to],
      subject,
      html,
    };
    if (replyTo) {
      body.reply_to = replyTo;
    }

    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });

    const data = await response.json();
    if (response.ok) {
      console.log('[Resend] Sent to', to, '- ID:', data.id);
      return true;
    } else {
      console.error('[Resend] Failed:', response.status, data.message);
      return false;
    }
  } catch (error: any) {
    console.error('[Resend] Error:', error.message);
    return false;
  }
}

// ============================================================
// METHOD 2: Brevo API (HTTPS port 443 - works on Railway)
// Can send to ANY email address - no domain verification needed!
// Free: 300 emails/day
// ============================================================
async function sendViaBrevo(to: string, subject: string, html: string, replyTo?: string): Promise<boolean> {
  if (!BREVO_API_KEY) {
    console.error('[Brevo] No API key configured');
    return false;
  }

  try {
    const body: Record<string, unknown> = {
      sender: { name: 'Thunder 3D', email: GMAIL_USER },
      to: [{ email: to, name: to.split('@')[0] }],
      subject,
      htmlContent: html,
    };
    if (replyTo) {
      body.replyTo = { email: replyTo, name: 'Thunder 3D' };
    }

    const response = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': BREVO_API_KEY,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(body),
    });

    const data = await response.json();
    if (response.ok) {
      console.log('[Brevo] Sent to', to, '- ID:', data.messageId);
      return true;
    } else {
      console.error('[Brevo] Failed:', response.status, JSON.stringify(data));
      return false;
    }
  } catch (error: any) {
    console.error('[Brevo] Error:', error.message);
    return false;
  }
}

// ============================================================
// METHOD 3: Gmail SMTP (may be blocked on Railway)
// Can send to ANY email address
// ============================================================
async function sendViaGmailSmtp(to: string, subject: string, html: string, replyTo?: string): Promise<boolean> {
  const configs = [
    { host: 'smtp.gmail.com', port: 465, secure: true, label: '465/SSL' },
    { host: 'smtp.gmail.com', port: 587, secure: false, requireTLS: true, label: '587/STARTTLS' },
  ];

  for (const config of configs) {
    try {
      const transportOptions: Record<string, unknown> = {
        host: config.host,
        port: config.port,
        secure: config.secure,
        auth: { user: GMAIL_USER, pass: GMAIL_APP_PASSWORD },
        connectionTimeout: 10000,
        greetingTimeout: 8000,
        socketTimeout: 10000,
      };
      if (config.requireTLS) {
        transportOptions.requireTLS = true;
      }

      const transporter = nodemailer.createTransport(transportOptions);
      const mailOptions: Record<string, unknown> = {
        from: `Thunder 3D <${GMAIL_USER}>`,
        to,
        subject,
        html,
      };
      if (replyTo) {
        mailOptions.replyTo = replyTo;
      }

      const info = await transporter.sendMail(mailOptions as nodemailer.SendMailOptions);
      console.log(`[Gmail ${config.label}] Sent to`, to, '- MessageId:', info.messageId);
      transporter.close();
      return true;
    } catch (error: any) {
      console.error(`[Gmail ${config.label}] Failed:`, error.message);
    }
  }
  return false;
}

// ============================================================
// INPUT VALIDATION HELPERS
// ============================================================
function validateString(value: unknown, fieldName: string, maxLength: number): string {
  if (!value || typeof value !== 'string' || value.trim().length === 0) {
    throw new Error(`${fieldName} est requis`);
  }
  if (value.length > maxLength) {
    throw new Error(`${fieldName} doit contenir ${maxLength} caractères ou moins`);
  }
  return value.trim();
}

function validatePhone(value: unknown): string {
  if (!value || typeof value !== 'string' || !/^[0-9+\-\s()]{6,20}$/.test(value)) {
    throw new Error('Numéro de téléphone invalide');
  }
  return value.trim();
}

function validateEmail(value: unknown): string | null {
  if (!value || typeof value !== 'string') return null;
  const trimmed = value.trim();
  if (trimmed.length === 0) return null;
  if (trimmed.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    throw new Error('Adresse email invalide');
  }
  return trimmed;
}

function validatePositiveInt(value: unknown, fieldName: string): number {
  const num = parseInt(String(value));
  if (isNaN(num) || num < 0) {
    throw new Error(`${fieldName} doit être un nombre positif`);
  }
  return num;
}

// ============================================================
// MAIN HANDLER
// ============================================================

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      customerName, customerPhone, customerEmail, customerAddress,
      customerCity, customerRegion, customerPostalCode, customerStreet,
      customerZone, items, subtotal, deliveryFee, total, source
    } = body;

    // Validate required fields
    const name = validateString(customerName, 'Nom du client', 100);
    const phone = validatePhone(customerPhone);
    const email = validateEmail(customerEmail);

    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json({ error: 'La commande doit contenir au moins un article' }, { status: 400 });
    }

    if (items.length > 50) {
      return NextResponse.json({ error: 'La commande ne peut pas contenir plus de 50 articles' }, { status: 400 });
    }

    // Validate each item
    for (let i = 0; i < items.length; i++) {
      const item = items[i];
      if (!item.name || typeof item.name !== 'string' || item.name.trim().length === 0) {
        return NextResponse.json({ error: `Article ${i + 1}: nom requis` }, { status: 400 });
      }
      if (item.name.length > 200) {
        return NextResponse.json({ error: `Article ${i + 1}: nom trop long` }, { status: 400 });
      }
      if (!item.quantity || typeof item.quantity !== 'number' || item.quantity < 1 || item.quantity > 100) {
        return NextResponse.json({ error: `Article ${i + 1}: quantité invalide (1-100)` }, { status: 400 });
      }
      if (typeof item.price !== 'number' || item.price < 0 || item.price > 10000) {
        return NextResponse.json({ error: `Article ${i + 1}: prix invalide` }, { status: 400 });
      }
    }

    const subtotalNum = validatePositiveInt(subtotal, 'Sous-total');
    const deliveryFeeNum = validatePositiveInt(deliveryFee, 'Frais de livraison');
    const totalNum = validatePositiveInt(total, 'Total');

    if (totalNum < subtotalNum) {
      return NextResponse.json({ error: 'Le total ne peut pas être inférieur au sous-total' }, { status: 400 });
    }

    // Server-side price verification — prevent price manipulation
    const productIds = items.map((item: any) => item.id).filter((id: any) => id != null);
    if (productIds.length > 0) {
      const dbProducts = await db.product.findMany({
        where: { id: { in: productIds } },
        select: { id: true, price: true, stock: true },
      });
      const priceMap = new Map(dbProducts.map(p => [p.id, p.price]));
      const stockMap = new Map(dbProducts.map(p => [p.id, p.stock]));

      let calculatedSubtotal = 0;
      for (const item of items) {
        if (item.id != null) {
          const realPrice = priceMap.get(item.id);
          if (realPrice !== undefined && item.price !== realPrice) {
            return NextResponse.json({ error: 'Price mismatch detected. Please refresh and try again.' }, { status: 400 });
          }
          const availableStock = stockMap.get(item.id);
          if (availableStock !== undefined && availableStock < item.quantity) {
            return NextResponse.json({ error: `Stock insuffisant pour ${item.name || 'produit'}` }, { status: 400 });
          }
          calculatedSubtotal += (realPrice || item.price) * item.quantity;
        } else {
          calculatedSubtotal += item.price * item.quantity;
        }
      }

      if (Math.abs(calculatedSubtotal - subtotalNum) > 1) {
        return NextResponse.json({ error: 'Erreur de calcul du sous-total. Veuillez rafraîchir la page.' }, { status: 400 });
      }
      const calculatedTotal = calculatedSubtotal + deliveryFeeNum;
      if (Math.abs(calculatedTotal - totalNum) > 1) {
        return NextResponse.json({ error: 'Erreur de calcul du total. Veuillez rafraîchir la page.' }, { status: 400 });
      }

      // Decrement stock atomically
      for (const item of items) {
        if (item.id != null && item.quantity > 0) {
          await db.product.update({
            where: { id: item.id },
            data: { stock: { decrement: item.quantity } },
          });
        }
      }
    }

    const settings = await db.siteSetting.findUnique({ where: { id: 1 } });
    const shopEmail = settings?.email || SHOP_EMAIL;

    // Save order in database first
    const order = await db.order.create({
      data: {
        customerName: name,
        customerPhone: phone,
        customerZone: (customerZone || customerAddress || 'Non précisée').slice(0, 200),
        items: JSON.stringify(items),
        subtotal: subtotalNum,
        deliveryFee: deliveryFeeNum,
        total: totalNum,
        status: 'pending',
      },
    });

    // Build common HTML parts
    const itemsHtml = formatItemsHtml(items);
    const deliveryLabel = deliveryFee === 0 ? 'Gratuite' : `${deliveryFee} TND`;
    const fullAddress = customerStreet && customerCity
      ? `${customerStreet}, ${customerCity}${customerRegion ? `, ${customerRegion}` : ''}${customerPostalCode ? ` ${customerPostalCode}` : ''}`
      : customerAddress || 'Non précisée';

    const orderDetailsHtml = `
      <table style="width:100%;border-collapse:collapse;font-size:13px;color:#444;">
        <thead>
          <tr style="background:#f9fafb;">
            <th style="padding:10px 14px;text-align:left;border-bottom:2px solid #e5e7eb;">Produit</th>
            <th style="padding:10px 14px;text-align:center;border-bottom:2px solid #e5e7eb;">Couleur</th>
            <th style="padding:10px 14px;text-align:center;border-bottom:2px solid #e5e7eb;">Qté</th>
            <th style="padding:10px 14px;text-align:right;border-bottom:2px solid #e5e7eb;">Prix</th>
            <th style="padding:10px 14px;text-align:right;border-bottom:2px solid #e5e7eb;">Total</th>
          </tr>
        </thead>
        <tbody>${itemsHtml}</tbody>
      </table>`;

    const totalsHtml = `
      <table style="width:100%;font-size:14px;color:#555;">
        <tr><td style="padding:4px 0;">Sous-total</td><td style="text-align:right;">${subtotal} TND</td></tr>
        <tr><td style="padding:4px 0;">Livraison</td><td style="text-align:right;">${deliveryLabel}</td></tr>
        <tr style="font-size:18px;font-weight:700;color:#d97706;">
          <td style="padding:8px 0;border-top:2px solid #e5e7eb;">Total</td>
          <td style="text-align:right;border-top:2px solid #e5e7eb;">${total} TND</td>
        </tr>
      </table>`;

    // ==========================================
    // Email 1: Shop notification
    // ==========================================
    const shopEmailHtml = `
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"></head>
    <body style="margin:0;padding:0;background:#f4f4f4;font-family:Arial,sans-serif;">
      <div style="max-width:600px;margin:30px auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,0.08);">
        <div style="background:linear-gradient(135deg,#f59e0b,#d97706);padding:28px 30px;text-align:center;">
          <h1 style="margin:0;color:#fff;font-size:24px;font-weight:800;">Thunder 3D</h1>
          <p style="margin:6px 0 0;color:#fff;opacity:0.9;font-size:14px;">Nouvelle commande #${order.id}</p>
        </div>
        <div style="padding:24px 30px;background:#fffbeb;border-bottom:1px solid #fde68a;">
          <h2 style="margin:0 0 12px;font-size:16px;color:#92400e;">Détails de facturation</h2>
          <table style="width:100%;font-size:14px;color:#444;">
            <tr><td style="padding:3px 0;width:140px;"><strong>Nom complet :</strong></td><td>${escapeHtml(name)}</td></tr>
            ${email ? `<tr><td style="padding:3px 0;"><strong>Email :</strong></td><td>${escapeHtml(email)}</td></tr>` : ''}
            <tr><td style="padding:3px 0;"><strong>Téléphone :</strong></td><td>${escapeHtml(phone)}</td></tr>
            <tr><td style="padding:3px 0;"><strong>Adresse :</strong></td><td>${escapeHtml(fullAddress)}</td></tr>
            ${customerCity ? `<tr><td style="padding:3px 0;"><strong>Ville :</strong></td><td>${escapeHtml(String(customerCity).slice(0, 100))}</td></tr>` : ''}
            ${customerRegion ? `<tr><td style="padding:3px 0;"><strong>Région :</strong></td><td>${escapeHtml(String(customerRegion).slice(0, 100))}</td></tr>` : ''}
            ${customerPostalCode ? `<tr><td style="padding:3px 0;"><strong>Code postal :</strong></td><td>${escapeHtml(String(customerPostalCode).slice(0, 20))}</td></tr>` : ''}
            ${customerZone ? `<tr><td style="padding:3px 0;"><strong>Zone livraison :</strong></td><td>${escapeHtml(String(customerZone).slice(0, 200))}</td></tr>` : ''}
            <tr><td style="padding:3px 0;"><strong>Source :</strong></td><td>${source === 'cart' ? 'Panier' : 'Produit unique'}</td></tr>
          </table>
        </div>
        <div style="padding:24px 30px;">
          <h2 style="margin:0 0 14px;font-size:16px;color:#333;">Détail de la commande</h2>
          ${orderDetailsHtml}
        </div>
        <div style="padding:16px 30px;background:#f9fafb;border-top:1px solid #e5e7eb;">
          ${totalsHtml}
        </div>
        <div style="padding:18px 30px;text-align:center;font-size:12px;color:#999;border-top:1px solid #eee;">
          Commande reçue via Thunder 3D — ${new Date().toLocaleString('fr-FR', { timeZone: 'Africa/Tunis' })}
        </div>
      </div>
    </body>
    </html>`;

    // ==========================================
    // Email 2: Customer confirmation
    // ==========================================
    const customerConfirmHtml = `
    <!DOCTYPE html>
    <html>
    <head><meta charset="utf-8"></head>
    <body style="margin:0;padding:0;background:#f4f4f4;font-family:Arial,sans-serif;">
      <div style="max-width:600px;margin:30px auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,0.08);">
        <div style="background:linear-gradient(135deg,#f59e0b,#d97706);padding:28px 30px;text-align:center;">
          <h1 style="margin:0;color:#fff;font-size:24px;font-weight:800;">Thunder 3D</h1>
          <p style="margin:6px 0 0;color:#fff;opacity:0.9;font-size:14px;">Confirmation de votre commande #${order.id}</p>
        </div>
        <div style="padding:24px 30px;">
          <p style="margin:0 0 16px;font-size:15px;color:#333;">Bonjour ${escapeHtml(name)},</p>
          <p style="margin:0 0 20px;font-size:14px;color:#555;">Nous avons bien reçu votre commande ! Voici un récapitulatif :</p>
          ${orderDetailsHtml}
        </div>
        <div style="padding:16px 30px;background:#f9fafb;border-top:1px solid #e5e7eb;">
          ${totalsHtml}
        </div>
        <div style="padding:20px 30px;text-align:center;background:#fffbeb;border-top:1px solid #fde68a;">
          <p style="margin:0 0 8px;font-size:14px;color:#92400e;font-weight:600;">Merci pour votre commande !</p>
          <p style="margin:0;font-size:12px;color:#a16207;">Nous vous contacterons bientôt pour confirmer votre commande. Paiement à la livraison.</p>
        </div>
        <div style="padding:18px 30px;text-align:center;font-size:12px;color:#999;border-top:1px solid #eee;">
          Thunder 3D — ${new Date().toLocaleString('fr-FR', { timeZone: 'Africa/Tunis' })}
        </div>
      </div>
    </body>
    </html>`;

    // ==========================================
    // SEND EMAILS
    // ==========================================

    // 1. Shop notification - Resend API (HTTPS, always works for verified email)
    const shopSent = await sendViaResend(
      shopEmail,
      `Nouvelle commande #${order.id} — ${name}`,
      shopEmailHtml,
      email || undefined
    );

    // 2. Customer confirmation - Brevo API first (HTTPS, sends to ANY email)
    //    Fallback: Gmail SMTP (may be blocked on Railway)
    let customerSent = false;
    let customerMethod = 'none';

    if (email) {
      // Try Brevo API first (HTTPS - works on Railway, sends to ANY email)
      const brevoSent = await sendViaBrevo(
        email,
        `Confirmation de commande #${order.id} — Thunder 3D`,
        customerConfirmHtml,
        shopEmail
      );

      if (brevoSent) {
        customerSent = true;
        customerMethod = 'Brevo API';
      } else {
        // Brevo failed or not configured - try Gmail SMTP
        const smtpSent = await sendViaGmailSmtp(
          email,
          `Confirmation de commande #${order.id} — Thunder 3D`,
          customerConfirmHtml,
          shopEmail
        );

        if (smtpSent) {
          customerSent = true;
          customerMethod = 'Gmail SMTP';
        } else {
          customerSent = false;
          customerMethod = 'all failed';
        }
      }
    }

    return NextResponse.json({
      success: true,
      orderId: order.id,
      emailStatus: {
        shop: { sent: shopSent, method: shopSent ? 'Resend API' : 'failed' },
        customer: { sent: customerSent, method: customerMethod },
      }
    });
  } catch (error: any) {
    // Return validation errors as-is, but hide internal errors
    if (error.message && (
      error.message.includes('est requis') ||
      error.message.includes('invalide') ||
      error.message.includes('doit contenir') ||
      error.message.includes('ne peut pas')
    )) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    console.error('Error processing order:', error);
    return NextResponse.json({ error: 'Erreur lors du traitement de la commande' }, { status: 500 });
  }
}
