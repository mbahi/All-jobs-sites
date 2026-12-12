// Runs every scraper and upserts whatever they find. A single scraper
// failing (a site changed its layout, a network blip) doesn't block the
// others — each result is reported separately so a broken scraper is
// visible, not silently masked by the others still working.
import { createServiceClient } from '../supabaseServer.js';
import { scrapeJobberman } from './jobberman.js';
import { scrapeMyJobMag } from './myjobmag.js';

const SCRAPERS = [
  { name: 'jobberman', run: scrapeJobberman },
  { name: 'myjobmag', run: scrapeMyJobMag },
];

export async function runAllScrapers() {
  const service = createServiceClient();
  const results = [];

  for (const { name, run } of SCRAPERS) {
    try {
      const jobs = await run();
      if (jobs.length) {
        const { error } = await service.from('job_listings').upsert(jobs, { onConflict: 'source,external_id' });
        if (error) throw error;
      }
      results.push({ source: name, found: jobs.length, error: null });
    } catch (e) {
      results.push({ source: name, found: 0, error: e.message });
    }
  }

  return results;
}
