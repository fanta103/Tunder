import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { isAdminAuthenticated } from '@/lib/session';
import { revalidatePath } from 'next/cache';

/**
 * PUT /api/reviews/[id]
 * ---------------------
 * Admin-only: approve a pending review (set published=true),
 * or un-publish a previously published one.
 *
 * Body: { published: boolean }
 *
 * DELETE /api/reviews/[id]
 * -------------------------
 * Admin-only: permanently delete a review (used to reject spam/abuse).
 */
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Admin authentication
    const adminSecret = process.env.ADMIN_SECRET || '';
    const authHeader = request.headers.get('authorization');
    const cookieToken = request.cookies.get('stock_token')?.value;

    if (!isAdminAuthenticated(authHeader, cookieToken, adminSecret)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const numericId = parseInt(id);
    if (isNaN(numericId) || numericId < 1) {
      return NextResponse.json({ error: 'Invalid review id' }, { status: 400 });
    }

    const body = await request.json();
    const { published } = body;

    if (typeof published !== 'boolean') {
      return NextResponse.json(
        { error: 'published must be a boolean' },
        { status: 400 }
      );
    }

    // Update the review
    const review = await db.productReview.update({
      where: { id: numericId },
      data: { published },
    });

    // Invalidate cache for the related product page
    try {
      const product = await db.product.findUnique({
        where: { id: review.productId },
        select: { slug: true },
      });
      if (product?.slug) {
        revalidatePath(`/products/${product.slug}`);
      }
    } catch {}

    return NextResponse.json(review);
  } catch (error) {
    console.error('Error updating review:', error);
    return NextResponse.json({ error: 'Failed to update review' }, { status: 500 });
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Admin authentication
    const adminSecret = process.env.ADMIN_SECRET || '';
    const authHeader = request.headers.get('authorization');
    const cookieToken = request.cookies.get('stock_token')?.value;

    if (!isAdminAuthenticated(authHeader, cookieToken, adminSecret)) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const numericId = parseInt(id);
    if (isNaN(numericId) || numericId < 1) {
      return NextResponse.json({ error: 'Invalid review id' }, { status: 400 });
    }

    // Get the productId before deleting (for cache invalidation)
    const review = await db.productReview.findUnique({
      where: { id: numericId },
      select: { productId: true },
    });

    if (!review) {
      return NextResponse.json({ error: 'Review not found' }, { status: 404 });
    }

    await db.productReview.delete({
      where: { id: numericId },
    });

    // Invalidate cache for the related product page
    try {
      const product = await db.product.findUnique({
        where: { id: review.productId },
        select: { slug: true },
      });
      if (product?.slug) {
        revalidatePath(`/products/${product.slug}`);
      }
    } catch {}

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Error deleting review:', error);
    return NextResponse.json({ error: 'Failed to delete review' }, { status: 500 });
  }
}
