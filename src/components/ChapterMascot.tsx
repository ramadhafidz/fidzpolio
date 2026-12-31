'use client';

import { useDiscovery } from './Discovery';
import { Mascot } from './Mascot';

type Action = 'chase' | 'stamp' | 'launch' | 'mail';

function FlightTrail() {
  return (
    <g data-trail="" shapeRendering="crispEdges">
      <defs>
        <g id="piko-stripes">
          <path d="M0 31h10v10H0z" fill="var(--c-lime)" />
          <path d="M0 41h10v10H0z" fill="var(--lavender)" />
          <path d="M0 51h10v10H0z" fill="var(--c-accent-on-dark)" />
          <path d="M0 61h10v10H0z" fill="var(--violet-deep)" />
        </g>
      </defs>
      {Array.from({ length: 12 }, (_, i) => {
        const x = 382 + i * 10;
        // Start mid-cycle so the whole wave is visible on the first frame.
        const animationDelay = `${(i - 12) * 80}ms`;
        return (
          <g key={i} data-stream="" style={{ animationDelay }}>
            {i < 9 ? <use href="#piko-stripes" x={x} /> : (
              <>
                {i !== 10 && <rect x={x} y="41" width="10" height="10" fill="var(--lavender)" />}
                {i !== 11 && <rect x={x} y="51" width="10" height="10" fill="var(--c-accent-on-dark)" />}
              </>
            )}
          </g>
        );
      })}
      <path data-glint="" d="M396 11h2v3h3v2h-3v3h-2v-3h-3v-2h3z" />
      <path data-glint="" d="M387 84h4v4h-4z" fill="var(--c-lime)" />
    </g>
  );
}

export function ChapterMascot({ action }: { action: Action }) {
  const { glyph } = useDiscovery();
  const puzzled = action === 'stamp' && glyph === 'bug';
  const interactive = action === 'stamp';
  return (
    <div className="mascot-origin" aria-hidden={!interactive}>
      <span className="chapter-mascot" data-action={action}>
        <svg viewBox={action === 'launch' ? '320 1 182 100' : '320 1 100 100'}
          fill="currentColor" focusable="false" aria-hidden="true">
          {action === 'chase' && (
            <rect data-target="" x="319" y="47" width="13" height="13" fill="var(--c-accent)" />
          )}
          {action === 'launch' && <FlightTrail />}
          <g data-bounce="">
            <g transform={puzzled ? 'rotate(-13 370 51)' : undefined}>
              <Mascot pixel={action === 'launch'} reactive={action === 'stamp' || action === 'launch'} />
            </g>
          </g>
          {action === 'stamp' && (
            <>
              <g data-sticker="" transform="translate(3 3)">
                <g data-badge="">
                  <circle cx="395" cy="70" r="17" fill="var(--c-lime)" stroke="currentColor" strokeWidth="2" />
                  {puzzled ? <path d="M388 60h13v3h3v7h-4v3h-3v2h-5v-5h4v-3h3v-3h-7v3h-4zm4 17h5v4h-5z" />
                    : <path d="M386 69l6 6 12-12" stroke="currentColor" strokeWidth="4" fill="none" />}
                </g>
              </g>
              <g data-sparks="" fill="var(--c-accent)">
                <path opacity="0" d="M338 21h3v4h4v3h-4v4h-3v-4h-4v-3h4z" />
                <path opacity="0" fill="var(--c-lime)" d="M405 37h3v4h4v3h-4v4h-3v-4h-4v-3h4z" />
                <rect opacity="0" x="332" y="62" width="6" height="6" />
              </g>
            </>
          )}
          {action === 'mail' && (
            <MascotLetter />
          )}
        </svg>
        {interactive && (
          <button type="button" className="mascot-play" aria-label="Make the mascot jump" />
        )}
      </span>
    </div>
  );
}

export function MascotLetter() {
  return (
    <g data-letter="" stroke="var(--c-bg)" strokeWidth="2.5">
      <path d="M373 59h40v26h-40z" fill="var(--c-lime)" />
      <path d="m374 60 19 14 19-14" fill="none" />
    </g>
  );
}
