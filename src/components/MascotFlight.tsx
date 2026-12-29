'use client';

import { gsap } from 'gsap';
import styles from './MascotFlight.module.css';
import { Mascot } from './BrandLockup';

export function MascotFlight() {
  return (
    <div className={styles.scene} aria-hidden="true">
      <div className={styles.pixel} />
      <svg viewBox="320 1 100 100" fill="currentColor" focusable="false">
        <Mascot />
      </svg>
    </div>
  );
}

// Mount <MascotFlight /> outside the moving panels. Add the returned
// timeline to a scroll sequence at the desired transition time.
export function createMascotFlight(panel: HTMLElement, destination: HTMLElement) {
  const scene = document.querySelector<HTMLElement>(`.${styles.scene}`);
  const logo = document.querySelector('.brand__mark [data-head]');
  if (!scene || !logo) return;
  const select = gsap.utils.selector(scene);
  const face = select('svg');
  const pixel = select(`.${styles.pixel}`);
  const eyes = select('[data-eyes]');
  const tip = select('[data-tip]');
  const flight = gsap.timeline({ defaults: { ease: 'sine.inOut' } });
  gsap.set([face, pixel], { xPercent: -50, yPercent: -50 });

  const colors = getComputedStyle(scene);
  // Measure relative to the panel so refresh works even mid-transition.
  const landingX = () => destination.getBoundingClientRect().left - panel.getBoundingClientRect().left;
  const landingY = () => destination.getBoundingClientRect().top - panel.getBoundingClientRect().top;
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
    .to(pixel, { scale: 1.01, duration: 0.14 }, 0.37)
    .to(face, { scale: 1.6, rotation: -9, duration: 0.14 }, 0.385)
    .to(tip, { fill: colors.getPropertyValue('--c-lime'), attr: { rx: 0 }, duration: 0.04 }, 0.385)
    .to(eyes, { scaleY: 0.08, transformOrigin: 'center', duration: 0.028, repeat: 1, yoyo: true }, 0.465)
    .to(pixel, { scale: () => 36 / size(), duration: 0.16 }, 0.51)
    .to(tip, { fill: colors.getPropertyValue('--c-accent'), attr: { rx: 9 }, duration: 0.04 }, 0.57)
    .to(face, { scale: 0, rotation: -35, duration: 0.14 }, 0.525)
    .to([face, pixel], { y: landingY, duration: 0.14 }, 0.53)
    .to(pixel, { x: landingX, duration: 0.24 }, 0.64)
    .to(pixel, { scale: () => 9 / size(), duration: 0.21 }, 0.67)
    .to(pixel, { opacity: 0, duration: 0.06 }, 0.82)
    .set(scene, { visibility: 'hidden' }, 0.88);
  return flight;
}
