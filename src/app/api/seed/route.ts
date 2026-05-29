import { NextResponse } from 'next/server';
import { exec } from 'child_process';
import { promisify } from 'util';

const execAsync = promisify(exec);

export async function POST() {
  try {
    const { stdout, stderr } = await execAsync('bun prisma/seed.ts', {
      cwd: process.cwd(),
    });

    if (stderr && !stderr.includes('Seeding') && !stderr.includes('seeded')) {
      console.error('Seed stderr:', stderr);
    }

    return NextResponse.json({ success: true, message: 'Database seeded successfully', output: stdout });
  } catch (error) {
    console.error('Seed error:', error);
    return NextResponse.json({ error: 'Failed to seed database' }, { status: 500 });
  }
}
