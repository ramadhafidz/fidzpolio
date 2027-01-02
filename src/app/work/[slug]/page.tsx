import { ViewTransition } from 'react';
import { ActionIcon } from '@/components/ActionIcon';
import { archivePage, archivePath } from '@/data/archive';
import { BackToWork, CaseNavigation } from '@/components/WorkSelection';
import { Motion } from '@/components/Motion';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ProjectMedia } from '@/components/ProjectMedia';
import { ShareProject } from '@/components/ShareProject';
import { StudyAnswers } from '@/components/chat/Chat';
import { getStudyAnswers } from '@/data/knowledge';
import { experienceProjectSlugs } from '@/data/content';
import { getPortfolio, getPublication } from '@/data/getPortfolio';
import { mediaLabel } from '@/data/portfolio';

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return getPortfolio().studies.map(({ slug }) => ({ slug }));
}

async function getStudy(params: Props['params']) {
  const { slug } = await params;
  const study = getPortfolio().studies.find(entry => entry.slug === slug);
  if (!study) notFound();
  return study;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const study = await getStudy(params);
  const title = study.title + ' · Hafidz Ramadhan';
  const url = '/work/' + study.slug + '/';
  return {
    title,
    description: study.summary,
    alternates: { canonical: url },
    openGraph: { title, description: study.summary, url, type: 'article', images: ['/og.png'] },
    twitter: { card: 'summary_large_image', title, description: study.summary, images: ['/og.png'] },
  };
}

export default async function WorkDetailPage({ params }: Props) {
  const study = await getStudy(params);
  const { studies, selected, records } = getPortfolio();
  const index = studies.findIndex(project => project.slug === study.slug);
  const next = studies[(index + 1) % studies.length];
  const onHome = selected.some(project => project.slug === study.slug);
  const inExperience = records.some(entry => experienceProjectSlugs(entry).includes(study.slug));
  return (
    <article className="case wrap">
      <StudyAnswers answers={getStudyAnswers(getPublication().chat.knowledge, study.slug)} />
      <Motion key={study.slug} />
      <div className="case-tools">
        <CaseNavigation preview={study.preview}>
          {onHome ? <BackToWork slug={study.slug} preview={study.preview} /> : inExperience ? (
            <Link className="text-link" href="/#experience"><ActionIcon name="left" /> Back to experience</Link>
          ) : (
            <Link className="text-link" transitionTypes={['close-project', study.preview]}
              href={archivePath(archivePage(index)) + '#project-' + study.slug}>
              <ActionIcon name="left" /> Back to archive
            </Link>
          )}
        </CaseNavigation>
        <ShareProject key={study.slug} path={'/work/' + study.slug + '/'} title={study.title + ' · Hafidz Ramadhan'} />
      </div>
      <div className="feature-grid">
        <div className="case-intro">
          <div className="mono">{study.category} / {study.status}</div>
          <ViewTransition name={'case-title-' + study.slug} default="none" share="project-title">
            <h1>{study.title}</h1>
          </ViewTransition>
          <p>{study.summary}</p>
          <div className="mono">{study.stack}</div>
          {(study.demoUrl || study.repo) && (
            <div className="case-actions">
              {study.demoUrl && <a href={study.demoUrl} target="_blank" rel="noopener noreferrer" className="button">Live demo <ActionIcon name="external" /></a>}
              {study.repo && <a href={study.repo} target="_blank" rel="noopener noreferrer" className="text-link">View on GitHub <ActionIcon name="external" /></a>}
            </div>
          )}
        </div>
        <figure>
          <ProjectMedia slug={study.slug} media={study.media} />
          <figcaption className="mono">{mediaLabel(study.media)} / {study.media.caption}</figcaption>
        </figure>
      </div>
      {study.highlights && (
        <dl className="case-highlights">
          <div>
            <dt className="mono">My contribution</dt>
            <dd>{study.highlights.contribution}</dd>
          </div>
          <div>
            <dt className="mono">Outcome</dt>
            <dd>{study.highlights.outcome}</dd>
          </div>
        </dl>
      )}
      {study.notes.map(({ title, body }, i) => (
        <section key={i} data-reveal>
          <span className="mono">{String(i + 1).padStart(2, '0')}</span>
          <h2>{title}</h2>
          <p>{body}</p>
        </section>
      ))}
      {/* Animate outside Suspense so GSAP never styles a link awaiting hydration. */}
      {studies.length > 1 && (
        <div data-reveal>
          <CaseNavigation preview={next.preview} next={{ slug: next.slug, title: next.title }} />
        </div>
      )}
    </article>
  );
}
