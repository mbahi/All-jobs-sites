// UNVERIFIED — built without being able to load jobberman.com from this
// environment (its network is blocked for this session; see SETUP.md).
// The selectors below are a best-effort guess at a typical job-board
// listing-page structure, not confirmed against the real site. Treat
// this as a placeholder to replace once real page HTML or a working
// network path is available — do not assume it works until tested live.
import * as cheerio from 'cheerio';

const SEARCH_URL = 'https://www.jobberman.com/jobs';

export async function scrapeJobberman() {
  const res = await fetch(SEARCH_URL, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (!res.ok) throw new Error(`Jobberman search page returned HTTP ${res.status}`);
  const html = await res.text();
  const $ = cheerio.load(html);

  const jobs = [];
  // GUESS: adjust these selectors against the real page structure.
  $('[data-cy="listing-cards-components"] article, .job-listing, .search-result').each((_, el) => {
    const $el = $(el);
    const title = $el.find('h3, .job-title, [data-cy="listing-title-link"]').first().text().trim();
    const company = $el.find('.company-name, [data-cy="company-name"]').first().text().trim();
    const location = $el.find('.job-location, [data-cy="listing-location"]').first().text().trim();
    const relativeUrl = $el.find('a').first().attr('href');
    const description = $el.find('.job-description, p').first().text().trim();
    if (title && relativeUrl) {
      jobs.push({
        source: 'jobberman',
        external_id: relativeUrl,
        title,
        company: company || null,
        location: location || null,
        description: description || title,
        url: relativeUrl.startsWith('http') ? relativeUrl : `https://www.jobberman.com${relativeUrl}`,
      });
    }
  });
  return jobs;
}
