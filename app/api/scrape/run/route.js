// GET, header Authorization: Bearer <CRON_SECRET> — triggers all
// scrapers. Vercel Cron (see vercel.json) calls paths with GET and
// automatically attaches this exact header when CRON_SECRET is set in
// the project's env vars, so the env var name must match theirs, not an
// arbitrary one — a custom name would never actually get sent.
import { NextResponse } from 'next/server';
import { runAllScrapers } from '../../../../lib/scrapers/runScrapers.js';

export async function GET(request) {
  const auth = request.headers.get('authorization');
  if (auth !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Not authorized' }, { status: 401 });
  }
  const results = await runAllScrapers();
  return NextResponse.json({ results });
}
