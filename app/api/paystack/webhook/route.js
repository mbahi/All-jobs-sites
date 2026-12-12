// POST: Paystack's server calls this when a transaction's status
// changes. Only a `charge.success` event with a verified signature
// moves a revamp request from pending_payment to queued — a user can
// never unlock a revamp just by visiting a "success" page, only by a
// genuine, signature-verified payment event.
import { NextResponse } from 'next/server';
import { verifyWebhookSignature } from '../../../../lib/paystack.js';
import { createServiceClient } from '../../../../lib/supabaseServer.js';

export async function POST(request) {
  const rawBody = await request.text();
  const signature = request.headers.get('x-paystack-signature');
  if (!signature || !verifyWebhookSignature(rawBody, signature)) {
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 });
  }

  const event = JSON.parse(rawBody);
  if (event.event !== 'charge.success') return NextResponse.json({ ok: true });

  const revampRequestId = event.data?.metadata?.revampRequestId;
  if (!revampRequestId) return NextResponse.json({ ok: true });

  const supabase = createServiceClient();
  const { error } = await supabase
    .from('revamp_requests')
    .update({ payment_status: 'paid', status: 'queued', updated_at: new Date().toISOString() })
    .eq('id', revampRequestId)
    .eq('payment_reference', event.data.reference);

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ok: true });
}
