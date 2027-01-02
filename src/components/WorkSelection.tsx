'use client';

import { ActionIcon } from '@/components/ActionIcon';
import { createContext, Suspense, useContext, useState, ViewTransition, type ReactNode } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { archivePath } from '@/data/archive';
import type { ProjectLink, ProjectPreview } from '@/data/content';

// Keep the preview selected across App Router navigations, including browser Back.
const Selection = createContext<[string, (slug: string) => void] | null>(null);

export function WorkSelection({ children }: { children: ReactNode }) {
  const selection = useState('');
  return <Selection value={selection}>{children}</Selection>;
}

export function useWorkSelection() {
  return useContext(Selection)!;
}

export function TimelineProjectLink({ entry, project, children }: {
  entry: string; project: string; children: ReactNode;
}) {
  return (
    <Link href={'/work/' + project + '/?timeline=' + entry} prefetch={false}
      onNavigate={() => history.replaceState(history.state, '', '#entry-' + entry)}>
      {children}
    </Link>
  );
}

type NavigationProps = { preview: ProjectPreview; next?: ProjectLink; children?: ReactNode };

function CaseLink({ preview, next, children, query }: NavigationProps & { query?: URLSearchParams }) {
  // Carry the originating entry through subsequent "Next project" links.
  const entry = query?.get('timeline');
  const origin = query?.get('archive');
  const params = new URLSearchParams();
  if (entry && /^[a-z0-9-]+$/.test(entry)) {
    if (!next) return <Link className="text-link" href={'/experience/#entry-' + entry}><ActionIcon name="left" /> Back to timeline</Link>;
    params.set('timeline', entry);
  } else if (query?.get('from') === 'experience') {
    if (!next) return <Link className="text-link" href="/#experience"><ActionIcon name="left" /> Back to experience</Link>;
    params.set('from', 'experience');
  } else if (origin && /^[a-z0-9-]+$/.test(origin)) {
    for (const key of ['view', 'category', 'year']) {
      const value = query?.get(key);
      if (value) params.set(key, value);
    }
    const page = Number(query?.get('page'));
    const archivePage = Number.isSafeInteger(page) && page > 1 ? page : 1;
    if (!next) {
      const href = archivePath(archivePage) + (params.size ? '?' + params : '') + '#project-' + origin;
      return (
        <Link className="text-link" href={href} transitionTypes={['close-project', preview]}>
          <ActionIcon name="left" /> Back to archive
        </Link>
      );
    }
    if (archivePage > 1) params.set('page', String(archivePage));
    params.set('archive', origin);
  }
  if (!next) return children;
  return (
    <Link href={'/work/' + next.slug + '/' + (params.size ? '?' + params : '')}
      className="case-next" transitionTypes={['next-project', preview]}>
      <span className="mono">Next project</span>
      <ViewTransition name={'case-title-' + next.slug} default="none" share="project-title">
        <span className="case-next-title">{next.title}</span>
      </ViewTransition>{' '}
      <ActionIcon name="right" />
    </Link>
  );
}

function ContextualLink(props: NavigationProps) {
  const query = useSearchParams();
  return <CaseLink {...props} query={query} />;
}

export function CaseNavigation(props: NavigationProps) {
  return (
    <Suspense fallback={<CaseLink {...props} />}>
      <ContextualLink {...props} />
    </Suspense>
  );
}

export function BackToWork({ slug, preview }: { slug: string; preview: ProjectPreview }) {
  const [, select] = useWorkSelection();
  return (
    <>
      <Link className="text-link back-index" href="/#work" transitionTypes={['close-project', preview]} onNavigate={() => select(slug)}>
        <ActionIcon name="left" /> Back to work
      </Link>
      <Link className="text-link back-preview" href={'/#project-' + slug} transitionTypes={['close-project', preview]} onNavigate={() => select(slug)}>
        <ActionIcon name="left" /> Back to work
      </Link>
    </>
  );
}
