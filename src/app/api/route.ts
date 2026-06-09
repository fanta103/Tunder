import { NextResponse } from 'next/server';

// Health check endpoint — minimal info, no data leakage
export async function GET() {
  return NextResponse.json({ status: 'ok' });
}