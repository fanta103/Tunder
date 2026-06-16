import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { revalidatePath } from 'next/cache';

// ============================================================
// PRICING CONFIGURATION
// ============================================================
// Base price ranges per project type (in TND).
// These are displayed as estimates — the final price is confirmed
// by the admin via WhatsApp/email after reviewing the request.
const PROJECT_PRICING: Record<string, { min: number; max: number; label: string }> = {
  keychain: { min: 8, max: 25, label: 'Porte-clés / Petit objet' },
  decor: { min: 20, max: 80, label: 'Décoration / Sculpture' },
  functional: { min: 15, max: 100, label: 'Pièce fonctionnelle' },
  figurine: { min: 30, max: 150, label: 'Figurine / Buste' },
  other: { min: 10, max: 200, label: 'Autre projet' },
};

// Deadline multipliers (applied to the price range)
const DEADLINE_MULTIPLIER: Record<string, number> = {
  standard: 1.0,    // 5-7 days, no surcharge
  fast: 1.3,        // 3-5 days, +30%
  urgent: 1.5,      // 1-2 days, +50%
};

// Quantity discount tiers (applied to the per-unit price)
// e.g. qty 5+ = 10% off, qty 10+ = 20% off
function getQuantityDiscount(qty: number): number {
  if (qty >= 10) return 0.8;
  if (qty >= 5) return 0.9;
  if (qty >= 3) return 0.95;
  return 1.0;
}

/**
 * Calculate the estimated price range based on project type, quantity, and deadline.
 * Returns { min, max } in TND.
 */
function calculateEstimate(
  projectType: string,
  quantity: number,
  deadline: string | null
): { min: number; max: number } {
  const base = PROJECT_PRICING[projectType] || PROJECT_PRICING.other;
  const discount = getQuantityDiscount(quantity);
  const multiplier = deadline ? (DEADLINE_MULTIPLIER[deadline] || 1.0) : 1.0;

  const minPerUnit = base.min * discount * multiplier;
  const maxPerUnit = base.max * discount * multiplier;

  return {
    min: Math.round(minPerUnit * quantity),
    max: Math.round(maxPerUnit * quantity),
  };
}

// ============================================================
// VALIDATION HELPERS
// ============================================================
function isValidProjectType(t: string): boolean {
  return Object.keys(PROJECT_PRICING).includes(t);
}

function isValidDeadline(d: string): boolean {
  return Object.keys(DEADLINE_MULTIPLIER).includes(d);
}

function sanitize(str: string, maxLength: number): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;')
    .trim()
    .slice(0, maxLength);
}

// ============================================================
// EMAIL SENDING (reuses the same providers as send-order-email)
// ============================================================
const GMAIL_USER = process.env.GMAIL_USER || 'zitounalab1997@gmail.com';
const GMAIL_APP_PASSWORD = process.env.GMAIL_APP_PASSWORD || '';
const RESEND_API_KEY = process.env.RESEND_API_KEY || '';
const BREVO_API_KEY = process.env.BREVO_API_KEY || '';
const SHOP_EMAIL = 'zitounalab1997@gmail.com';

async function sendViaResend(to: string, subject: string, html: string, replyTo?: string): Promise<boolean> {
  try {
    const body: Record<string, unknown> = { from: `Thunder 3D <onboarding@resend.dev>`, to, subject, html };
    if (replyTo) body.replyTo = replyTo;
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
    return res.ok;
  } catch { return false; }
}

async function sendViaBrevo(to: string, subject: string, html: string, replyTo?: string): Promise<boolean> {
  try {
    const body: Record<string, unknown> = {
      sender: { email: SHOP_EMAIL, name: 'Thunder 3D' },
      to: [{ email: to }],
      subject,
      htmlContent: html,
    };
    if (replyTo) body.replyTo = { email: replyTo };
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': BREVO_API_KEY,
        'Content-Type': 'application/json',
        accept: 'application/json',
      },
      body: JSON.stringify(body),
    });
    return res.ok;
  } catch { return false; }
}

