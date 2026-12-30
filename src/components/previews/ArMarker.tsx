import { useState } from 'react';
import frame from './Preview.module.css';
import styles from './ArMarker.module.css';

export function ArMarkerPreview({ title }: { title: string }) {
  const [locked, setLocked] = useState(false);

  return (
    <div className={`${frame.stage} ${frame.pulseStage}`}>
      <div className={styles.arWrap} data-locked={locked}>
        <span className={frame.pulseTitle}>{title} · reticle</span>
        <svg viewBox="0 0 120 76" className={styles.arSvg} fill="currentColor" aria-hidden="true">
          <path d="M22 20v-8h8m60 0h8v8m0 36v8h-8m-60 0h-8v-8" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="M36 56l24-10 24 10-24 10Z" fill="var(--c-accent-on-dark)" />
          <g className={styles.arCube}>
            <path d="M60 16l17 8v17l-17 8-17-8V24Z" fill="var(--ink)" stroke="var(--c-lime)" strokeWidth="2" />
            <path d="M60 16l17 8-17 8-17-8Z" fill="var(--c-lime)" />
            <path d="M49 31h4v5h-4zm7 3h4v5h-4z" fill="var(--c-lime)" />
          </g>
        </svg>
        <button type="button" className={frame.serverCycle} aria-pressed={locked}
          onClick={() => setLocked(v => !v)}>
          Lock marker <span aria-hidden="true">{locked ? '✓' : '◈'}</span>
        </button>
      </div>
    </div>
  );
}
