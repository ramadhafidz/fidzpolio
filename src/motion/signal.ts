import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { onPage, onScroll, prefersReducedMotion, setBackground } from '@/engine';

const SIGNAL_SHADER = /* glsl */ `
  precision mediump float;
  uniform float uTime;
  uniform float uScroll;
  uniform float uVel;
  uniform vec2 uMouse;
  uniform vec2 uRes;
  uniform float uSection;
  uniform float uPaper;
  varying vec2 vUv;

  float waveBand(vec2 p, float freq, float phase, float thick, float amp) {
    float y = sin(p.x * freq + phase) * amp
            + sin(p.x * freq * 0.48 - phase * 0.65) * amp * 0.5;
    return smoothstep(thick, 0.0, abs(p.y - y));
  }

  void main() {
    vec2 uv = vUv;
    float aspect = max(0.6, uRes.x / max(1.0, uRes.y));
    vec2 p = (uv - 0.5) * vec2(aspect, 1.0);
    vec2 m = (uMouse - 0.5) * vec2(aspect, 1.0);

    float mDist = length(p - m);
    float velBoost = clamp(abs(uVel) * 0.0014, 0.0, 0.35);
    float t = uTime * 0.24 + uScroll * 1.45;

    float pointerBump = smoothstep(0.55, 0.0, mDist) * 0.28;
    float h = sin(p.x * 3.1 + t + cos(p.y * 2.8 - t * 0.55)) * 0.5
            + cos(p.y * 3.6 - t * 0.7) * 0.5
            + pointerBump;
    float iso = 1.0 - smoothstep(0.0, 0.11, abs(fract(h * 5.0) - 0.5) * 2.0);

    vec2 cell = fract(p * 10.0);
    float dotMask = smoothstep(0.055, 0.02, length(cell - 0.5));

    vec2 rp = p + vec2(0.0, (uv.x - 0.5) * 0.1 - smoothstep(0.48, 0.0, mDist) * 0.055);
    float w1 = waveBand(rp - vec2(0.0, -0.02), 3.3, uTime * 0.52 + uScroll * 3.0, 0.010 + velBoost * 0.012, 0.105);
    float w2 = waveBand(rp - vec2(0.0, 0.06), 2.4, -uTime * 0.4 + uScroll * 2.2 + uSection * 0.65, 0.0085 + velBoost * 0.009, 0.088);

    vec3 bg = mix(vec3(0.035, 0.039, 0.051), vec3(0.922, 0.902, 0.863), uPaper);
    vec3 accent = mix(vec3(1.0, 0.384, 0.220), vec3(0.784, 0.180, 0.039), uPaper);
    vec3 sig = mix(vec3(0.298, 0.910, 0.816), vec3(0.043, 0.478, 0.420), uPaper);

    float copyScrim = mix(0.30, 0.90, smoothstep(0.94, 0.2, length(uv - vec2(0.74, 0.36))));
    vec3 contourCol = mix(accent, sig, clamp(uSection * 0.16 + 0.25 * cos(h), 0.0, 1.0));
    vec3 col = mix(bg, contourCol, iso * (0.12 + uSection * 0.008) * copyScrim + dotMask * 0.045);
    col += accent * w1 * (0.26 * copyScrim) * (1.0 - uPaper * 0.45);
    col += sig * w2 * (0.20 * copyScrim) * (1.0 - uPaper * 0.45);
    col = mix(col, bg, uPaper * 0.24);

    gl_FragColor = vec4(col, 1.0);
  }
`;

const STRATA_SECTIONS: [string, string][] = [
  ['#about', 'LAYER 04 · ABOUT'],
  ['#playground', 'LAYER 03 · PLAYGROUND'],
  ['#experience', 'LAYER 02 · EXPERIENCE'],
  ['#work', 'LAYER 01 · SELECTED WORK'],
];

type Bounds = { top: number; label: string; idx: number };
let cachedBounds: Bounds[] = [];

