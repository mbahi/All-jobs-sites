import { redirect } from 'next/navigation';
import { createClient, createServiceClient } from '../../lib/supabaseServer.js';
import { isAdminEmail } from '../../lib/isAdmin.js';
import AdminReviewList from './AdminReviewList.jsx';

export default async function AdminPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');
  if (!isAdminEmail(user.email)) redirect('/dashboard');

  const service = createServiceClient();
  const { data: requests, error } = await service
    .from('revamp_requests')
    .select('*, cv_uploads(file_name, raw_text)')
    .order('created_at', { ascending: false });

  return (
    <div style={{ maxWidth: 800, margin: '40px auto', padding: 24 }}>
      <h1 style={{ fontSize: 20, marginBottom: 24 }}>Revamp requests (admin)</h1>
      {error && <p style={{ color: '#e37373' }}>Error: {error.message}</p>}
      <AdminReviewList requests={requests || []} />
    </div>
  );
}
