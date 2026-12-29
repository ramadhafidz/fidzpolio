'use client';

import { gsap } from 'gsap';
import { MorphSVGPlugin } from 'gsap/MorphSVGPlugin';
import Link from 'next/link';
import { useEffect, useRef } from 'react';

// Each glyph has the same baseline in rounded and pixel forms. The joined fi splits at
// the crossbar so that its two stems can move independently without a seam.
const letters = [
  {
    name: 'f',
    rounded: 'M9 78V38H0V24H9Q9 2 33 2H38V16H33Q25 16 25 24H42V38H25V78Z',
    byte: 'M8 78V39H0V24H8V13H15V6H39V20H24V24H39V39H24V78Z',
  },
  {
    name: 'i',
    rounded: 'M42 24H58V78H42Z M50 1.2A8.8 8.8 0 1 1 50 18.8A8.8 8.8 0 1 1 50 1.2Z',
    byte: 'M44 24H60V78H44Z M44 3H60V18H44Z',
  },
  {
    name: 'd',
    rounded: 'M103 2H119V78H103V72C99 77 93 80 86 80C71 80 61 67 61 51S71 22 86 22C93 22 99 25 103 30ZM104 51C104 32 77 32 77 51S104 70 104 51Z',
    byte: 'M65 32H73V24H102V5H118V78H73V70H65ZM81 39V63H102V39Z',
  },
  {
    name: 'z',
    rounded: 'M124 24H170V36L144 64H171V78H123V66L149 38H124Z',
    byte: 'M124 24H171V39H163V47H155V55H147V63H171V78H124V63H132V55H140V47H148V39H124Z',
  },
  {
    name: 'p',
    rounded: 'M175 24H191V30C195 25 201 22 208 22C223 22 233 35 233 51S223 80 208 80C201 80 195 77 191 72V99H175ZM190 51C190 70 217 70 217 51S190 32 190 51Z',
    byte: 'M177 24H222V32H230V70H222V78H193V98H177ZM193 39V63H214V39Z',
  },
  {
    name: 'o',
    rounded: 'M293 51A29 29 0 1 1 235 51A29 29 0 1 1 293 51ZM277 51C277 32 251 32 251 51S277 70 277 51Z',
    byte: 'M235 32H243V24H280V32H288V70H280V78H243V70H235ZM251 39V63H272V39Z',
  },
  {
    name: 'l',
    rounded: 'M297 2H313V78H297Z',
    byte: 'M293 5H309V78H293Z',
  },
  {
    name: 'last-i',
    rounded: 'M320 24H336V78H320Z M328 1.2A8.8 8.8 0 1 1 328 18.8A8.8 8.8 0 1 1 328 1.2Z',
    byte: 'M315 24H331V78H315Z M315 3H331V18H315Z',
  },
];

const mascot = {
  rounded: 'M400 51A30 29 0 1 1 340 51A30 29 0 1 1 400 51Z',
  byte: 'M340 38H348V30H356V22H384V30H392V38H400V62H392V70H384V78H356V70H348V62H340Z',
};

const pixelStem = 'M380 32V16H388V8H400V16H392V24H388V32Z';

export function Mascot({ pixel = false }: { pixel?: boolean }) {
  return (
    <g data-mascot="">
      <g data-antenna="">
        <path data-stem="" d={pixel ? pixelStem : 'M380 29L394 10L398 14L386 32Z'} />
        <rect data-tip="" x="387" y="3" width="18" height="18" rx={pixel ? 0 : 9} fill="var(--c-accent)" />
      </g>
      <path data-head="" d={pixel ? mascot.byte : mascot.rounded} />
      <g data-eyes="" fill="var(--c-bg)">
        <g data-gaze="">
          <rect x="355" y={pixel ? 43 : 41} width={pixel ? 12 : 10} height={pixel ? 16 : 20} rx={pixel ? 0 : 5} />
          <rect data-lid="" x="375" y={pixel ? 43 : 41} width={pixel ? 12 : 10} height={pixel ? 16 : 20} rx={pixel ? 0 : 5} />
        </g>
      </g>
    </g>
  );
}

