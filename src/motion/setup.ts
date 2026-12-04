import { gsap } from 'gsap';
import { ease, isTouch, onPage, prefersReducedMotion, setLoaderExit, setLoaderFormat, setTransition } from '@/engine';
import { startSignalDriver } from './signal';

let initialized = false;

export function setupMotion() {
  if (initialized) return;
  initialized = true;

  if (typeof document !== 'undefined') {
    if (prefersReducedMotion()) {
      document.documentElement.classList.remove('motion');
    } else {
      document.documentElement.classList.add('motion');
    }
  }

  setLoaderFormat((progress) => `${Math.round(progress * 100)}%`);
  setLoaderExit((root) => {
    const tl = gsap.timeline();
    tl.to(root, {
      yPercent: -100,
      duration: 0.35,
      ease: ease.inOut,
    });
    return tl;
  });

  setTransition({
    leave: (c) => {
      if (prefersReducedMotion()) return gsap.timeline();
      const blades = c.querySelectorAll('.curtain__blade');
      const hud = c.querySelector('.curtain__hud');
      const panel = c.querySelector('.curtain__panel');
      c.classList.add('is-active');
      const tl = gsap.timeline();
      if (blades.length) {
        tl.set(blades, { scaleY: 0, transformOrigin: '50% 100%' })
          .to(blades, {
            scaleY: 1,
            duration: 0.24,
            stagger: 0.03,
            ease: ease.out,
          })
          .fromTo(
            hud,
            { opacity: 0, scale: 0.96 },
            { opacity: 1, scale: 1, duration: 0.16, ease: ease.out },
            0.08,
          );
      } else {
        tl.set(panel, { yPercent: 100 }).to(panel, {
          yPercent: 0,
          duration: 0.26,
          ease: ease.inOut,
        });
      }
      return tl;
    },
    enter: (c) => {
      if (prefersReducedMotion()) {
        c.classList.remove('is-active');
        return gsap.timeline();
      }
      const blades = c.querySelectorAll('.curtain__blade');
      const hud = c.querySelector('.curtain__hud');
      const panel = c.querySelector('.curtain__panel');
      const tl = gsap.timeline({
        onComplete: () => c.classList.remove('is-active'),
      });
      if (blades.length) {
        tl.set(hud, { opacity: 1 })
          .set(blades, { transformOrigin: '50% 0%' })
          .to(
            blades,
            {
              scaleY: 0,
              duration: 0.3,
              stagger: 0.035,
              ease: ease.inOut,
            },
            0.04,
          )
          .to(hud, { opacity: 0, duration: 0.18, ease: ease.out }, 0.18);
      } else {
        tl.to(panel, {
          yPercent: -100,
          duration: 0.3,
          ease: ease.out,
        });
      }
      return tl;
    },
  });

  startSignalDriver();

  onPage(({ intro }) => {
    if (prefersReducedMotion() || isTouch()) return;
    const footerWordmark = document.querySelector('.footer__wordmark');
    if (!footerWordmark) return;
    intro.from(
      footerWordmark,
      {
        opacity: 0.9,
        duration: 0.35,
      },
      0,
    );
  });
}
