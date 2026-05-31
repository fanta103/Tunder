import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';

function formatItemsHtml(items: { name: string; color: string; quantity: number; price: number; total: number }[]): string {
  return items
    .map(
      (item) => `
      <tr>
        <td style="padding:10px 14px;border-bottom:1px solid #eee;">${item.name}</td>
        <td style="padding:10px 14px;border-bottom:1px solid #eee;text-align:center;">${item.color}</td>
        <td style="padding:10px 14px;border-bottom:1px solid #eee;text-align:center;">${item.quantity}</td>
        <td style="padding:10px 14px;border-bottom:1px solid #eee;text-align:right;">${item.price} TND</td>
        <td style="padding:10px 14px;border-bottom:1px solid #eee;text-align:right;font-weight:600;">${item.total} TND</td>
      </tr>`
    )
    .join('');
}

async function sendEmailViaResend(to: string | string[], subject: string, html: string, replyTo?: string) {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.error('RESEND_API_KEY is not configured');
    return false;
  }

  const payload: Record<string, any> = {
    from: 'Thunder 3D <onboarding@resend.dev>',
    to: Array.isArray(to) ? to : [to],
    subject,
    html,
  };

  if (replyTo) {
    payload.reply_to = replyTo;
  }

  const response = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const errorData = await response.text();
    console.error('Resend API error:', response.status, errorData);
    return false;
  }

  return true;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      customerName, customerPhone, customerEmail, customerAddress,
      customerCity, customerRegion, customerPostalCode, customerStreet,
      customerZone, items, subtotal, deliveryFee, total, source
    } = body;

    if (!customerName || !customerPhone || !items || items.length === 0) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
    }

    // Get shop email from settings
    const settings = await db.siteSetting.findUnique({ where: { id: 1 } });
    const shopEmail = settings?.email || 'zitounalab1997@gmail.com';

    // Save order in database first (even if email fails, order is saved)
    const order = await db.order.create({
      data: {
        customerName,
        customerPhone,
        customerZone: customerZone || customerAddress || 'Non précisée',
        items: JSON.stringify(items),
        subtotal: parseInt(String(subtotal)) || 0,
        deliveryFee: parseInt(String(deliveryFee)) || 0,
        total: parseInt(String(total)) || 0,
        status: 'pending',
      },
    });

    // Build email HTML
    const itemsHtml = formatItemsHtml(items);
    const deliveryLabel = deliveryFee === 0 ? 'Gratuite' : `${deliveryFee} TND`;

    // Build full address string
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
        <tbody>
          ${itemsHtml}
        </tbody>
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

    // Email 1: Shop notification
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
            <tr><td style="padding:3px 0;width:140px;"><strong>Nom complet :</strong></td><td>${customerName}</td></tr>
            ${customerEmail ? `<tr><td style="padding:3px 0;"><strong>Email :</strong></td><td>${customerEmail}</td></tr>` : ''}
            <tr><td style="padding:3px 0;"><strong>Téléphone :</strong></td><td>${customerPhone}</td></tr>
            <tr><td style="padding:3px 0;"><strong>Adresse :</strong></td><td>${fullAddress}</td></tr>
            ${customerCity ? `<tr><td style="padding:3px 0;"><strong>Ville :</strong></td><td>${customerCity}</td></tr>` : ''}
            ${customerRegion ? `<tr><td style="padding:3px 0;"><strong>Région :</strong></td><td>${customerRegion}</td></tr>` : ''}
            ${customerPostalCode ? `<tr><td style="padding:3px 0;"><strong>Code postal :</strong></td><td>${customerPostalCode}</td></tr>` : ''}
            ${customerZone ? `<tr><td style="padding:3px 0;"><strong>Zone livraison :</strong></td><td>${customerZone}</td></tr>` : ''}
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

    // Send shop notification email
    try {
      const emailSent = await sendEmailViaResend(
        shopEmail,
        `Nouvelle commande #${order.id} — ${customerName}`,
        shopEmailHtml,
        customerEmail || undefined
      );

      if (!emailSent) {
        console.warn('Shop email could not be sent, but order was saved in DB');
      }
    } catch (emailError: any) {
      console.error('Shop email send error:', emailError);
    }

    // Email 2: Customer confirmation
    // IMPORTANT: With onboarding@resend.dev, we can ONLY send to the account owner's verified email.
    // To send directly to customers, you MUST verify a custom domain in Resend (e.g., thunder3d.eu.org).
    // Until then, we send the customer confirmation to the SHOP email with a note to forward.
    if (customerEmail) {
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
            <p style="margin:0 0 16px;font-size:15px;color:#333;">Bonjour ${customerName},</p>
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

      // Try sending directly to customer first (works if domain is verified in Resend)
      let directSendWorked = false;
      try {
        const customerEmailSent = await sendEmailViaResend(
          customerEmail,
          `Confirmation de commande #${order.id} — Thunder 3D`,
          customerConfirmHtml
        );
        if (customerEmailSent) {
          directSendWorked = true;
        }
      } catch (customerEmailError: any) {
        console.error('Direct customer email error:', customerEmailError.message);
      }

      // If direct send failed, send to shop owner with forwarding instructions
      if (!directSendWorked) {
        console.warn('Direct customer email failed. Sending confirmation to shop email for forwarding.');
        const fallbackHtml = `
        <!DOCTYPE html>
        <html>
        <head><meta charset="utf-8"></head>
        <body style="margin:0;padding:0;background:#f4f4f4;font-family:Arial,sans-serif;">
          <div style="max-width:600px;margin:30px auto;background:#fff;border-radius:12px;overflow:hidden;box-shadow:0 2px 12px rgba(0,0,0,0.08);">
            <div style="background:#ef4444;padding:14px 30px;text-align:center;">
              <p style="margin:0;color:#fff;font-size:14px;font-weight:600;">
                A TRANSFERER AU CLIENT : ${customerEmail}
              </p>
            </div>
            <div style="background:linear-gradient(135deg,#f59e0b,#d97706);padding:28px 30px;text-align:center;">
              <h1 style="margin:0;color:#fff;font-size:24px;font-weight:800;">Thunder 3D</h1>
              <p style="margin:6px 0 0;color:#fff;opacity:0.9;font-size:14px;">Confirmation de commande #${order.id}</p>
            </div>
            <div style="padding:24px 30px;">
              <p style="margin:0 0 16px;font-size:15px;color:#333;">Bonjour ${customerName},</p>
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

        try {
          await sendEmailViaResend(
            shopEmail,
            `[A TRANSFERER AU CLIENT] Confirmation commande #${order.id} — ${customerEmail}`,
            fallbackHtml
          );
        } catch (fallbackError: any) {
          console.error('Fallback email also failed:', fallbackError.message);
        }
      }
    }

    return NextResponse.json({ success: true, orderId: order.id });
  } catch (error: any) {
    console.error('Error processing order:', error);
    return NextResponse.json({ error: 'Failed to process order', details: error.message }, { status: 500 });
  }
}
