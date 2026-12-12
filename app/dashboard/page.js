import { redirect } from 'next/navigation';
import { createClient } from '../../lib/supabaseServer.js';
import DashboardClient from './DashboardClient.jsx';

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect('/login');

  const { data: revampRequests } = await supabase
    .from('revamp_requests')
    .select('*')
    .order('created_at', { ascending: false });

  return <DashboardClient initialRevampRequests={revampRequests || []} />;
}
