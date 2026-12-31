import { gsap } from 'gsap';

// The particles and the windows onto the real artwork share one grid.
export const columns = 13;
export const rows = 12;
const out = gsap.parseEase('power2.out');
const settle = gsap.parseEase('sine.inOut');
const clamp = gsap.utils.clamp(0, 1);

function square(x: number, y: number, size: number) {
  const side = size.toFixed(2);
  return `M${(x - size / 2).toFixed(2)} ${(y - size / 2).toFixed(2)}h${side}v${side}h-${side}Z`;
}

// Deterministic scatter keeps the same flight paths on reverse and resize.
const pieces = Array.from({ length: columns * rows }, (_, i) => {
  const x = i % columns + 0.5;
  const y = Math.floor(i / columns) + 0.5;
  const dx = x - columns / 2;
  const dy = y - rows / 2;
  const variation = (i * 73 % 101) / 101;
  const radius = Math.hypot(dx, dy);
  const angle = Math.atan2(dy, dx) + 0.38 * Math.sin(i * 13);
  const reach = 2.5 + Math.min(radius * 0.45, 2.4) + variation * 2.5;
  // A tight wave around the eyes keeps the features together. Leave more
  // time for pieces travelling to the outer edges of the speech bubble.
  const distance = Math.hypot(dx, dy + 1.5);
  const features = distance <= 2.25;
  const landing = 0.32 + distance * 0.032 + Math.max(0, distance - 3) * 0.027;
  // The corners above the hair and below the shirt have no artwork to fill.
  const outside = (y < 2 && x < 3) || (y > 11 && (x < 9 || x > 11));
  const color = i % 11 === 0 ? 2 : (i * 7 % 17 < 8 ? 0 : 1);
  return {
    x, y, dx, dy, color, outside, tile: square(x, y, 1),
    peakX: Math.cos(angle) * reach,
    peakY: Math.sin(angle) * reach * 0.92 - 0.35,
    flight: 0.18 + (i * 37 % 97) / 800,
    size: 0.17 + variation * 0.32,
    landing: features ? 0.34 : Math.min(0.88, landing + variation * 0.062),
  };
});

export function animateBurst(portrait: HTMLElement, motion: gsap.core.Timeline) {
  const art = portrait.querySelector('.portrait-art')!;
  const mask = portrait.querySelector('#portrait-assembly path')!;
  const burst = portrait.querySelector('.portrait-burst')!;
  const pixels = burst.querySelectorAll('[data-pieces]');
  const clock = { progress: 0 };

  // Three compound paths replace a separate element and tween for each piece.
  function draw() {
    const t = clock.progress;
    const layers = ['', '', ''];
    let windows = '';
    for (const piece of pieces) {
      const { x, y, dx, dy, peakX, peakY, landing, size } = piece;
      if (t >= landing) {
        // The fragment becomes a window of the same size, then fills its cell.
        const fill = size + (1 - size) * out(clamp((t - landing) / 0.085));
        windows += fill === 1 ? piece.tile : square(x, y, fill);
        continue;
      }
      // Fast fragments punch through the wave first. Each coasts to its
      // own apex before curving back towards its cell in the portrait.
      const launch = out(Math.min(1, t / piece.flight));
      const turn = Math.min(piece.flight, landing - 0.14);
      const land = settle(clamp((t - turn) / (landing - turn)));
      const px = columns / 2 + dx * 0.29 * (1 - launch) + peakX * launch;
      const py = rows / 2 + dy * 0.29 * (1 - launch) + peakY * launch;
      const lift = Math.sin(land * Math.PI) * 0.65;
      const side = size * (1 + 0.42 * (1 - land)) * (piece.outside ? 1 - land : 1);
      layers[piece.color] += square(px + (x - px) * land, py + (y - py) * land - lift, side);
    }
    pixels.forEach((path, i) => path.setAttribute('d', layers[i]));
    mask.setAttribute('d', windows);
  }

  const flash = portrait.querySelector('[data-flash]')!;
  const shock = portrait.querySelector('[data-shock]')!;
  motion.set(art, { clipPath: 'url(#portrait-assembly)' }, 0)
    .set(burst, { visibility: 'visible' }, 0.22)
    .fromTo(flash, { scale: 0.38, transformOrigin: 'center' },
      { scale: 1.04, duration: 0.045, ease: 'power3.out' }, 0.22)
    .to(flash, { scale: 0, duration: 0.095, ease: 'power2.in' }, 0.265)
    .fromTo(shock, { scale: 0.4, transformOrigin: 'center' },
      { scaleX: 1.24, scaleY: 1.1, duration: 0.135, ease: 'power2.out' }, 0.225)
    .to(shock, { opacity: 0, duration: 0.085, ease: 'sine.inOut' }, 0.275)
    .to(clock, { progress: 1, duration: 0.44, ease: 'none', onUpdate: draw }, 0.22)
    .from(art, { opacity: 0, duration: 0.085, ease: 'sine.inOut' }, 0.365)
    // An instant jump to #about can skip the final draw callback.
    .set(burst, { visibility: 'hidden' }, 0.66)
    .set(art, { clipPath: 'none' }, 0.66);
}
