import { NextResponse } from 'next/server';
import { runLogisticsRiskModel } from '@/lib/track2-engines';

export async function GET() {
  try {
    const predictions = runLogisticsRiskModel();
    const highRiskCount = predictions.filter((p) => p.label === 'high_delay_risk').length;

    return NextResponse.json(
      {
        total_deliveries: predictions.length,
        high_delay_risk_count: highRiskCount,
        human_review_required: true,
        predictions,
        timestamp_utc: new Date().toISOString(),
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      { error: { code: 'LOGISTICS_ERROR', message: 'Failed to run logistics delay model.' } },
      { status: 500 }
    );
  }
}