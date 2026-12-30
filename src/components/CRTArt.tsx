import type { Channel } from '@/data/content';

const accent = 'var(--c-accent-on-dark)';
const ink = 'var(--ink)';

const profileFrames = [
  ['HELLO', 'WORLD', '~/profile $ ./render'],
  ['DAILY', 'BUILD', '~/actions $ cron 00:00'],
  ['PIXEL', 'READY', '~/profile $ export ok'],
] as const;

const fileViews = [
  ['flake.nix', 'home.nix', '~/system $ tree'],
  ['hosts/', 'modules/', '~/system $ ls'],
] as const;

export const crtActionLabels: Record<Channel['art'], string> = {
  profile: 'Next frame',
  files: 'Switch view',
  desktop: 'Scroll strip',
  ar: 'Pulse marker',
};

function Desktop({ step }: { step: number }) {
  const shift = step % 2 === 1 ? -10 : 0;
  return (
    <>
      <path d="M0 70h10V60h9V46h8v-7h5v6h6v9h8v8h9v8h9v-8h12v-9h8v-9h7v-7h8v7h7v12h7v7h7v17H0Z" fill={accent} />
      <path d="M0 18h120v6H0zm0 9h15v39H0zm106 0h14v39h-14z" opacity=".35" />
      <g transform={`translate(${shift} 0)`}>
        <path d="M22 27h77v39H22z" fill={ink} stroke="currentColor" />
        <path d="M26 31h69v8H26zm0 11h69v9H26z" />
        <path d="M30 45h4v3h-4zm8 0h18v3H38zM30 34h3v2h-3z" fill={ink} />
        <path d="M30 55h4v3h-4zm8 0h20v3H38z" />
        <path d="M73 47v15l4-4 3 6 4-2-3-6h6Z" fill="var(--cream)" stroke={ink} />
      </g>
    </>
  );
}

function ARMarker({ step }: { step: number }) {
  const active = step % 2 === 1;
  return (
    <>
      <path d="M17 28v-8h8m70 0h8v8m0 32v8h-8m-70 0h-8v-8" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <path d="M33 60l27-11 27 11-27 12ZM42 60l18-7 18 7-18 8Z" fill={accent} fillRule="evenodd" />
      <g transform={active ? 'translate(0 -5)' : undefined}>
        <path d="M60 21l19 9v19l-19 9-19-9V30Z" fill={ink} stroke="currentColor" />
        <path d="M60 21l19 9-19 9-19-9Z" fill="currentColor" />
        <path d="M60 39l19-9v19l-19 9Z" fill="currentColor" opacity=".45" />
        <path d="M46 38l3 1.5v6L46 44zm7 3l3 1.5v6L53 47zM28 34h2v3h3v2h-3v3h-2v-3h-3v-2h3zm60 10h2v3h3v2h-3v3h-2v-3h-3v-2h3z" />
      </g>
    </>
  );
}

// 100% web-component CRT art with interactive channel state (no GIF or raster media).
export function CRTArt({ art, name, label, step = 0 }: { art: Channel['art']; name: string; label: string; step?: number }) {
  const [line1, line2, prompt] = profileFrames[step % profileFrames.length];
  const [file1, file2, filePrompt] = fileViews[step % fileViews.length];
  return (
    <div className="crt-art" aria-hidden="true">
      <span>{label}</span>
      <svg viewBox="0 0 120 80" fill="currentColor">
        {art === 'profile' && <>
          <path d="M86 22h3v3h3v3h3v3h3v3h3v3h3v3h3v3h3v3h-3v3h-3v3h-3v3h-3v3h-3v3h-3v3h-3v3h-3v-6h3v-3h3v-3h3v-3h3v-3h3v-3h3v-3h-3v-3h-3v-3h-3v-3h-3v-3h-3v-3h-3z" />
          <path d="M73 38h6v6h-6zM82 8h3v3h-3zm6 0h3v3h-3zm6 0h3v3h-3z" fill={accent} />
          <path d="M100 8h13v3h-13z" />
        </>}
        {art === 'files' && <>
          <path d="M75 20h14l4 5h18v24H75Z" fill={accent} />
          <path d="M71 29h40v24H71z" />
          <path d="M77 36h3v2h2v2h2v3h-2v2h-2v2h-3v-3h2v-5h-2zm10 8h9v3h-9z" fill={ink} />
          <path d="M10 23v28h6m-6-17h6" stroke="currentColor" fill="none" />
        </>}
        {art === 'desktop' && <Desktop step={step} />}
        {art === 'ar' && <ARMarker step={step} />}
      </svg>
      {art === 'profile' && <><strong>{line1}<br />{line2}<span>_</span></strong><span>{prompt}</span></>}
      {art === 'files' && <><b>{name}/<br />{file1}<br />{file2}</b><span>{filePrompt}</span></>}
    </div>
  );
}
