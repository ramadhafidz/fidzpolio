import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { Mascot } from './BrandLockup';

export function ScrollMascot() {
  return (
    <div className="scroll-mascot" aria-hidden="true">
      <div className="scroll-mascot__pixel" />
      <svg viewBox="320 1 100 100" fill="currentColor" focusable="false">
        <Mascot />
      </svg>
    </div>
  );
}

export function animateMascot(sequence?: gsap.core.Timeline) {
  const scene = document.querySelector<HTMLElement>('.scroll-mascot');
  const work = document.querySelector<HTMLElement>('.work-chapter');
  const label = work?.querySelector<HTMLElement>('.folio-label');
  if (!scene || !work || !label) return;
  const select = gsap.utils.selector(scene);
  const face = select('svg');
  const pixel = select('.scroll-mascot__pixel');
  const eyes = select('[data-eyes]');
  const tip = select('[data-tip]');
  const flight = gsap.timeline({ defaults: { ease: 'sine.inOut' } });
  gsap.set([face, pixel], { xPercent: -50, yPercent: -50 });

  if (!sequence) {
    // Stay in the gap above the first rule as the vertical page scrolls.
    flight.fromTo(face, { x: '82vw', scale: 0, rotation: 22 },
      { x: '24vw', scale: 1, rotation: -15, duration: 0.52 })
      .to(face, { x: '12vw', scale: 0, rotation: 0, duration: 0.18 })
      .fromTo(face, { y: () => innerHeight + 36 },
        { y: () => innerHeight * 0.3 + 36, ease: 'none', duration: 0.7 }, 0);
    gsap.set(scene, { visibility: 'visible' });
    gsap.set(pixel, { display: 'none' });
    ScrollTrigger.create({
      trigger: work.querySelector('.tool-ticker'), start: 'bottom bottom', end: 'bottom 30%',
      animation: flight, scrub: true, invalidateOnRefresh: true,
    });
    return;
  }

  const colors = getComputedStyle(scene);
  const logo = document.querySelector('.brand__mark [data-head]');
  if (!logo) return;
  // Measure relative to the panel so refresh works even mid-transition.
  const landingX = () => label.getBoundingClientRect().left - work.getBoundingClientRect().left + 4;
  const landingY = () => label.getBoundingClientRect().bottom - work.getBoundingClientRect().top - 6;
  const centerX = () => innerWidth / 2;
  const centerY = () => innerHeight / 2;
  const size = () => Math.max(innerWidth, innerHeight);

  flight.set(scene, { visibility: 'visible' }, 0.01)
    .fromTo(face, {
      x: () => logo.getBoundingClientRect().left + 10, y: 42, scale: 0.16, rotation: -20,
    }, { x: centerX, y: centerY, scale: 0.55, rotation: 14, duration: 0.36 }, 0.01)
    .fromTo(pixel, { x: () => innerWidth * 0.82, y: () => innerHeight * 0.34, scale: 0, rotation: 45 },
      { x: centerX, y: centerY, scale: () => 32 / size(), rotation: 0, duration: 0.25 }, 0.12)
    .to(eyes, { x: 5, y: 2, duration: 0.16, repeat: 1, yoyo: true }, 0.04)
    .to(face, { scaleX: 0.66, scaleY: 0.4, rotation: 0, duration: 0.035 }, 0.35)
    .to(pixel, { scale: 1.01, duration: 0.12, ease: 'power2.inOut' }, 0.365)
    .to(face, { scale: 1.6, rotation: -9, duration: 0.12, ease: 'power2.out' }, 0.385)
    .to(tip, { fill: colors.getPropertyValue('--c-lime'), attr: { rx: 0 }, duration: 0.04 }, 0.385)
    .to(eyes, { scaleY: 0.08, transformOrigin: 'center', duration: 0.028, repeat: 1, yoyo: true }, 0.465)
    .to(pixel, { scale: () => 36 / size(), duration: 0.14, ease: 'power2.inOut' }, 0.5)
    .to(tip, { fill: colors.getPropertyValue('--c-accent'), attr: { rx: 9 }, duration: 0.04 }, 0.57)
    .to(face, { scale: 0, rotation: -35, duration: 0.14 }, 0.505)
    .to([face, pixel], { y: landingY, duration: 0.14 }, 0.53)
    .to(pixel, { x: landingX, duration: 0.24 }, 0.64)
    .to(pixel, { scale: () => 9 / size(), duration: 0.24 }, 0.64)
    .to(pixel, { opacity: 0, duration: 0.06 }, 0.82)
    .set(scene, { visibility: 'hidden' }, 0.88);
  sequence.add(flight, 0);
}
