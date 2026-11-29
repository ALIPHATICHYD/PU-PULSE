import { NextResponse } from 'next/server';
import { getPollingUnits } from '@/lib/data-loader';

export async function GET() {
  try {
    const units = getPollingUnits();
    return NextResponse.json({ count: units.length, units }, { status: 200 });
  } catch {
    return NextResponse.json(
      { error: { code: 'DATA_LOAD_ERROR', message: 'Failed to load polling units.' } },
      { status: 500 }
    );
  }
}