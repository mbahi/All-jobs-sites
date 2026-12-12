// PATCH { draftText?, status?, adminNotes? }: lets an admin save a draft
// revamp and/or move a request through review states. Uses the service
// role client deliberately — an admin acts on another user's row, which
// normal RLS (correctly) forbids.
import { NextResponse } from 'next/server';
import { createClient, createServiceClient } from '../../../../../lib/supabaseServer.js';
import { isAdminEmail } from '../../../../../lib/isAdmin.js';

const ALLOWED_STATUSES = ['queued', 'admin_review', 'approved', 'delivered', 'rejected'];

export async function PATCH(request, { params }) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user || !isAdminEmail(user.email)) {
    return NextResponse.json({ error: 'Not authorized' }, { status: 403 });
  }

  const { id } = await params;
  const { draftText, status, adminNotes } = await request.json();
  if (status && !ALLOWED_STATUSES.includes(status)) {
    return NextResponse.json({ error: `status must be one of ${ALLOWED_STATUSES.join(', ')}` }, { status: 400 });
  }

  const update = { updated_at: new Date().toISOString() };
  if (draftText != null) update.draft_text = draftText;
  if (status != null) update.status = status;
  if (adminNotes != null) update.admin_notes = adminNotes;

  const service = createServiceClient();
  const { data, error } = await service.from('revamp_requests').update(update).eq('id', id).select().single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ revampRequest: data });
}
