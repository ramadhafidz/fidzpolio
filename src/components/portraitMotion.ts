import { gsap } from 'gsap';

const photobombKey = 'fidzpolio.channel00.photobomb';
let playedInMemory = false;

// Keep the trip independent of the scroll scrub, idle float and fixed hit area.
// Percentages are relative to Piko. The shirt hides the crossing between peeks.
function photobomb(piko: HTMLElement, finish: () => void) {
  const route = piko.querySelector('.portrait-route')!;
  const lid = piko.querySelector('[data-lid]')!;
  return gsap.timeline({ defaults: { ease: 'sine.inOut' }, onComplete: finish })
    .fromTo(route, { xPercent: -165, yPercent: 55, rotation: -12 },
      { xPercent: -254, yPercent: 4, rotation: -29, duration: 0.2 })
    .to(route, { rotation: -34, yPercent: 7, duration: 0.16 })
    .to(lid, { scaleY: 0.1, transformOrigin: 'center', duration: 0.08, repeat: 1, yoyo: true }, 0.2)
    .to(route, { xPercent: -165, yPercent: 56, rotation: -12, duration: 0.14 }, 0.36)
    .to(route, { xPercent: -85, yPercent: 64, rotation: 0, duration: 0.06 })
    .to(route, { xPercent: 0, yPercent: 0, duration: 0.16 });
}

export function enablePhotobomb(art: HTMLElement, preference: MediaQueryList) {
  if (preference.matches || playedInMemory) return;
  try {
    if (sessionStorage.getItem(photobombKey)) return;
  } catch {
    // Channel 00 also works when storage is unavailable.
  }

  const piko = art.querySelector<HTMLElement>('.portrait-piko')!;
  const photo = art.querySelector('img')!;
  if (photo.complete && !photo.naturalWidth) return;
  const events = new AbortController();
  const { signal } = events;
  let visible = false;
  let animation: gsap.core.Timeline | undefined;
  piko.dataset.photobomb = 'waiting';

  function finish() {
    if (signal.aborted) return;
    events.abort();
    viewport.disconnect();
    reveal.disconnect();
    animation?.revert();
    delete piko.dataset.photobomb;
  }

  function start() {
    if (signal.aborted || animation || !visible || document.hidden || preference.matches) return;
    if (art.dataset.revealed !== 'true' || !photo.naturalWidth) return;
    playedInMemory = true;
    try {
      sessionStorage.setItem(photobombKey, 'seen');
    } catch {
      // The in-memory flag still prevents replays on client navigation.
    }
    piko.dataset.photobomb = 'playing';
    animation = photobomb(piko, finish);
  }

  // A direct jump to Contact can finish the scroll timeline entirely offscreen.
  const viewport = new IntersectionObserver(entries => {
    visible = entries[entries.length - 1].intersectionRatio >= 0.5;
    if (!visible && animation) finish();
    else start();
  }, { threshold: 0.5 });
  const reveal = new MutationObserver(start);
  viewport.observe(art);
  reveal.observe(art, { attributeFilter: ['data-revealed'] });
  photo.addEventListener('load', start, { signal });
  photo.addEventListener('error', finish, { signal });
  document.addEventListener('visibilitychange', start, { signal });
  preference.addEventListener('change', finish, { signal });
  // Give a manual heart delivery priority before its jump handler runs.
  piko.addEventListener('click', finish, { capture: true, signal });
  return finish;
}

export function stopPortraitMotion(root: Element) {
  root.getAnimations({ subtree: true }).forEach(animation => animation.cancel());
}

// Reverse in place when the pointer leaves or Piko gets a second tap.
function reverseRunning(element: Element) {
  const running = element.getAnimations().filter(animation => animation.playState === 'running');
  for (const animation of running) animation.reverse();
  return running.length > 0;
}

// A broken ring on the bubble's three-unit dot grid. Batch cells by shade
// so even rapid taps only animate three layers behind the photo and Piko.
export function rippleBubble(bubble: SVGSVGElement, point: { clientX: number; clientY: number } | null) {
  const bounds = bubble.getBoundingClientRect();
  const x = point ? (point.clientX - bounds.left) * 100 / bounds.width : 50;
  const y = point ? (point.clientY - bounds.top) * 94 / bounds.height : 47;
  const reach = Math.hypot(Math.max(x, 100 - x), Math.max(y - 22, 94 - y)) + 12;
  const frames = Array.from({ length: 25 }, (_, i) => ({
    radius: reach * Math.sin(i / 24 * Math.PI / 2), paths: ['', '', ''],
  }));

  for (let top = 21; top < 94; top += 3) {
    for (let left = 0; left < 98; left += 3) {
      const noise = (left * 19 + top * 37 + left * top) % 101 / 101;
      const distance = Math.hypot(left + 1.5 - x, top + 1.5 - y) + 6 * noise;
      frames.forEach(({ radius, paths }) => {
        const age = radius - distance;
        if (age < 0 || age > 11) return;
        if (age > 5) paths[0] += `M${left} ${top}h3v3h-3Z`;
        else if (noise > 0.68) paths[2] += `M${left} ${top}h2v2h-2Z`;
        else paths[1] += `M${left} ${top}h3v3h-3Z`;
      });
    }
  }

  bubble.querySelectorAll('[data-ripple]').forEach((layer, i) => {
    layer.getAnimations().forEach(animation => animation.cancel());
    layer.animate(frames.map(({ paths }) => ({
      clipPath: `path("${paths[i] || 'M0 0Z'}")`, opacity: 1, easing: 'steps(1, end)',
    })), { duration: 620 });
  });
}

