import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Metadata } from 'next';
import Link from 'next/link';
import { ActionIcon } from '@/components/ActionIcon';
import { Motion } from '@/components/Motion';
import { cv } from '@/data/portfolio';
import { availability, site } from '@/data/site';
import './cv.css';

const title = site.owner + ' · CV';
export const metadata: Metadata = {
  title: 'CV · ' + site.owner,
  description: site.description,
  alternates: { canonical: '/cv/' },
  openGraph: { title, description: site.description, url: '/cv/', images: ['/og.png'] },
};

export default function CVPage() {
  // The checked-in print document is the only source. Never interpolate visitor or CMS input here.
  const document = readFileSync(join(process.cwd(), 'docs/cv.html'), 'utf8');
  const body = document.match(/<body>([\s\S]+)<\/body>/)?.[1];
  if (!body) throw new Error('Missing CV body in docs/cv.html');

  return (
    <article className="cv-page wrap">
      <Motion />
      <div className="cv-tools">
        <Link className="text-link" href="/"><ActionIcon name="left" /> Portfolio</Link>
        <a className="button" href={cv} download>Download CV <ActionIcon name="download" /></a>
      </div>
      <div className="cv-status mono">
        <span>Curriculum vitae</span>
        <span className="availability">{availability.label}</span>
      </div>
      <div className="cv-document" dangerouslySetInnerHTML={{ __html: body }} />
    </article>
  );
}
