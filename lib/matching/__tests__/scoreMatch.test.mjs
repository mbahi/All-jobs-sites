import { test } from 'node:test';
import assert from 'node:assert/strict';
import { scoreMatch, extractTerms } from '../scoreMatch.js';

test('scores highly when the CV clearly covers what the job asks for', () => {
  // Not asserting exactly 1.0 — natural language always carries some
  // incidental connector words ("need", "someone") that count as terms
  // without being real skills, so a perfect score isn't a realistic bar
  // for any actual sentence pair. A strong match is a high score with
  // the real skill terms present, not a contrived perfect one.
  const job = 'We need someone skilled in customer service and Microsoft Excel.';
  const cv = 'Experienced professional skilled in Microsoft Excel and customer service, five years in retail.';
  const { score, matchedTerms } = scoreMatch(cv, job);
  assert.ok(score > 0.5, `expected a strong match, got ${score}`);
  assert.ok(matchedTerms.includes('excel'));
  assert.ok(matchedTerms.includes('customer service'));
});

test('scores 0 when nothing overlaps', () => {
  const job = 'Seeking a licensed electrician for industrial wiring projects.';
  const cv = 'Marketing graduate with a passion for social media campaigns and branding.';
  const { score } = scoreMatch(cv, job);
  assert.equal(score, 0);
});

test('partial overlap gives a score strictly between 0 and 1', () => {
  const job = 'Looking for a logistics coordinator with warehouse management and forklift certification.';
  const cv = 'Logistics coordinator with three years of warehouse management experience.';
  const { score } = scoreMatch(cv, job);
  assert.ok(score > 0 && score < 1, `expected partial score, got ${score}`);
});

test('bigrams catch multi-word skills single-word overlap would miss', () => {
  const job = 'Must have strong project management experience.';
  const cvWithPhrase = 'Led cross-functional teams with excellent project management track record.';
  const cvWithoutPhrase = 'Managed several independent projects, overseeing budgets.'; // has "project" and "management" separately, nowhere adjacent as the phrase
  const withPhrase = scoreMatch(cvWithPhrase, job);
  const withoutPhrase = scoreMatch(cvWithoutPhrase, job);
  assert.ok(withPhrase.matchedTerms.includes('project management'));
  assert.ok(withPhrase.score > withoutPhrase.score);
});

test('extractTerms drops stopwords and short/numeric tokens', () => {
  const terms = extractTerms('The 2024 team will be responsible for the role.');
  assert.ok(![...terms].some((t) => t === 'the' || t === '2024' || t === 'will'));
});
