export function stopPortraitMotion(root: Element) {
  root.getAnimations({ subtree: true }).forEach(animation => animation.cancel());
}

// Retarget a rapid second tap without resetting the mask or the flight path.
function reverseRunning(element: Element) {
  const running = element.getAnimations().filter(animation => animation.playState === 'running');
  for (const animation of running) animation.reverse();
  return running.length > 0;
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
