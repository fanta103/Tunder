import { NextRequest, NextResponse } from 'next/server';
import { Resend } from 'resend';
import { db } from '@/lib/db';

function getResend() {
  const key = process.env.RESEND_API_KEY;
  if (!key) throw new Error('RESEND_API_KEY is not configured');
  return new Resend(key);
}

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

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { customerName, customerPhone, customerAddress, customerZone, items, subtotal, deliveryFee, total, source } = body;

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

    const emailHtml = `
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
          <h2 style="margin:0 0 12px;font-size:16px;color:#92400e;">Informations client</h2>
          <table style="width:100%;font-size:14px;color:#444;">
            <tr><td style="padding:3px 0;width:120px;"><strong>Nom :</strong></td><td>${customerName}</td></tr>
            <tr><td style="padding:3px 0;"><strong>Téléphone :</strong></td><td>${customerPhone}</td></tr>
            ${customerAddress ? `<tr><td style="padding:3px 0;"><strong>Adresse :</strong></td><td>${customerAddress}</td></tr>` : ''}
            ${customerZone ? `<tr><td style="padding:3px 0;"><strong>Zone :</strong></td><td>${customerZone}</td></tr>` : ''}
            <tr><td style="padding:3px 0;"><strong>Source :</strong></td><td>${source === 'cart' ? 'Panier' : 'Produit unique'}</td></tr>
          </table>
        </div>
        <div style="padding:24px 30px;">
          <h2 style="margin:0 0 14px;font-size:16px;color:#333;">Détail de la commande</h2>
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
          </table>
        </div>
        <div style="padding:16px 30px;background:#f9fafb;border-top:1px solid #e5e7eb;">
          <table style="width:100%;font-size:14px;color:#555;">
            <tr><td style="padding:4px 0;">Sous-total</td><td style="text-align:right;">${subtotal} TND</td></tr>
            <tr><td style="padding:4px 0;">Livraison</td><td style="text-align:right;">${deliveryLabel}</td></tr>
            <tr style="font-size:18px;font-weight:700;color:#d97706;">
              <td style="padding:8px 0;border-top:2px solid #e5e7eb;">Total</td>
              <td style="text-align:right;border-top:2px solid #e5e7eb;">${total} TND</td>
            </tr>
          </table>
        </div>
        <div style="padding:18px 30px;text-align:center;font-size:12px;color:#999;border-top:1px solid #eee;">
          Commande reçue via Thunder 3D — ${new Date().toLocaleString('fr-FR', { timeZone: 'Africa/Tunis' })}
        </div>
      </div>
    </body>
    </html>`;

    // Send email via Resend
    // Note: With Resend free tier, you can only send TO the email you signed up with
    // The "from" must be from a verified domain or onboarding@resend.dev
    try {
      const resend = getResend();
      const { error } = await resend.emails.send({
        from: 'onboarding@resend.dev',
        to: [shopEmail],
        subject: `Nouvelle commande #${order.id} — ${customerName}`,
        html: emailHtml,
      });

      if (error) {
        console.error('Resend error:', error);
        // Still return success since order was saved in DB
        return NextResponse.json({
          success: true,
          orderId: order.id,
          emailWarning: 'Order saved but email delivery had an issue',
        });
      }
    } catch (emailError: any) {
      console.error('Email send error:', emailError);
      // Still return success since order was saved in DB
      return NextResponse.json({
        success: true,
        orderId: order.id,
        emailWarning: 'Order saved but email delivery had an issue',
      });
    }

    return NextResponse.json({ success: true, orderId: order.id });
  } catch (error: any) {
    console.error('Error processing order:', error);
    return NextResponse.json({ error: 'Failed to process order', details: error.message }, { status: 500 });
  }
}
