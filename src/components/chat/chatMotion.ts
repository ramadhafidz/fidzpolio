import { gsap } from 'gsap';
import type { Mood } from '@/data/chat';
import { pixelateMascot } from '../Mascot';

const forms: Record<Mood, number> = {
  idle: 0, listening: 0, sleepy: 0, thinking: 0.4, confused: 0.54,
  talking: 1, proud: 1, wave: 1,
};

export function createChatMotion(dialog: HTMLDialogElement, button: HTMLButtonElement) {
  const dock = dialog.querySelector<HTMLElement>('[data-dock]')!;
  const actor = dialog.querySelector<HTMLElement>('[data-actor]')!;
  const traveler = actor.querySelector('div')!;
  const lid = actor.querySelector('[data-lid]')!;
  const pixels = Array.from(actor.querySelectorAll('i'));
  const icon = button.querySelector<SVGSVGElement>('[data-icon]')!;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const shape = pixelateMascot(actor).pause();
  let mood: Mood = 'idle';
  let flight: gsap.core.Timeline | undefined;
  let expression: gsap.core.Timeline | undefined;

  // Measure only at launch and on resize. All per-frame travel is local to the actor.
  function place() {
    if (!dialog.open) return;
    const slot = dock.getBoundingClientRect();
    const box = dialog.getBoundingClientRect();
    actor.style.left = slot.left - box.left + 'px';
    actor.style.top = slot.top - box.top + 'px';
    actor.style.width = slot.width + 'px';
    return slot;
  }

  function express(next: Mood) {
    mood = next;
    if (!dialog.open || flight) return;
    expression?.kill();
    if (reduced.matches) {
      shape.progress(forms[mood]);
      return;
    }
    expression = gsap.timeline().to(shape, { progress: forms[mood], duration: 0.32, ease: 'sine.inOut' });
    if (mood === 'thinking') {
      expression.to(shape, { progress: 0.72, duration: 0.6, ease: 'sine.inOut', repeat: -1, yoyo: true });
    }
  }

  function settle() {
    flight?.kill();
    flight = undefined;
    actor.removeAttribute('data-flying');
    actor.style.visibility = dialog.open ? 'visible' : 'hidden';
    button.removeAttribute('data-flying');
    gsap.set([traveler, lid], { clearProps: 'transform' });
    gsap.set(pixels, { opacity: 0 });
    express(mood);
  }

  function fly(opening: boolean) {
    const slot = place();
    if (!slot) return;
    expression?.kill();
    if (reduced.matches) {
      if (opening) settle();
      else actor.style.visibility = 'hidden';
      return;
    }

    const source = icon.getBoundingClientRect();
    const x = source.left + source.width / 2 - slot.left - slot.width / 2;
    const y = source.top + source.height / 2 - slot.top - slot.height / 2;
    const face = actor.querySelector('svg')!;
    const scale = (source.width / icon.viewBox.baseVal.width) * face.viewBox.baseVal.width / slot.width;
    const interrupted = !!flight;
    flight?.kill();
    actor.style.visibility = 'visible';
    actor.dataset.flying = opening ? 'out' : 'back';
    button.dataset.flying = '';
    // The return takes 340ms × 1.6, just inside the dialog's 550ms closing window.
    flight = gsap.timeline({ onComplete: settle, defaults: { ease: 'power2.out' } })
      .timeScale(1 / (opening ? 1.38 : 1.6));
    if (opening) {
      if (!interrupted) {
        shape.progress(button.hasAttribute('data-pixel') ? 1 : 0);
        gsap.set(traveler, { x, y, scale });
        flight.to(traveler, { y: y + 3, scaleX: scale * 1.16, scaleY: scale * 0.74, duration: 0.08 });
      }
      flight.to(traveler, { x: x * 0.4, y: Math.max(y - 8, -slot.top - slot.height * 0.12), scale: 0.7,
        rotation: -14, duration: 0.14 })
        .to(traveler, { x: 0, y: 4, scaleX: 1.1, scaleY: 0.85, rotation: 0, duration: 0.2, ease: 'sine.inOut' })
        .to(traveler, { y: 0, scale: 1, duration: 0.16 })
        .to(shape, { progress: 1, duration: 0.26, ease: 'none' }, 0.08)
        .to(lid, { scaleY: 0.12, svgOrigin: '381 51', duration: 0.08,
          repeat: 1, yoyo: true }, 0.4);
    } else {
      flight.to(traveler, { y: -10, scaleX: 0.95, scaleY: 1.08, rotation: 12, duration: 0.08 })
        .to(traveler, { x, y: y + 2, scaleX: scale * 1.16, scaleY: scale * 0.74,
          rotation: 0, duration: 0.18, ease: 'sine.inOut' })
        .to(traveler, { y, scale, duration: 0.08 })
        .to(shape, { progress: 1, duration: 0.1, ease: 'none' }, 0)
        .to(shape, { progress: 0, duration: 0.2, ease: 'none' }, 0.1);
    }
    const direction = opening ? 1 : -1;
    flight.fromTo(pixels, {
      x: opening ? x : 0, y: opening ? y : 0, opacity: 1, scale: 0.5,
    }, {
      x: i => (opening ? 0 : x) + (i % 2 ? 1 : -1) * (12 + i * 4),
      y: i => (opening ? 0 : y) + direction * (i % 3 - 1) * 14,
      opacity: 0, rotation: 90, scale: 1, duration: opening ? 0.32 : 0.2,
      stagger: 0.016, immediateRender: false,
    }, opening ? 0.1 : 0.04);
  }

  const observer = new ResizeObserver(place);
  observer.observe(dock);
  observer.observe(dialog);
  reduced.addEventListener('change', settle);
  return {
    express, fly,
    destroy() {
      observer.disconnect();
      reduced.removeEventListener('change', settle);
      flight?.kill();
      expression?.kill();
      shape.kill();
      button.removeAttribute('data-flying');
    },
  };
}