// Build horizontal strips of square cells. Only the two ends of each row
// change as the wave expands, regardless of the size of the portrait.
function waveFrames(width: number, height: number, x: number, y: number) {
  const cell = width / 25;
  const column = Math.floor(x / cell);
  const row = Math.floor(y / cell);
  const distance = Math.hypot(Math.max(x, width - x), Math.max(y, height - y)) / cell + 2;

  return Array.from({ length: 18 }, (_, step) => {
    // Sample a sine-out curve, holding each cell boundary for one frame.
    const radius = distance * Math.sin(step / 17 * Math.PI / 2);
    let path = '';
    for (let i = 0; i * cell < height; i++) {
      const span = radius ** 2 - (i - row) ** 2;
      if (span <= 0) continue;
      const reach = Math.floor(Math.sqrt(span));
      const left = Math.round((column - reach) * cell);
      const right = Math.round((column + reach + 1) * cell);
      path += `M${left} ${Math.round(i * cell)}H${right}V${Math.round((i + 1) * cell)}H${left}Z`;
    }
    return { clipPath: `path("${path || 'M0 0Z'}")`, easing: 'steps(1, end)' };
  });
}

export function revealColor(button: HTMLButtonElement, color: boolean, clientX: number, clientY: number) {
  const layer = button.querySelector<HTMLElement>('.portrait-wave')!;
  if (reverseRunning(layer)) return;
  const image = button.querySelector('img')!;
  if (!image.naturalWidth) return;

  const rect = button.getBoundingClientRect();
  const x = Math.max(0, Math.min(clientX - rect.left, rect.width));
  const y = Math.max(0, Math.min(clientY - rect.top, rect.height));
  const frames = waveFrames(rect.width, rect.height, x, y);
  // Paint the decoded portrait in color above its monochrome version only
  // during the wipe. Neither the cutout nor the surrounding bubble moves.
  layer.style.setProperty('--photo', `url("${image.currentSrc}")`);
  button.dataset.wave = '';
  const animation = layer.animate(color ? frames : frames.reverse(), { duration: 280 });
  animation.onfinish = animation.oncancel = () => {
    if (layer.getAnimations().length) return;
    delete button.dataset.wave;
    layer.style.removeProperty('--photo');
  };
}

// Coordinates are in the same 100 × 94 space as the speech bubble. The
// photograph naturally occludes the middle of the arc in either direction.
const flight = Array.from({ length: 25 }, (_, i) => {
  // Match the first 100ms to Piko's crouch. Rise with power2.out, then
  // accelerate on the way down to the star at (15.5, 41).
  const t = Math.max(0, (i - 5) / 19);
  // Cross the hair quickly so the throw and catch stay visible.
  const x = 66 * (t < 0.5 ? 1 - 4 * t ** 3 : 4 * (1 - t) ** 3);
  const y = -19 + (t < 0.5 ? 23 * (1 - 2 * t) ** 3 : 19 * (2 * t - 1) ** 2);
  return {
    transform: `translate(${x}px, ${y}px) rotate(${(1 - t) * 18}deg) scale(${0.46 + 0.54 * t})`,
    opacity: Math.min(1, t * 12),
  };
});

export function deliverHeart(bubble: SVGSVGElement, deliver: boolean) {
  const heart = bubble.querySelector('[data-delivery]')!;
  const star = bubble.querySelector('[data-star]')!;
  if (reverseRunning(heart)) {
    reverseRunning(star);
    return;
  }
  const timing: KeyframeAnimationOptions = {
    duration: 480,
    direction: deliver ? 'normal' : 'reverse',
  };
  const sparks = bubble.querySelectorAll('[data-spark]');
  sparks.forEach(spark => spark.getAnimations().forEach(animation => animation.cancel()));
  const travel = heart.animate(flight, timing);
  star.animate([
    { opacity: 1 }, { opacity: 1, offset: 0.74 },
    { opacity: 0, offset: 0.88 }, { opacity: 0 },
  ], timing);
  travel.onfinish = () => {
    if (bubble.dataset.heart !== 'true' || heart.getAnimations().length) return;
    const easing = getComputedStyle(bubble).getPropertyValue('--ease-out');
    sparks.forEach((spark, i) => {
      const angle = i * Math.PI / 3;
      spark.animate([
        { transform: `translate(${Math.cos(angle) * 7}%, ${Math.sin(angle) * 7}%)`, opacity: 1 },
        { transform: `translate(${Math.cos(angle) * 14}%, ${Math.sin(angle) * 14}%)`, opacity: 0 },
      ], { duration: 200, easing });
    });
  };
}
