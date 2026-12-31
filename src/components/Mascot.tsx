'use client';

import { gsap } from 'gsap';
import { MorphSVGPlugin } from 'gsap/MorphSVGPlugin';

export const mascot = {
  rounded: 'M400 51A30 29 0 1 1 340 51A30 29 0 1 1 400 51Z',
  byte: 'M340 38H348V30H356V22H384V30H392V38H400V62H392V70H384V78H356V70H348V62H340Z',
};

export const pixelStem = 'M380 32V16H388V8H400V16H392V24H388V32Z';

export function Mascot({ pixel = false, reactive = false }: { pixel?: boolean; reactive?: boolean }) {
  return (
    <g data-mascot="" data-reactive={reactive || undefined}>
      <g data-antenna="">
        <g data-feeler="">
          <path data-stem="" d={pixel ? pixelStem : 'M380 29L394 10L398 14L386 32Z'} />
          <rect data-tip="" x="387" y="3" width="18" height="18" rx={pixel ? 0 : 9} fill="var(--c-accent)" />
        </g>
      </g>
      <path data-head="" d={pixel ? mascot.byte : mascot.rounded} />
      <g data-eyes="" fill="var(--c-bg)">
        <g data-gaze="">
          <g data-expression="">
            <rect x="355" y={pixel ? 43 : 41} width={pixel ? 12 : 10} height={pixel ? 16 : 20} rx={pixel ? 0 : 5} />
            <rect data-lid="" x="375" y={pixel ? 43 : 41} width={pixel ? 12 : 10} height={pixel ? 16 : 20} rx={pixel ? 0 : 5} />
          </g>
        </g>
      </g>
      {reactive && (
        <g data-reactions="" fill="var(--c-bg)" pointerEvents="none">
          <path data-snore="" fill="currentColor" d="M340 3h18v6h-4v3h-4v3h8v4h-18v-6h4v-3h4V7h-8z" />
          <path data-yawn="" d="M365 57h10v3h3v9h-3v3h-10v-3h-3v-9h3z" />
          <path data-smile="" d="M352 44h4v-4h8v4h4v8h-5v-6h-6v6h-5zM373 44h4v-4h8v4h4v8h-5v-6h-6v6h-5zM359 57h6v5h11v-5h6v6h-5v5h-13v-5h-5z" />
        </g>
      )}
    </g>
  );
}

// A single reversible track. The antenna leads, then the silhouette, then the eyes.
// The logo uses no stagger so its face stays in sync with the letter outlines.
export function pixelateMascot(root: Element, duration = 0.42, stagger = 0.2) {
  gsap.registerPlugin(MorphSVGPlugin);
  const select = gsap.utils.selector(root);
  const lead = duration * stagger;
  return gsap.timeline({ defaults: { ease: 'power2.inOut' } })
    .to(select('[data-tip]'), { attr: { rx: 0 }, duration: duration - 2 * lead }, 0)
    .to(select('[data-stem]'), { morphSVG: pixelStem, duration: duration - lead }, 0)
    .to(select('[data-head]'), { morphSVG: mascot.byte, duration: duration - 2 * lead }, lead)
    .to(select('[data-eyes] rect'), {
      attr: { rx: 0, width: 12, height: 16, y: 43 }, duration: duration - 2 * lead,
    }, 2 * lead);
}
