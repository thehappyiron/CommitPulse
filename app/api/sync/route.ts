import { NextResponse } from 'next/server';
import { performSync } from '@/lib/sync';

export async function POST() {
  try {
    const result = await performSync();
    return NextResponse.json({
      success: true,
      ...result
    });
  } catch (error: any) {
    console.error('Global sync endpoint error:', error);
    return NextResponse.json(
      { success: false, error: error.message || 'Sync failed' },
      { status: 500 }
    );
  }
}

export async function GET() {
  return POST();
}
