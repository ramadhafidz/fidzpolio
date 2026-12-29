'use client';

import { useState } from 'react';
import Link from 'next/link';
import { selected } from '@/data/portfolio';
import { ProjectArt } from './ProjectArt';

export function SelectedWork() {
  const [index, setIndex] = useState(0);
  return (
    <div className="feature-grid">
      <div className="work-index">
        <h2 id="work-title">Selected work.</h2>
        {selected.map((entry, i) => (
          <button type="button" className="project-option" key={entry.slug} data-entry
            aria-pressed={index === i} aria-controls="project-preview" onClick={() => setIndex(i)}>
            <span className="mono">0{i + 1}</span>
            <span>{entry.title}<small>{entry.category}</small></span>
            <span aria-hidden="true">→</span>
          </button>
        ))}
      </div>
      <div id="project-preview" aria-live="polite">
        {selected.map((project, i) => (
          <Link className="project-preview" data-selected={index === i} key={project.slug}
            href={'/work/' + project.slug + '/'} aria-label={'Read case study for ' + project.title}>
            <h3>{project.title}</h3>
            <ProjectArt slug={project.slug} />
            <div className="mono preview-meta"><span>Concept art</span><span>{project.stack}</span></div>
            <p>{project.summary}</p>
            <span className="text-link">Read case study ↗</span>
          </Link>
        ))}
      </div>
    </div>
  );
}
