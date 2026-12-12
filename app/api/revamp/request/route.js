// POST { cvUploadId, targetRole }: creates a revamp request and starts
// a Paystack checkout for it. The request only becomes actionable
// (status: 'queued') once the webhook confirms payment — never before.
import { NextResponse } from 'next/server';
import { createClient } from '../../../../lib/supabaseServer.js';
import { initializeTransaction } from '../../../../lib/paystack.js';

const REVAMP_PRICE_KOBO = 500000; // ₦5,000 — adjust once real pricing is decided

export async function POST(request) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Not signed in' }, { status: 401 });

  const { cvUploadId, targetRole } = await request.json();
  if (!cvUploadId || !targetRole) {
    return NextResponse.json({ error: 'cvUploadId and targetRole are required' }, { status: 400 });
  }

  const { data: cvUpload, error: cvError } = await supabase
    .from('cv_uploads').select('id').eq('id', cvUploadId).eq('user_id', user.id).maybeSingle();
  if (cvError) return NextResponse.json({ error: cvError.message }, { status: 500 });
  if (!cvUpload) return NextResponse.json({ error: 'CV upload not found' }, { status: 404 });

  const { data: revampRequest, error: insertError } = await supabase
    .from('revamp_requests')
    .insert({ user_id: user.id, cv_upload_id: cvUploadId, target_role: targetRole })
    .select()
    .single();
  if (insertError) return NextResponse.json({ error: insertError.message }, { status: 500 });

  const reference = `revamp_${revampRequest.id}`;
  try {
    const tx = await initializeTransaction({
      email: user.email,
      amountKobo: REVAMP_PRICE_KOBO,
      reference,
      callbackUrl: `${process.env.NEXT_PUBLIC_SITE_URL}/dashboard?paid=1`,
      metadata: { revampRequestId: revampRequest.id },
    });
    await supabase.from('revamp_requests').update({ payment_reference: reference }).eq('id', revampRequest.id);
    return NextResponse.json({ authorizationUrl: tx.authorization_url, revampRequestId: revampRequest.id });
  } catch (e) {
    return NextResponse.json({ error: `Payment setup failed: ${e.message}` }, { status: 502 });
  }
}
