'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Study } from '@/data/content';
import { mediaLabel } from '@/data/portfolio';
import { ProjectMedia } from './ProjectMedia';

type Project = Pick<Study, 'slug' | 'title' | 'category' | 'year' | 'stack' | 'media'> & { number: string };
type Props = { projects: Project[] };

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

function Archive({ projects, query }: Props & { query: URLSearchParams }) {
  const categories = [...new Set(projects.map(p => p.category))].sort();
  const years = [...new Set(projects.flatMap(p => p.year ? [String(p.year)] : []))].sort().reverse();
  const category = categories.find(c => c === query.get('category')) ?? '';
  const year = years.find(y => y === query.get('year')) ?? '';
  const list = query.get('view') === 'list';
  const matches = projects.filter(p => (!category || category === p.category) && (!year || year === String(p.year)));
  const results = useRef<HTMLUListElement>(null);
  const [playing, setPlaying] = useState('');

  useLayoutEffect(() => {
    // History traversal can restore the scroll offset against the unfiltered grid.
    const target = document.getElementById(location.hash.slice(1));
    if (target && results.current?.contains(target)) target.scrollIntoView({ behavior: 'instant' });
  }, []);

  useEffect(() => {
    const video = results.current?.querySelector('video');
    if (!video) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) setPlaying('');
    });
    observer.observe(video);
    return () => observer.disconnect();
  }, [playing]);

  const params = new URLSearchParams();
  if (list) params.set('view', 'list');
  if (category) params.set('category', category);
  if (year) params.set('year', year);

  function update(changes: Record<string, string>) {
    setPlaying('');
    // replaceState updates the URL before React commits the previous selection.
    const next = new URLSearchParams(location.search);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    window.history.replaceState(null, '', '/work/' + (next.size ? '?' + next : ''));
  }

  function rememberProject(slug: string) {
    setPlaying('');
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
        {matches.map(({ slug, title, category, number, stack, year, media }) => {
          const search = new URLSearchParams(params);
          search.set('archive', slug);
          const active = playing === slug;
          return (
            <li key={slug} id={'project-' + slug}>
              <Link className="archive-project" href={'/work/' + slug + '/?' + search} prefetch={false}
                onNavigate={() => rememberProject(slug)}>
                <ProjectMedia slug={slug} media={media} previewing={active} onPreviewEnd={() => setPlaying('')} />
                <span className="archive-number mono">{number}</span>
                <h2>{title}</h2>
                <span className="archive-category">
                  {category}{year && ' / ' + year}
                  <span className="archive-stack">{stack}</span>
                </span>
                <span className="archive-media mono">{mediaLabel(media)}</span>
                <svg className="archive-arrow" width="20" viewBox="0 0 20 20" fill="currentColor" aria-hidden="true">
                  <path d="M4 0h16v16h-3V5h-2v3h-3v3H9v3H6v3H3v3H0v-4h3v-3h3v-3h3V7h3V4h2V3H4z" />
                </svg>
              </Link>
              {media.video && (
                <button className="archive-play" aria-label={(active ? 'Stop preview of ' : 'Play preview of ') + title}
                  onClick={() => setPlaying(active ? '' : slug)}>
                  <svg width="16" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
                    <path d={active ? 'M2 2h12v12H2z' : 'M2 0h3v2h3v2h3v2h3v4h-3v2H8v2H5v2H2z'} />
                  </svg>
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}

function FilteredArchive({ projects }: Props) {
  const query = useSearchParams();
  return <Archive projects={projects} query={query} />;
}

export function ProjectArchive({ projects }: Props) {
  // Export the complete grid as HTML even when the query string is unavailable.
  return (
    <Suspense fallback={<Archive projects={projects} query={new URLSearchParams()} />}>
      <FilteredArchive projects={projects} />
    </Suspense>
  );
}
