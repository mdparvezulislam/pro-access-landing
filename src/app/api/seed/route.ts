export const dynamic = 'force-dynamic';
import { NextResponse } from 'next/server';
import { seedDatabase } from '@/lib/seedDatabase';

export async function GET() {
  try {
    await seedDatabase();
    return NextResponse.json({ message: 'Database seeded successfully' });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
