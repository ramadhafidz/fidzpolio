export type PikoExpression = 'sleepy' | 'asleep' | 'wake' | 'wide' | 'yawn' | 'suspect';
const REACT_EVENT = 'fidzpolio:piko-react';

let fallbackTimer: number | undefined;

export function triggerPikoReaction(expression: PikoExpression, duration = 2800) {
  if (typeof window === 'undefined') return;
  window.clearTimeout(fallbackTimer);
  const event = new CustomEvent(REACT_EVENT, { cancelable: true, detail: { expression, duration } });
  if (!window.dispatchEvent(event)) return;
  // Without the ambient reaction clock (e.g. reduced motion), expire the still face here.
  document.body.dataset.piko = expression;
  fallbackTimer = window.setTimeout(() => {
    if (document.body.dataset.piko === expression) delete document.body.dataset.piko;
  }, duration);
}

// One clock for the launcher and chapter faces. The chat panel owns its own moods.
export function enablePikoReactions() {
  const { body } = document;
  const listeners = new AbortController();
  const options = { passive: true, signal: listeners.signal };
  let lastInput = performance.now();
  let lastYawn = -Infinity;
  let idleTimer: number;
  let reactionTimer: number;
  let scrollAt = -Infinity;
  let scrollY = window.scrollY;

  function react(expression?: PikoExpression, duration?: number) {
    window.clearTimeout(reactionTimer);
    if (!expression) {
      delete body.dataset.piko;
      return;
    }
    if (body.dataset.piko !== expression) body.dataset.piko = expression;
    if (duration) reactionTimer = window.setTimeout(() => react(), duration);
  }

  // Check the next deadline instead of allocating a timer on every pointer move.
  function checkIdle() {
    const now = performance.now();
    const idle = now - lastInput;
    if (idle >= 24000) {
      react('asleep');
      return;
    }
    let deadline = 16000;
    if (idle >= 16000) {
      react('sleepy');
      deadline = 24000;
    } else if (idle < 8000) {
      deadline = 8000;
    } else if (new Date().getHours() < 4 && now - lastYawn >= 90000) {
      lastYawn = now;
      react('yawn', 1400);
    }
    idleTimer = window.setTimeout(checkIdle, deadline - idle);
  }

  function activity() {
    if (document.hidden) return;
    lastInput = performance.now();
    if (body.dataset.piko === 'asleep') {
      react('wake', 720);
      checkIdle();
    } else if (body.dataset.piko === 'sleepy' || body.dataset.piko === 'yawn') {
      react();
    }
  }

  function scroll() {
    if (document.hidden) return;
    activity();
    const elapsed = lastInput - scrollAt;
    const distance = Math.abs(window.scrollY - scrollY);
    scrollAt = lastInput;
    scrollY = window.scrollY;
    // Require consecutive scroll samples. Ignore isolated jumps to chapter anchors.
    if (elapsed < 100 && distance > Math.max(8, elapsed) * 1.6 && distance < innerHeight / 2) {
      react('wide', 420);
    }
  }

  function visibility() {
    window.clearTimeout(idleTimer);
    scrollAt = -Infinity;
    if (document.hidden) {
      react();
    } else {
      lastInput = performance.now();
      react('wake', 720);
      checkIdle();
    }
  }

  function onReact(event: Event) {
    const detail = (event as CustomEvent<{ expression?: PikoExpression; duration?: number }>).detail;
    if (!detail?.expression) return;
    event.preventDefault();
    lastInput = performance.now();
    react(detail.expression, detail.duration ?? 2800);
  }

  window.addEventListener('pointermove', activity, options);
  window.addEventListener('pointerdown', activity, options);
  window.addEventListener('keydown', activity, options);
  window.addEventListener('scroll', scroll, options);
  window.addEventListener(REACT_EVENT, onReact, { signal: listeners.signal });
  document.addEventListener('visibilitychange', visibility, options);
  if (!document.hidden) checkIdle();
  return () => {
    listeners.abort();
    window.clearTimeout(idleTimer);
    react();
  };
}

// Measure the tip before the dodge transform. Keep the dodge direction
// until the pointer leaves the larger exit radius so the tip cannot chase it.
export function antennaDodge(root: Element) {
  const antenna = root.querySelector<SVGGElement>('[data-antenna]')!;
  const feeler = root.querySelector('[data-feeler]')!;
  function reset() {
    feeler.removeAttribute('data-dodge');
  }
  function follow(event: PointerEvent) {
    const matrix = antenna.getScreenCTM();
    if (!matrix) return reset();
    const tip = new DOMPoint(396, 12).matrixTransform(matrix);
    const dx = event.clientX - tip.x;
    const dy = event.clientY - tip.y;
    const radius = Math.max(18, Math.hypot(matrix.a, matrix.b) * 22);
    const distance = Math.hypot(dx, dy);
    if (distance > radius * 1.5) reset();
    else if (distance < radius && !feeler.hasAttribute('data-dodge')) {
      feeler.setAttribute('data-dodge', dx < 0 ? 'right' : 'left');
    }
  }
  return { follow, reset };
}
