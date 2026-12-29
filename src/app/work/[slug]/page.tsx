import { BackToWork } from '@/components/WorkSelection';
import { Motion } from '@/components/Motion';
import { StudyDetail } from '@/components/StudyDetail';
import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ProjectArt } from '@/components/ProjectArt';
import { studies } from '@/data/portfolio';

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() {
  return studies.map(({ slug }) => ({ slug }));
}

async function getStudy(params: Props['params']) {
  const { slug } = await params;
  const study = studies.find(entry => entry.slug === slug);
  if (!study) notFound();
  return study;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const study = await getStudy(params);
  return {
    title: study.title + ' · Hafidz Ramadhan',
    description: study.summary,
    alternates: { canonical: '/work/' + study.slug + '/' },
  };
}

export default async function WorkDetailPage({ params }: Props) {
  const study = await getStudy(params);
  const next = studies[(studies.indexOf(study) + 1) % studies.length];
  const section = study.slug === 'fidzhome' ? 'experience' : study.slug === 'cellavault' ? 'playground' : 'work';
  return (
    <article className="case wrap">
      <Motion key={study.slug} />
      {section === 'work' ? <BackToWork slug={study.slug} /> : (
        <Link className="text-link" href={'/#' + section}>← Back to {section}</Link>
      )}
      <div className="feature-grid">
        <div className="case-intro">
          <div className="mono">{study.category} / {study.status}</div>
          <h1>{study.title}</h1>
          <p>{study.summary}</p>
          <div className="mono">{study.stack}</div>
          {study.repo && <a href={study.repo} className="text-link">View on GitHub ↗</a>}
        </div>
        <figure>
          <ProjectArt slug={study.slug} />
          <figcaption className="mono">Concept illustration / {study.visual}</figcaption>
        </figure>
      </div>
      <StudyDetail slug={study.slug} />
      {study.notes.map(([title, body], i) => (
        <section key={title} data-reveal>
          <span className="mono">0{i + 1}</span>
          <h2>{title}</h2>
          <p>{body}</p>
        </section>
      ))}
      <Link href={'/work/' + next.slug + '/'} className="case-next" transitionTypes={['next-project']} data-reveal>
        <span className="mono">Next project</span> {next.title} →
      </Link>
    </article>
  );
}
