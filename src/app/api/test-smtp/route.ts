import { NextResponse } from 'next/server';
import nodemailer from 'nodemailer';

export async function GET() {
  const results: string[] = [];
  const GMAIL_USER = 'zitounalab1997@gmail.com';
  const GMAIL_PASS = 'jgzebxpgzjgzdige';

  // Test 1: SMTP port 465
  try {
    const t1 = nodemailer.createTransport({
      host: 'smtp.gmail.com', port: 465, secure: true,
      auth: { user: GMAIL_USER, pass: GMAIL_PASS },
      connectionTimeout: 15000, greetingTimeout: 10000,
    });
    await t1.verify();
    results.push('Port 465 SSL: CONNECTED');
    t1.close();
  } catch (e: any) {
    results.push(`Port 465 SSL: FAILED - ${e.message}`);
  }

  // Test 2: SMTP port 587
  try {
    const t2 = nodemailer.createTransport({
      host: 'smtp.gmail.com', port: 587, secure: false, requireTLS: true,
      auth: { user: GMAIL_USER, pass: GMAIL_PASS },
      connectionTimeout: 15000, greetingTimeout: 10000,
    });
    await t2.verify();
    results.push('Port 587 STARTTLS: CONNECTED');
    t2.close();
  } catch (e: any) {
    results.push(`Port 587 STARTTLS: FAILED - ${e.message}`);
  }

  // Test 3: Resend API
  try {
    const res = await fetch('https://api.resend.com/domains', {
      headers: { 'Authorization': 'Bearer re_aetjw9SB_8AYbJuV1WrwQvxnAcMUVTzNX' },
    });
    results.push(`Resend API: ${res.ok ? 'CONNECTED' : 'FAILED'} (status ${res.status})`);
  } catch (e: any) {
    results.push(`Resend API: FAILED - ${e.message}`);
  }

  return NextResponse.json({ results, timestamp: new Date().toISOString() });
}
