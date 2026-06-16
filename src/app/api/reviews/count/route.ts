import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { isAdminAuthenticated } from '@/lib/session';

/**
 * GET /api/reviews/count
 * ----------------------
 * Admin-only: returns the count of pending reviews.
 * Used by the admin dashboard to show a notification badge
 * (e.g. "3 reviews awaiting moderation").
 *
 * Response: { pending: number }
 */
export async function GET(request: NextRequest) {
  try {
    // Admin authentication
    const adminSecret = process.env.ADMIN_SECRET || '';
    const authHeader = request.headers.get('authorization');
    const cookieToken = request.cookies.get('stock_token')?.value;

    if (!isAdminAuthenticated(authHeader, cookieToken, adminSecret)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const pending = await db.productReview.count({
      where: { published: false },
    });

    return NextResponse.json({ pending });
  } catch (error) {
    console.error('Error counting pending reviews:', error);
    return NextResponse.json({ error: 'Failed to count reviews' }, { status: 500 });
  }
}
