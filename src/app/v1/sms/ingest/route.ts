import { NextRequest, NextResponse } from 'next/server';
import { verifyAndDecodeSms } from '@/lib/track2-engines';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const sms = typeof body?.sms === 'string' ? body.sms : '';

    if (!sms) {
      return NextResponse.json(
        { error: { code: 'INVALID_INPUT', message: 'Field "sms" is required.' } },
        { status: 400 }
      );
    }

    const result = verifyAndDecodeSms(sms);
    return NextResponse.json(result, { status: result.valid ? 200 : 400 });
  } catch {
    return NextResponse.json(
      { error: { code: 'SMS_INGEST_ERROR', message: 'Unable to parse SMS payload.' } },
      { status: 500 }
    );
  }
}