import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Metadata } from 'next';
import { PikoOS } from '@/components/pikoos/PikoOS';
import { getPortfolio } from '@/data/getPortfolio';
import { site } from '@/data/site';

export const metadata: Metadata = {
  title: `PikoOS 1.0 · ${site.brand}`,
  description: 'Hidden retro desktop unlocked with all five fidzpolio achievements.',
  robots: { index: false, follow: false },
};

export default function PikoOSPage() {
  const { studies } = getPortfolio();
  // Reuse the checked-in print CV source. Never interpolate visitor or CMS input here.
  const document = readFileSync(join(process.cwd(), 'docs/cv.html'), 'utf8');
  const cvHtml = document.match(/<body>([\s\S]+)<\/body>/)?.[1];
  if (!cvHtml) throw new Error('Missing CV body in docs/cv.html');

  const summaries = studies.map(({ slug, title, category, status, stack, summary, highlights, repo }) => ({
    slug, title, category, status, stack, summary, highlights, repo,
  }));

  return <PikoOS studies={summaries} cvHtml={cvHtml} />;
}
