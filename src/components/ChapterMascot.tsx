import { Mascot } from './BrandLockup';

type Action = 'chase' | 'stamp' | 'launch' | 'wink' | 'mail';

const labels = {
  stamp: 'Make the mascot jump',
  launch: 'Launch the pixel mascot',
  wink: 'Make the mascot send hearts',
};

export function ChapterMascot({ action }: { action: Action }) {
  const interactive = action !== 'chase' && action !== 'mail';
  return (
    <div className="mascot-origin" aria-hidden={!interactive}>
      <span className="chapter-mascot" data-action={action}>
        <svg viewBox="320 1 100 100" fill="currentColor" focusable="false" aria-hidden="true">
          {action === 'chase' && (
            <rect data-target="" x="319" y="47" width="13" height="13" fill="var(--c-accent)" />
          )}
          {action === 'launch' && (
            <g fill="var(--c-lime)">
              <path data-trail="" d="M397 38h26v4h-26z" />
              <path data-trail="" d="M398 49h43v5h-43z" fill="var(--c-accent-on-dark)" />
              <path data-trail="" d="M397 61h31v4h-31z" />
            </g>
          )}
          <g data-bounce=""><Mascot pixel={action === 'launch' || action === 'mail'} /></g>
          {action === 'stamp' && (
            <>
              <g data-sticker="" transform="translate(3 3)">
                <g data-badge="">
                  <circle cx="395" cy="70" r="17" fill="var(--c-lime)" stroke="currentColor" strokeWidth="2" />
                  <path d="M386 69l6 6 12-12" stroke="currentColor" strokeWidth="4" fill="none" />
                </g>
              </g>
              <g data-sparks="" fill="var(--c-accent)">
                <path opacity="0" d="M338 21h3v4h4v3h-4v4h-3v-4h-4v-3h4z" />
                <path opacity="0" fill="var(--c-lime)" d="M405 37h3v4h4v3h-4v4h-3v-4h-4v-3h4z" />
                <rect opacity="0" x="332" y="62" width="6" height="6" />
              </g>
            </>
          )}
          {action === 'wink' && (
            <g fill="var(--c-accent)">
              <path data-heart="" d="M320 30v-9h4v-4h7v4h4v-4h7v4h4v9h-4v4h-4v4h-3v3h-4v-3h-3v-4h-4v-4z" />
              <path data-heart="" d="M403 55v-6h3v-3h5v3h3v-3h5v3h3v6h-3v3h-3v3h-2v2h-3v-2h-2v-3h-3v-3z" />
            </g>
          )}
          {action === 'mail' && (
            <MascotLetter />
          )}
        </svg>
        {interactive && (
          <button type="button" className="mascot-play" aria-label={labels[action]} />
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