async function sendNotificationEmail(
  to: string,
  subject: string,
  html: string,
  replyTo?: string
): Promise<boolean> {
  if (RESEND_API_KEY) return sendViaResend(to, subject, html, replyTo);
  if (BREVO_API_KEY) return sendViaBrevo(to, subject, html, replyTo);
  // Gmail SMTP would require nodemailer — for now, just log a warning
  if (!GMAIL_APP_PASSWORD) {
    console.warn('[custom-orders] No email service configured. Set RESEND_API_KEY or BREVO_API_KEY.');
  }
  return false;
}

// ============================================================
// POST /api/custom-orders — submit a new custom order request
// ============================================================
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const {
      customerName,
      customerPhone,
      customerEmail,
      customerZone,
      projectType,
      description,
      colors,
      quantity,
      deadline,
      referenceImage,
    } = body;

    // --- Validation ---
    if (!customerName || typeof customerName !== 'string' || customerName.trim().length === 0) {
      return NextResponse.json({ error: 'Le nom est requis' }, { status: 400 });
    }
    if (customerName.length > 100) {
      return NextResponse.json({ error: 'Le nom doit faire 100 caractères maximum' }, { status: 400 });
    }

    if (!customerPhone || typeof customerPhone !== 'string' || !/^[0-9+\-\s()]{6,20}$/.test(customerPhone)) {
      return NextResponse.json({ error: 'Téléphone invalide (6-20 caractères)' }, { status: 400 });
    }

    if (customerEmail && (typeof customerEmail !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(customerEmail))) {
      return NextResponse.json({ error: 'Email invalide' }, { status: 400 });
    }

    if (!customerZone || typeof customerZone !== 'string' || customerZone.trim().length === 0) {
      return NextResponse.json({ error: 'Le gouvernorat est requis' }, { status: 400 });
    }

    if (!projectType || !isValidProjectType(projectType)) {
      return NextResponse.json({ error: 'Type de projet invalide' }, { status: 400 });
    }

    if (!description || typeof description !== 'string' || description.trim().length === 0) {
      return NextResponse.json({ error: 'La description est requise' }, { status: 400 });
    }
    if (description.length > 2000) {
      return NextResponse.json({ error: 'La description doit faire 2000 caractères maximum' }, { status: 400 });
    }

    if (deadline && !isValidDeadline(deadline)) {
      return NextResponse.json({ error: 'Délai invalide' }, { status: 400 });
    }

    const qtyNum = parseInt(String(quantity)) || 1;
    if (qtyNum < 1 || qtyNum > 100) {
      return NextResponse.json({ error: 'La quantité doit être entre 1 et 100' }, { status: 400 });
    }

    // Reference image must be a Cloudinary URL (we only accept images we uploaded ourselves)
    if (referenceImage && (typeof referenceImage !== 'string' || !referenceImage.startsWith('https://res.cloudinary.com/'))) {
      return NextResponse.json({ error: 'Image de référence invalide' }, { status: 400 });
    }

    // --- Calculate price estimate (server-side, never trust client) ---
    const estimate = calculateEstimate(projectType, qtyNum, deadline);

    // --- Sanitize all text fields ---
    const sanitizedName = sanitize(customerName, 100);
    const sanitizedDescription = sanitize(description, 2000);
    const sanitizedZone = sanitize(customerZone, 200);
    const sanitizedEmail = customerEmail ? sanitize(customerEmail, 254) : null;
    const sanitizedColors = colors
      ? sanitize(typeof colors === 'string' ? colors : JSON.stringify(colors), 500)
      : null;
    const sanitizedDeadline = deadline || null;
    const sanitizedImage = referenceImage || null;

    // --- Save to database ---
    const order = await db.customOrder.create({
      data: {
        customerName: sanitizedName,
        customerPhone: customerPhone.trim(),
        customerEmail: sanitizedEmail,
        customerZone: sanitizedZone,
        projectType,
        description: sanitizedDescription,
        colors: sanitizedColors,
        quantity: qtyNum,
        deadline: sanitizedDeadline,
        referenceImage: sanitizedImage,
        estimatedMin: estimate.min,
        estimatedMax: estimate.max,
        status: 'pending',
      },
    });

    // --- Send notification email to the shop ---
    const projectLabel = PROJECT_PRICING[projectType]?.label || projectType;
    const deadlineLabel = sanitizedDeadline === 'fast' ? 'Rapide (3-5j, +30%)' :
                          sanitizedDeadline === 'urgent' ? 'Très urgent (1-2j, +50%)' :
                          'Standard (5-7j)';

    const emailHtml = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 20px;">
        <h1 style="color: #f97316; border-bottom: 2px solid #f97316; padding-bottom: 10px;">
          🔧 Nouvelle demande sur mesure #${order.id}
        </h1>
        <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
          <tr><td style="padding: 8px; font-weight: bold; background: #f3f4f6; width: 30%;">Client</td><td style="padding: 8px;">${sanitizedName}</td></tr>
          <tr><td style="padding: 8px; font-weight: bold; background: #f3f4f6;">Téléphone</td><td style="padding: 8px;">${customerPhone}</td></tr>
          ${sanitizedEmail ? `<tr><td style="padding: 8px; font-weight: bold; background: #f3f4f6;">Email</td><td style="padding: 8px;">${sanitizedEmail}</td></tr>` : ''}
          <tr><td style="padding: 8px; font-weight: bold; background: #f3f4f6;">Gouvernorat</td><td style="padding: 8px;">${sanitizedZone}</td></tr>
          <tr><td style="padding: 8px; font-weight: bold; background: #f3f4f6;">Type de projet</td><td style="padding: 8px;">${projectLabel}</td></tr>
          <tr><td style="padding: 8px; font-weight: bold; background: #f3f4f6;">Quantité</td><td style="padding: 8px;">${qtyNum}</td></tr>
          <tr><td style="padding: 8px; font-weight: bold; background: #f3f4f6;">Délai</td><td style="padding: 8px;">${deadlineLabel}</td></tr>
          ${sanitizedColors ? `<tr><td style="padding: 8px; font-weight: bold; background: #f3f4f6;">Couleurs</td><td style="padding: 8px;">${sanitizedColors}</td></tr>` : ''}
          <tr><td style="padding: 8px; font-weight: bold; background: #fef3c7;">Estimation prix</td><td style="padding: 8px; font-weight: bold; color: #f97316;">${estimate.min} - ${estimate.max} TND</td></tr>
        </table>
        <h3 style="color: #374151;">Description du projet :</h3>
        <div style="background: #f9fafb; padding: 15px; border-radius: 8px; white-space: pre-wrap;">${sanitizedDescription}</div>
        ${sanitizedImage ? `<h3 style="color: #374151;">Image de référence :</h3><p><a href="${sanitizedImage}" target="_blank"><img src="${sanitizedImage}" alt="Référence" style="max-width: 100%; max-height: 400px; border-radius: 8px;" /></a></p>` : ''}
        <hr style="margin: 20px 0; border: none; border-top: 1px solid #e5e7eb;" />
        <p style="color: #6b7280; font-size: 12px;">
          Cette demande a été enregistrée dans la base de données (statut: en attente).<br/>
          Connectez-vous à /admin pour gérer cette demande et contacter le client.
        </p>
      </div>
    `;

    await sendNotificationEmail(
      SHOP_EMAIL,
      `🔧 Nouvelle demande sur mesure #${order.id} — ${sanitizedName}`,
      emailHtml,
      sanitizedEmail || undefined
    );

    return NextResponse.json(
      {
        success: true,
        orderId: order.id,
        estimate,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error creating custom order:', error);
    return NextResponse.json({ error: 'Erreur lors de la soumission' }, { status: 500 });
  }
}

// ============================================================
// GET /api/custom-orders — admin: list all custom orders
// ============================================================
export async function GET(request: NextRequest) {
  try {
    // Admin authentication required (same pattern as /api/orders)
    const { isAdminAuthenticated } = await import('@/lib/session');
    const adminSecret = process.env.ADMIN_SECRET || '';
    const authHeader = request.headers.get('authorization');
    const cookieToken = request.cookies.get('stock_token')?.value;

    if (!isAdminAuthenticated(authHeader, cookieToken, adminSecret)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const orders = await db.customOrder.findMany({
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(orders);
  } catch (error) {
    console.error('Error fetching custom orders:', error);
    return NextResponse.json({ error: 'Failed to fetch custom orders' }, { status: 500 });
  }
}

// Export the pricing config so the client page can use it for live estimation
export { PROJECT_PRICING, DEADLINE_MULTIPLIER, calculateEstimate };
