'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Suspense, useLayoutEffect, useRef, ViewTransition } from 'react';
import { archivePageSize, archivePath } from '@/data/archive';
import type { Study } from '@/data/content';
import { ArchiveThumbnail } from './previews/ArchiveThumbnail';

type Project = Pick<Study, 'slug' | 'title' | 'category' | 'year' | 'stack' | 'preview'> & { number: string };
type Props = { projects: Project[]; page: number };

function Filter({ name, options, value, onChange }: {
  name: 'category' | 'year'; options: string[]; value: string; onChange: (value: string) => void;
}) {
  return (
    <label className="archive-filter">
      <select aria-label={'Filter by ' + name} value={value} onChange={event => onChange(event.target.value)}>
        <option value="">{name === 'category' ? 'All categories' : 'All years'}</option>
        {options.map(option => <option key={option}>{option}</option>)}
      </select>
      <svg aria-hidden="true" viewBox="0 0 12 8" width="12" fill="currentColor">
        <path d="M0 0h2v2h2v2h4V2h2V0h2v4h-2v2H8v2H4V6H2V4H0z" />
      </svg>
    </label>
  );
}

function Archive({ projects, page, query }: Props & { query: URLSearchParams }) {
  const categories = [...new Set(projects.map(p => p.category))].sort();
  const years = [...new Set(projects.flatMap(p => p.year ? [String(p.year)] : []))].sort().reverse();
  const category = categories.find(c => c === query.get('category')) ?? '';
  const year = years.find(y => y === query.get('year')) ?? '';
  const list = query.get('view') === 'list';
  const matches = projects.filter(p => (!category || category === p.category) && (!year || year === String(p.year)));
  const router = useRouter();
  const pages = Math.ceil(matches.length / archivePageSize);
  const current = Math.max(1, Math.min(page, pages));
  const start = (current - 1) * archivePageSize;
  const visible = matches.slice(start, start + archivePageSize);
  const results = useRef<HTMLUListElement>(null);

  useLayoutEffect(() => {
    // History traversal can restore the scroll offset against the unfiltered grid.
    const target = document.getElementById(location.hash.slice(1));
    if (target && results.current?.contains(target)) target.scrollIntoView({ behavior: 'instant' });
  }, [current]);

  const params = new URLSearchParams();
  if (list) params.set('view', 'list');
  if (category) params.set('category', category);
  if (year) params.set('year', year);

  function update(changes: Record<string, string>) {
    // replaceState updates the URL before React commits the previous selection.
    const next = new URLSearchParams(location.search);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    const destination = 'view' in changes ? current : 1;
    const href = archivePath(destination) + (next.size ? '?' + next : '');
    if (destination !== page) router.replace(href, { scroll: false });
    else window.history.replaceState(null, '', href);
  }

  function pageHref(destination: number) {
    return archivePath(destination) + (params.size ? '?' + params : '') + '#archive-title';
  }

  function rememberProject(slug: string) {
    history.replaceState(history.state, '', '#project-' + slug);
  }

  return (
    <>
      <div className="archive-tools">
        <div className="archive-filters">
          <Filter name="category" options={categories} value={category} onChange={category => update({ category })} />
          {years.length > 0 && <Filter name="year" options={years} value={year} onChange={year => update({ year })} />}
        </div>
        <div className="archive-views" role="group" aria-label="Project layout">
          <button aria-pressed={!list} onClick={() => update({ view: '' })}>
            <svg width="16" viewBox="0 0 16 16" aria-hidden="true" fill="currentColor">
              <path d="M0 0h7v7H0zm9 0h7v7H9zM0 9h7v7H0zm9 0h7v7H9z" />
            </svg>
            <span>Grid</span>
          </button>
          <button aria-pressed={list} onClick={() => update({ view: 'list' })}>
            <svg width="16" viewBox="0 0 16 16" aria-hidden="true" fill="currentColor">
              <path d="M0 1h16v3H0zm0 5.5h16v3H0zM0 12h16v3H0z" />
            </svg>
            <span>List</span>
          </button>
        </div>
      </div>
      <div className="archive-count mono">
        <span role="status">{matches.length} {matches.length === 1 ? 'project' : 'projects'}</span>
        {(category || year) && <button onClick={() => update({ category: '', year: '' })}>Clear filters ×</button>}
      </div>
      {!matches.length && <p>No projects match both filters. Try another category or year.</p>}
      <ul className="archive-results" data-layout={list ? 'list' : 'grid'} ref={results}>
        {visible.map(({ slug, title, category, number, stack, year, preview }) => {
          const search = new URLSearchParams(params);
          search.set('archive', slug);
          if (current > 1) search.set('page', String(current));
          return (
            <li key={slug} id={'project-' + slug}>
              <Link className="archive-project" href={'/work/' + slug + '/?' + search} prefetch={false}
                onNavigate={() => rememberProject(slug)}>
                <ViewTransition name={'work-' + slug} default="none" share="project"
                  enter={{ 'next-project': 'project-next', default: 'none' }}>
                  <ArchiveThumbnail preset={preview} />
                </ViewTransition>
                <span className="archive-number mono">{number}</span>
                <h2>{title}</h2>
                <span className="archive-category">
                  {category}{year && ' / ' + year}
                  <span className="archive-stack">{stack}</span>
                </span>
                <svg className="archive-arrow" width="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path d="M4 0h16v16h-4V7h-2v2h-2v2h-2v2H8v2H6v2H4v2H0v-4h2v-2h2v-2h2V9h2V7h2V5h2V4H4z" />
                </svg>
              </Link>
            </li>
          );
        })}
      </ul>
      {pages > 1 && (
        <nav className="archive-pages" aria-label="Project pages">
          {current > 1 && <Link prefetch={false} href={pageHref(current - 1)} rel="prev">← Previous</Link>}
          <span className="mono" aria-current="page">Page {current} / {pages}</span>
          {current < pages && <Link prefetch={false} href={pageHref(current + 1)} rel="next">Next →</Link>}
        </nav>
      )}
    </>
  );
}

function FilteredArchive(props: Props) {
  return <Archive {...props} query={useSearchParams()} />;
}

export function ProjectArchive(props: Props) {
  return (
    <Suspense fallback={<Archive {...props} query={new URLSearchParams()} />}>
      <FilteredArchive {...props} />
    </Suspense>
  );
}
