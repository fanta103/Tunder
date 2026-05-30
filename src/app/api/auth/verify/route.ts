import { NextResponse } from 'next/server';

export async function POST() {
  // If we reach this handler, the middleware already validated the token
  return NextResponse.json({ valid: true });
}
