// Deterministic CV-to-job matching — no ML/embeddings, no "AI match
// score" dressed up as something smarter than it is. The score is:
// what fraction of this job listing's own significant terms also show
// up in the CV. `matchedTerms` is the actual overlap, so a user can see
// exactly why a score is what it is, not just trust a black-box number
// — same transparency principle as classifyTrade's `detail` field in
// the trade journal project.

const STOPWORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'of', 'to', 'in', 'on', 'at', 'for',
  'with', 'by', 'from', 'as', 'is', 'are', 'was', 'were', 'be', 'been', 'being',
  'this', 'that', 'these', 'those', 'it', 'its', 'we', 'you', 'your', 'our',
  'will', 'would', 'should', 'can', 'could', 'may', 'might', 'must',
  'have', 'has', 'had', 'do', 'does', 'did', 'not', 'no', 'all', 'any',
  'job', 'role', 'position', 'work', 'working', 'company', 'team', 'candidate',
  'experience', 'responsible', 'responsibilities', 'requirement', 'requirements',
  'required', 'skills', 'ability', 'strong', 'good', 'excellent', 'years',
  'including', 'etc', 'also', 'such', 'other', 'applicant', 'applicants',
]);

function normalize(text) {
  return text.toLowerCase().replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
}

// Significant single words (3+ letters, not a stopword) plus adjacent-word
// bigrams ("project management", "customer service") — bigrams catch
// multi-word skills that single-word overlap would miss or over-credit.
export function extractTerms(text) {
  const words = normalize(text).filter((w) => w.length >= 3 && !STOPWORDS.has(w) && !/^\d+$/.test(w));
  const terms = new Set(words);
  for (let i = 0; i < words.length - 1; i++) {
    terms.add(`${words[i]} ${words[i + 1]}`);
  }
  return terms;
}

// score: fraction of the job listing's distinct significant terms that
// also appear in the CV. 0 means no overlap at all; 1 means every term
// the job mentions is also in the CV (not the same as "guaranteed hire,"
// just "lexically, this CV covers what the listing asks for").
export function scoreMatch(cvText, jobText) {
  const cvTerms = extractTerms(cvText);
  const jobTerms = extractTerms(jobText);
  const matched = [...jobTerms].filter((t) => cvTerms.has(t));
  const score = jobTerms.size ? matched.length / jobTerms.size : 0;
  return { score, matchedTerms: matched.sort() };
}
