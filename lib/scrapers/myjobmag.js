// UNVERIFIED — same caveat as jobberman.js: built without being able to
// load myjobmag.com from this environment. Replace these selectors once
// real page HTML is available.
import * as cheerio from 'cheerio';

const SEARCH_URL = 'https://www.myjobmag.com/jobs';

export async function scrapeMyJobMag() {
  const res = await fetch(SEARCH_URL, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (!res.ok) throw new Error(`MyJobMag search page returned HTTP ${res.status}`);
  const html = await res.text();
  const $ = cheerio.load(html);

  const jobs = [];
  // GUESS: adjust these selectors against the real page structure.
  $('.job-list li, .job-item, article.job').each((_, el) => {
    const $el = $(el);
    const titleLink = $el.find('h2 a, .job-title a, a').first();
    const title = titleLink.text().trim();
    const relativeUrl = titleLink.attr('href');
    const company = $el.find('.job-company, .company').first().text().trim();
    const location = $el.find('.job-location, .location').first().text().trim();
    const description = $el.find('.job-description, p').first().text().trim();
    if (title && relativeUrl) {
      jobs.push({
        source: 'myjobmag',
        external_id: relativeUrl,
        title,
        company: company || null,
        location: location || null,
        description: description || title,
        url: relativeUrl.startsWith('http') ? relativeUrl : `https://www.myjobmag.com${relativeUrl}`,
      });
    }
  });
  return jobs;
}