function measureBounds() {
  const vh = window.innerHeight || 800;
  const scrollY = window.scrollY;
  cachedBounds = STRATA_SECTIONS.flatMap(([selector, label], i) => {
    const el = document.querySelector<HTMLElement>(selector);
    if (!el) return [];
    return [{ top: el.getBoundingClientRect().top + scrollY - vh * 0.35, label, idx: STRATA_SECTIONS.length - i }];
  });
}

function resolveStratum(path: string, y: number): { label: string; idx: number } {
  if (path.startsWith('/work/')) return { label: 'LAYER 01 · CASE STUDY', idx: 1 };
  if (path.startsWith('/about')) return { label: 'LAYER 04 · ABOUT', idx: 4 };
  if (path !== '/' && path !== '/index.html') return { label: 'LAYER 404 · DISCONNECTED', idx: 0 };
  for (const bound of cachedBounds) {
    if (y >= bound.top) return { label: bound.label, idx: bound.idx };
  }
  return { label: 'LAYER 00 · OVERVIEW', idx: 0 };
}

export function startSignalDriver() {
  const uniforms = {
    uSection: { value: 0 },
    uPaper: { value: 0 },
  };

  setBackground(SIGNAL_SHADER, uniforms);

  const syncPaperUniform = () => {
    uniforms.uPaper.value = document.documentElement.dataset.surface === 'paper' ? 1 : 0;
    window.dispatchEvent(new Event('fidz:gl-dirty'));
  };
  syncPaperUniform();

  const onSurfaceChange = () => syncPaperUniform();
  window.addEventListener('fidz:surface', onSurfaceChange);

  onPage(({ intro, path }) => {
    const reduced = prefersReducedMotion();
    const indicators = Array.from(document.querySelectorAll<HTMLElement>('[data-strata-indicator]'));
    measureBounds();
    const onResize = () => measureBounds();
    window.addEventListener('resize', onResize);

    const setStratum = (label: string, idx: number) => {
      for (const el of indicators) {
        if (el.textContent !== label) el.textContent = label;
      }
      if (!reduced) {
        gsap.to(uniforms.uSection, {
          value: idx,
          duration: 0.75,
          ease: 'power2.out',
          overwrite: true,
        });
      } else {
        uniforms.uSection.value = idx;
      }
    };

    const initial = resolveStratum(path, window.scrollY);
    setStratum(initial.label, initial.idx);

    const stopScrollSub = onScroll(({ y }) => {
      const next = resolveStratum(path, y);
      setStratum(next.label, next.idx);
    });

    if (!reduced) {
      const heroEyebrow = document.querySelector('.hero__eyebrow');
      const heroLines = document.querySelectorAll('.hero__title-line');
      const heroBody = document.querySelector('.hero__body');
      const heroPillar = document.querySelectorAll('.hero__pillar');

      if (heroEyebrow) intro.from(heroEyebrow, { y: 12, opacity: 0, duration: 0.42 }, 0.04);
      if (heroLines.length) {
        intro.from(heroLines, { yPercent: 18, opacity: 0, stagger: 0.08, duration: 0.52 }, 0.08);
      }
      if (heroBody) intro.from(heroBody, { y: 12, opacity: 0, duration: 0.44 }, 0.2);
      if (heroPillar.length) {
        intro.from(heroPillar, { opacity: 0, stagger: 0.05, duration: 0.38, clearProps: 'opacity' }, 0.22);
      }

      gsap.utils.toArray<HTMLElement>('.rule').forEach((rule) => {
        gsap.from(rule, {
          scaleX: 0,
          transformOrigin: 'left center',
          duration: 0.65,
          ease: 'power3.out',
          scrollTrigger: {
            trigger: rule,
            start: 'top 92%',
            once: true,
          },
        });
      });

      ScrollTrigger.refresh();
    }

    return () => {
      stopScrollSub();
      window.removeEventListener('resize', onResize);
      window.removeEventListener('fidz:surface', onSurfaceChange);
    };
  });
}
