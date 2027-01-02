import { ActionIcon } from '@/components/ActionIcon';
import type { Metadata } from 'next';
import Link from 'next/link';
import { RoleProjects } from '@/components/RoleProjects';
import { Motion } from '@/components/Motion';
import { TimelineProjectLink } from '@/components/WorkSelection';
import { getPortfolio } from '@/data/getPortfolio';
import { cv } from '@/data/portfolio';
import './timeline.css';

export const metadata: Metadata = {
  title: 'Experience · Hafidz Ramadhan',
  description: 'My experience building client applications, contributing to open source and running my own infrastructure.',
  alternates: { canonical: '/experience/' },
};

export default function ExperiencePage() {
  const { timeline } = getPortfolio();
  const groups = timeline.filter(({ year }, i) => !i || year !== timeline[i - 1].year);

  return (
    <section className="timeline wrap" aria-labelledby="timeline-title">
      <Motion />
      <div className="timeline-actions">
        <Link className="text-link" href="/#experience"><ActionIcon name="left" /> Back to home</Link>
        <a className="text-link" href={cv} download>Download CV <ActionIcon name="download" /></a>
      </div>
      <h1 id="timeline-title">Experience<span>.</span></h1>
      {groups.length > 1 && (
        <nav className="timeline-years mono" aria-label="Jump to year">
          {groups.map(({ year, slug }) => (
            <a key={slug} href={'#entry-' + slug}>{year ?? 'More experience'} <ActionIcon name="down" /></a>
          ))}
        </nav>
      )}
      <ol className="timeline-list">
        {timeline.map(({ slug, category, title, description, link, projects, year }, i) => {
          const label = link && <>{link.label} <ActionIcon name={'project' in link ? 'right' : 'external'} /></>;
          return (
            <li key={slug} id={'entry-' + slug}>
              <div className="timeline-index">
                {year ? <time dateTime={String(year)}>{year}</time> : (
                  <span aria-hidden="true">{String(i + 1).padStart(2, '0')}</span>
                )}
              </div>
              <div className="timeline-step" aria-hidden="true">
                <span className="timeline-fill" />
                <span className="timeline-pin">
                  <svg viewBox="0 0 12 12" fill="currentColor">
                    <path d="M0 5h2v2h2v1h1V6h2V4h2V2h3v3h-2v2H8v2H6v2H3V9H1V7H0z" />
                  </svg>
                </span>
              </div>
              <div className="timeline-copy">
                <span className="mono">{category}</span>
                <h2>{title}</h2>
                <p>{description}</p>
                {projects && <RoleProjects projects={projects} timelineEntry={slug} />}
                {link && ('project' in link
                  ? <TimelineProjectLink entry={slug} project={link.project}>{label}</TimelineProjectLink>
                  : <a href={link.href} target="_blank" rel="noopener noreferrer">{label}</a>)}
              </div>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
