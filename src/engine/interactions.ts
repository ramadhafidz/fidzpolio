import { gsap } from 'gsap';
import { isTouch, prefersReducedMotion } from './env';

export function initMagnetic(root: ParentNode = document) {
  if (prefersReducedMotion() || isTouch()) return () => {};
  const els = Array.from(root.querySelectorAll<HTMLElement>('[data-magnetic]'));
  const cleanups = els.map((el) => {
    const strength = parseFloat(el.getAttribute('data-magnetic') || '0.26');
    const move = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const dx = (e.clientX - (r.left + r.width / 2)) * strength;
      const dy = (e.clientY - (r.top + r.height / 2)) * strength;
      gsap.to(el, { x: dx, y: dy, duration: 0.35, ease: 'power3.out' });
    };
    const leave = () => gsap.to(el, { x: 0, y: 0, duration: 0.45, ease: 'elastic.out(1, 0.5)' });
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerleave', leave);
    return () => {
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerleave', leave);
      gsap.set(el, { x: 0, y: 0 });
    };
  });
  return () => cleanups.forEach((fn) => fn());
}

export function initCursor() {
  if (prefersReducedMotion() || isTouch()) return () => {};
  const cur = document.getElementById('cursor');
  if (!cur) return () => {};
  const labelEl = cur.querySelector<HTMLElement>('.cursor__label');
  const offsetX = 24;
  const offsetY = 22;

  const move = (e: PointerEvent) => {
    gsap.to(cur, {
      x: e.clientX + offsetX,
      y: e.clientY + offsetY,
      duration: 0.22,
      ease: 'power3.out',
    });
  };
  const over = (e: Event) => {
    const t = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-cursor]');
    if (!t) return;
    if (labelEl) labelEl.textContent = t.getAttribute('data-cursor') || '';
    cur.classList.add('is-active');
  };
  const out = (e: Event) => {
    const t = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-cursor]');
    if (!t) return;
    const related = (e as MouseEvent).relatedTarget as HTMLElement | null;
    if (related && t.contains(related)) return;
    cur.classList.remove('is-active');
  };

  window.addEventListener('pointermove', move, { passive: true });
  document.addEventListener('pointerover', over);
  document.addEventListener('pointerout', out);
  return () => {
    window.removeEventListener('pointermove', move);
    document.removeEventListener('pointerover', over);
    document.removeEventListener('pointerout', out);
    cur.classList.remove('is-active');
  };
}
