'use client';

import { ActionIcon } from '@/components/ActionIcon';
import { useEffect, useRef, useState, ViewTransition, type KeyboardEvent } from 'react';
import Link from 'next/link';
import type { Study } from '@/data/content';
import { ProjectPreview } from './previews/ProjectPreview';
import { useWorkSelection } from './WorkSelection';

type Preview = Pick<Study, 'slug' | 'title' | 'category' | 'stack' | 'summary' | 'preview'>;

export function SelectedWork({ selected, total }: { selected: Preview[]; total: number }) {
  const [slug, select] = useWorkSelection();
  const index = Math.max(0, selected.findIndex(entry => entry.slug === slug));
  const options = useRef<HTMLDivElement>(null);
  const hover = useRef<number | undefined>(undefined);
  const [switched, setSwitched] = useState(false);

  function cancelHover() {
    window.clearTimeout(hover.current);
    hover.current = undefined;
  }

  useEffect(() => {
    const linked = selected.find(entry => location.hash === '#project-' + entry.slug);
    if (linked) select(linked.slug);
    return cancelHover;
  }, [select, selected]);

  function rememberProject(next: string) {
    cancelHover();
    select(next);
    // Restore the exact stacked card on history traversal, even after a long scroll.
    const hash = matchMedia('(max-width: 760px)').matches ? '#project-' + next : '#work';
    if (location.hash !== hash) history.replaceState(history.state, '', hash);
  }

  function choose(next: string, animate: boolean) {
    cancelHover();
    setSwitched(animate);
    select(next);
  }

  function navigate(event: KeyboardEvent<HTMLButtonElement>, i: number) {
    const count = selected.length;
    const keys: Record<string, number> = {
      ArrowUp: (i + count - 1) % count, ArrowDown: (i + 1) % count,
      Home: 0, End: count - 1,
    };
    const next = keys[event.key];
    if (next === undefined) return;
    event.preventDefault();
    choose(selected[next].slug, false);
    options.current?.querySelectorAll('button')[next].focus({ preventScroll: true });
  }

  return (
    <div className="feature-grid">
      <div className="work-index">
        <h2 id="work-title">Selected work.</h2>
        <div className="project-list" role="group" aria-labelledby="work-title" ref={options}>
          {selected.map((entry, i) => (
            <button type="button" className="project-option" key={entry.slug} data-entry
              aria-pressed={index === i} aria-controls="project-preview"
              onPointerMove={event => {
                // Crossing a row on the way to the artwork shouldn't replace it.
                if (index === i || event.buttons || hover.current !== undefined) return;
                if (event.pointerType !== 'mouse' || !matchMedia('(any-hover: hover)').matches) return;
                hover.current = window.setTimeout(() => {
                  hover.current = undefined;
                  if (!document.querySelector('#project-preview :focus-visible')) choose(entry.slug, true);
                }, 85);
              }}
              onPointerLeave={cancelHover} onKeyDown={event => navigate(event, i)}
              onClick={event => choose(entry.slug, event.detail > 0)}>
              <span>{entry.title}<small>{entry.category}</small></span>
              <ActionIcon name="right" />
            </button>
          ))}
        </div>
      </div>
      <div id="project-preview" data-switched={switched} onFocus={cancelHover}>
        <span className="sr-only" role="status">{selected[index].title} preview</span>
        {selected.map((project, i) => (
          <article className="project-preview" id={'project-' + project.slug} data-selected={index === i}
            key={project.slug}>
            <h3>
              <Link href={'/work/' + project.slug + '/'} transitionTypes={['open-project', project.preview]}
                onNavigate={() => rememberProject(project.slug)}>
                {project.title} <ActionIcon name="right" />
              </Link>
            </h3>
            <div className="project-image">
              <ViewTransition name={'work-' + project.slug} default="none" share="project">
                <ProjectPreview preset={project.preview} title={project.title} />
              </ViewTransition>
            </div>
            <div className="preview-copy">
              <ul className="preview-stack" aria-label="Technology stack">
                {project.stack.split(/\s+\/\s+/).map(tool => <li key={tool}>{tool}</li>)}
              </ul>
              <p>{project.summary}</p>
              <Link className="button" href={'/work/' + project.slug + '/'} transitionTypes={['open-project', project.preview]}
                onNavigate={() => rememberProject(project.slug)}
                aria-label={'Read case study for ' + project.title}>
                Read case study <ActionIcon name="right" />
              </Link>
            </div>
          </article>
        ))}
      </div>
      <Link className="text-link archive-link" href="/work/" data-entry>
        View all projects ({total}) <ActionIcon name="right" />
      </Link>
    </div>
  );
}