function createShift(svg: SVGSVGElement) {
  gsap.registerPlugin(MorphSVGPlugin);
  const select = gsap.utils.selector(svg);
  // A single mirrored wave keeps each letter intact at both ends of the trip.
  const wave = gsap.timeline({ repeat: 1, yoyo: true, repeatDelay: 0.72 });
  const glyphs = svg.querySelectorAll<SVGPathElement>('[data-glyph]');
  glyphs.forEach((path, i) => {
    const start = (letters.length - i) * 0.075;
    wave.to(path, { morphSVG: letters[i].byte, duration: 0.42, ease: 'power2.inOut' }, start);
    wave.to(path, { y: -4, duration: 0.2, ease: 'sine.inOut', repeat: 1, yoyo: true }, start);
  });
  const pixelate = { duration: 0.42, ease: 'power2.inOut' };
  wave.to(select('[data-head]'), { ...pixelate, morphSVG: mascot.byte }, 0);
  wave.to(select('[data-stem]'), { ...pixelate, morphSVG: pixelStem }, 0);
  wave.to(select('[data-tip]'), { ...pixelate, attr: { rx: 0 } }, 0);
  wave.to(select('[data-eyes] rect'), { ...pixelate, attr: { rx: 0, width: 12, height: 16, y: 43 } }, 0);
  wave.to(select('[data-mascot]'), { y: -6, duration: 0.2, ease: 'sine.inOut', repeat: 1, yoyo: true }, 0);
  wave.to(select('[data-antenna]'), { rotation: -18, svgOrigin: '383 30', duration: 0.24, repeat: 1, yoyo: true, ease: 'sine.inOut' }, 0.06);
  wave.to(select('[data-eyes]'), { x: -6, duration: 0.26, ease: 'power2.out' }, 0.12);

  return gsap.timeline({ paused: true })
    .add(wave, 0)
    .to(select('[data-lid]'), { scaleY: 0.14, svgOrigin: '380 51', duration: 0.1, repeatDelay: 0.06, yoyo: true, repeat: 1, ease: 'sine.inOut' }, wave.duration() + 0.2);
}

export function BrandLockup() {
  const linkRef = useRef<HTMLAnchorElement>(null);
  const markRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const link = linkRef.current;
    const svg = markRef.current;
    if (!link || !svg) return;

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    let shift: gsap.core.Timeline | undefined;
    let hovered = false;
    let timer: number | undefined;

    function play() {
      if (reduced.matches || shift?.isActive()) return;
      window.clearTimeout(timer);
      shift ??= createShift(svg!).eventCallback('onComplete', () => {
        if (hovered) timer = window.setTimeout(play, 750);
      });
      shift.restart();
    }

    const enter = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') return;
      hovered = true;
      play();
    };
    const leave = () => {
      hovered = false;
      window.clearTimeout(timer);
    };
    const tap = (event: PointerEvent) => {
      if (event.pointerType !== 'mouse') play();
    };
    const focus = () => {
      if (link.matches(':focus-visible')) play();
    };
    const reset = () => {
      leave();
      shift?.pause(0);
    };

    link.addEventListener('pointerenter', enter);
    link.addEventListener('pointerleave', leave);
    link.addEventListener('pointerdown', tap);
    link.addEventListener('focus', focus);
    reduced.addEventListener('change', reset);
    return () => {
      reset();
      shift?.kill();
      link.removeEventListener('pointerenter', enter);
      link.removeEventListener('pointerleave', leave);
      link.removeEventListener('pointerdown', tap);
      link.removeEventListener('focus', focus);
      reduced.removeEventListener('change', reset);
    };
  }, []);

  return (
    <Link className="brand" href="/#main" aria-label="fidzpolio, home" ref={linkRef}>
      <svg ref={markRef} className="brand__mark" viewBox="0 0 420 102" fill="currentColor" fillRule="evenodd" aria-hidden="true" focusable="false">
        {letters.map(({ name, rounded }) => <path key={name} data-glyph={name} d={rounded} />)}
        <Mascot />
      </svg>
    </Link>
  );
}
