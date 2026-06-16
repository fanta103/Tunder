import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/lib/db';
import { revalidatePath } from 'next/cache';

// GET /api/reviews?productId=1
// Public: returns only PUBLISHED reviews for a product.
// Unpublished (pending moderation) reviews are hidden from public view.
export async function GET(request: NextRequest) {
  try {
    const productId = request.nextUrl.searchParams.get('productId');

    if (!productId) {
      return NextResponse.json({ error: 'productId is required' }, { status: 400 });
    }

    const numericProductId = parseInt(productId);
    if (isNaN(numericProductId) || numericProductId < 1) {
      return NextResponse.json({ error: 'productId must be a valid positive integer' }, { status: 400 });
    }

    const reviews = await db.productReview.findMany({
      where: { productId: numericProductId, published: true },
      orderBy: { createdAt: 'desc' },
    });

    return NextResponse.json(reviews);
  } catch (error) {
    console.error('Error fetching reviews:', error);
    return NextResponse.json({ error: 'Failed to fetch reviews' }, { status: 500 });
  }
}

// POST /api/reviews
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { productId, name, rating, comment } = body;

    // Input validation
    if (!name || typeof name !== 'string' || name.trim().length === 0) {
      return NextResponse.json({ error: 'name is required' }, { status: 400 });
    }
    if (name.length > 100) {
      return NextResponse.json({ error: 'name must be 100 characters or less' }, { status: 400 });
    }

    if (!comment || typeof comment !== 'string' || comment.trim().length === 0) {
      return NextResponse.json({ error: 'comment is required' }, { status: 400 });
    }
    if (comment.length > 500) {
      return NextResponse.json({ error: 'comment must be 500 characters or less' }, { status: 400 });
    }

    if (rating === undefined || rating === null || typeof rating !== 'number' || rating < 1 || rating > 5 || !Number.isInteger(rating)) {
      return NextResponse.json({ error: 'rating is required and must be an integer between 1 and 5' }, { status: 400 });
    }

    if (!productId || isNaN(parseInt(productId)) || parseInt(productId) < 1) {
      return NextResponse.json({ error: 'productId is required and must be a valid positive integer' }, { status: 400 });
    }

    // Sanitize input — strip HTML tags to prevent stored XSS
    const sanitize = (str: string) => str
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#039;')
      .trim();

    const review = await db.productReview.create({
      data: {
        productId: parseInt(productId),
        name: sanitize(name),
        rating,
        comment: sanitize(comment),
        published: false, // Moderation: review is pending until admin approves it
      },
    });

    // Invalidate cached product page so the review count updates
    try {
      const product = await db.product.findUnique({
        where: { id: parseInt(productId) },
        select: { slug: true },
      });
      if (product?.slug) {
        revalidatePath(`/products/${product.slug}`);
      }
    } catch {}

    // Return 201 with a moderation notice — the review itself is NOT
    // visible publicly until approved. The frontend can show a
    // "Thank you! Your review will appear after moderation." message.
    return NextResponse.json(
      { ...review, moderationPending: true },
      { status: 201 }
    );
  } catch (error) {
    console.error('Error creating review:', error);
    return NextResponse.json({ error: 'Failed to create review' }, { status: 500 });
  }
}
