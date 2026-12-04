'use client';

import Link from 'next/link';
import { useState } from 'react';
import type { Project } from '@/data/site';
import { ArrowIcon } from './ArrowIcon';
import { BlueprintSvg } from './BlueprintSvg';
import { ProceduralFallback } from './ProceduralFallback';

type WorkShowcaseProps = {
  projects: Project[];
};

export function WorkShowcase({ projects }: WorkShowcaseProps) {
  const [activeIdx, setActiveIdx] = useState(0);
  const [mode, setMode] = useState<'stage' | 'grid'>('stage');
  const activeProject = projects[activeIdx] ?? projects[0];

  return (
    <div className="work-showcase">
      <div className="work-showcase__controls">
        <div className="work-showcase__meta">
          <span className="mono-chip">03 CONCEPT SLOTS</span>
          <span className="work-showcase__note">
            Hover over or focus a row to switch the architecture diagram.
          </span>
        </div>

        <div className="work-view-switch" role="group" aria-label="Choose a work index view">
          <button
            type="button"
            className={`work-view-btn${mode === 'stage' ? ' is-active' : ''}`}
            aria-pressed={mode === 'stage'}
            onClick={() => setMode('stage')}
          >
            Preview Stage
          </button>
          <button
            type="button"
            className={`work-view-btn${mode === 'grid' ? ' is-active' : ''}`}
            aria-pressed={mode === 'grid'}
            onClick={() => setMode('grid')}
          >
            Matrix Grid
          </button>
        </div>
      </div>

      {mode === 'stage' ? (
        <div className="work-stage">
          <ul className="work-stage__list" aria-label="Full-stack work slots">
            {projects.map((p, i) => {
              const selected = i === activeIdx;
              return (
                <li key={p.slug}>
                  <Link
                    href={`/work/${p.slug}/`}
                    className={`work-row${selected ? ' is-active' : ''}`}
                    data-cursor="Open slot"
                    onMouseEnter={() => setActiveIdx(i)}
                    onFocus={() => setActiveIdx(i)}
                  >
                    <span className="work-row__sweep" aria-hidden="true" />
                    <span className="work-row__top">
                      <span className="work-row__idx">{p.index}</span>
                      <span className="mono-chip mono-chip--accent">{p.category}</span>
                    </span>
                    <span className="work-row__title">{p.title}</span>
                    <span className="work-row__summary">{p.summary}</span>
                    <span className="work-row__foot">
                      <span className="mono-chip">{p.focus}</span>
                      <span className="work-row__cta">
                        View slot details
                        <ArrowIcon />
                      </span>
                    </span>
                    <div className="work-row__mobile-blueprint" aria-hidden="true">
                      <BlueprintSvg project={p} compact />
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>

          <div className="work-stage__preview">
            <div className="stage-plate">
              <div className="stage-plate__corners" aria-hidden="true">
                <span>+</span>
                <span>+</span>
                <span>+</span>
                <span>+</span>
              </div>

              <div className="stage-plate__head">
                <div>
                  <span className="eyebrow">
                    {`PREVIEW ${activeProject.index} // ${activeProject.focus}`}
                  </span>
                  <h3 className="stage-plate__title">{activeProject.title}</h3>
                </div>
                <span className="mono-chip mono-chip--accent">SLOT {activeProject.index}</span>
              </div>

              <div className="stage-plate__visual">
                <div
                  className="stage-plate__gl"
                  data-gl="procedural"
                  data-gl-instant=""
                  data-gl-seed={(activeIdx * 0.42 + 0.18).toFixed(2)}
                  data-gl-tone={activeProject.tone.join(',')}
                  aria-hidden="true"
                >
                  <ProceduralFallback
                    variant={activeIdx === 1 ? 'telemetry' : activeIdx === 2 ? 'pipeline' : 'signal'}
                    alt=""
                  />
                </div>
                <div className="stage-plate__schematic">
                  <BlueprintSvg project={activeProject} />
                </div>
              </div>

              <div className="stage-plate__foot">
                <p className="stage-plate__caption">{activeProject.blueprintSummary}</p>
                <Link
                  href={`/work/${activeProject.slug}/`}
                  className="btn btn--primary"
                  data-magnetic="0.16"
                >
                  Explore slot {activeProject.index}
                  <ArrowIcon />
                </Link>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="work-grid">
          {projects.map((p, i) => (
            <article key={p.slug} className="work-card">
              <div className="work-card__media">
                <div
                  className="work-card__gl"
                  data-gl="procedural"
                  data-gl-instant=""
                  data-gl-seed={(i * 0.42 + 0.18).toFixed(2)}
                  data-gl-tone={p.tone.join(',')}
                  aria-hidden="true"
                >
                  <ProceduralFallback
                    variant={i === 1 ? 'telemetry' : i === 2 ? 'pipeline' : 'signal'}
                    alt=""
                  />
                </div>
                <div className="work-card__blueprint">
                  <BlueprintSvg project={p} compact />
                </div>
              </div>
              <div className="work-card__body">
                <div className="work-card__meta">
                  <span className="work-row__idx">{p.index}</span>
                  <span className="mono-chip mono-chip--accent">{p.category}</span>
                </div>
                <h3 className="work-card__title">{p.title}</h3>
                <p className="work-card__summary">{p.summary}</p>
                <Link href={`/work/${p.slug}/`} className="btn btn--ghost" data-cursor="Open">
                  Explore project framework
                  <ArrowIcon />
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
