import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { isAdminAuthenticated } from '@/lib/session';

/**
 * GET /api/reviews/pending
 * ------------------------
 * Admin-only: returns all reviews awaiting moderation (published=false),
 * with the related product name so the admin can see context.
 *
 * Response shape:
 *   [
 *     {
 *       id, productId, name, rating, comment, published, createdAt,
 *       product: { id, name, slug }
 *     }, ...
 *   ]
 */
export async function GET(request: NextRequest) {
  try {
    // Admin authentication required
    const adminSecret = process.env.ADMIN_SECRET || '';
    const authHeader = request.headers.get('authorization');
    const cookieToken = request.cookies.get('stock_token')?.value;

    if (!isAdminAuthenticated(authHeader, cookieToken, adminSecret)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const pendingReviews = await db.productReview.findMany({
      where: { published: false },
      orderBy: { createdAt: 'desc' },
      include: {
        product: {
          select: { id: true, name: true, slug: true },
        },
      },
    });

    return NextResponse.json(pendingReviews);
  } catch (error) {
    console.error('Error fetching pending reviews:', error);
    return NextResponse.json({ error: 'Failed to fetch pending reviews' }, { status: 500 });
  }
}
