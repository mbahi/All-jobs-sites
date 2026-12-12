// POST multipart/form-data { file }: parses the uploaded CV, stores the
// extracted text, and scores it against the most recent job listings —
// all server-side so the matching logic and job-listing contents never
// ship to the client.
import { NextResponse } from 'next/server';
import { createClient } from '../../../../lib/supabaseServer.js';
import { extractCvText } from '../../../../lib/cv/parseCv.js';
import { scoreMatch, extractTerms } from '../../../../lib/matching/scoreMatch.js';

const MAX_LISTINGS_TO_SCORE = 200;

export async function POST(request) {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) return NextResponse.json({ error: 'Not signed in' }, { status: 401 });

  const formData = await request.formData();
  const file = formData.get('file');
  if (!file) return NextResponse.json({ error: 'file is required' }, { status: 400 });

  let rawText;
  try {
    const buffer = Buffer.from(await file.arrayBuffer());
    rawText = await extractCvText(buffer, file.type);
  } catch (e) {
    return NextResponse.json({ error: e.message }, { status: 400 });
  }

  if (!rawText.trim()) {
    return NextResponse.json({ error: "Couldn't read any text from this file — is it a scanned image rather than a text-based PDF/DOCX?" }, { status: 400 });
  }

  const skills = [...extractTerms(rawText)];

  const { data: cvUpload, error: insertError } = await supabase
    .from('cv_uploads')
    .insert({ user_id: user.id, file_name: file.name, raw_text: rawText, skills })
    .select()
    .single();
  if (insertError) return NextResponse.json({ error: insertError.message }, { status: 500 });

  const { data: listings, error: listingsError } = await supabase
    .from('job_listings')
    .select('*')
    .order('scraped_at', { ascending: false })
    .limit(MAX_LISTINGS_TO_SCORE);
  if (listingsError) return NextResponse.json({ error: listingsError.message }, { status: 500 });

  const matches = (listings || []).map((job) => {
    const { score, matchedTerms } = scoreMatch(rawText, job.description);
    return { user_id: user.id, cv_upload_id: cvUpload.id, job_listing_id: job.id, score, matched_terms: matchedTerms };
  });

  if (matches.length) {
    const { error: matchError } = await supabase.from('cv_matches').upsert(matches, { onConflict: 'cv_upload_id,job_listing_id' });
    if (matchError) return NextResponse.json({ error: matchError.message }, { status: 500 });
  }

  const topMatches = matches
    .map((m, i) => ({ ...listings[i], score: m.score, matched_terms: m.matched_terms }))
    .sort((a, b) => b.score - a.score)
    .slice(0, 20);

  return NextResponse.json({ cvUploadId: cvUpload.id, topMatches, totalListingsScored: matches.length });
}
