'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { CustomEase } from 'gsap/CustomEase';
import { SplitText } from 'gsap/SplitText';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { animateMascot, ScrollMascot } from './ScrollMascot';

function revealSection(element: HTMLElement) {
  gsap.fromTo(element,
    { autoAlpha: 0, y: 24, clipPath: 'inset(0 0 100% 0)' },
    {
      autoAlpha: 1, y: 0, clipPath: 'inset(0 0 0% 0)', duration: 0.7, ease: 'power3.out',
      clearProps: 'clipPath,transform,opacity,visibility',
      scrollTrigger: { trigger: element, start: 'top 90%', once: true },
    },
  );
}

function animateChapters(container: HTMLElement) {
  const panels = Array.from(container.querySelectorAll<HTMLElement>('.chapter'));
  container.classList.add('is-horizontal');

  // One viewport of native scrolling per transition, with a pause for reading.
  const sequence = gsap.timeline({
    scrollTrigger: {
      trigger: container, start: 'top top', end: 'bottom bottom', scrub: 0.46,
      invalidateOnRefresh: true,
    },
  });
  gsap.set(panels, { xPercent: (i) => i * 100 });
  panels.forEach((panel, index) => {
    if (!index) return;
    const start = index - 1 + (index === 1 ? 0 : 0.1);
    const end = index === panels.length - 1 ? index : index - 0.1;
    sequence.to(panels, {
      xPercent: (i) => (i - index) * 100, duration: end - start, ease: 'power1.inOut',
    }, start);
    const heading = panel.querySelector('h2');
    if (heading) {
      const { words } = SplitText.create(heading, { type: 'words' });
      sequence.from(words, {
        clipPath: 'inset(0 0 100% 0)', yPercent: 65, rotation: 4,
        transformOrigin: 'left bottom', stagger: 0.038, duration: 0.32, ease: 'power3.out',
      }, start + 0.18);
    }
    sequence.from(panel.querySelectorAll('[data-entry]'), {
      x: 48, opacity: 0, stagger: 0.045, duration: 0.28, ease: 'power2.out',
    }, start + 0.34);
  });
  sequence.fromTo(panels[0], { '--edge-fade': 0 },
    { '--edge-fade': 1, duration: 0.16, ease: 'power2.out' }, 0);
  // Move the words independently of their translucent background masks.
  sequence.fromTo(container.querySelectorAll('.hero__word-mask'),
    { translate: '0em 0px' },
    { translate: '-0.55em 0px', stagger: 0.04, duration: 0.55, ease: 'power2.in' }, 0);
  animateMascot(sequence);
  const anchors = Array.from(container.querySelectorAll<HTMLElement>('.chapter-anchor'));
  const links = anchors.map(anchor => document.querySelector<HTMLAnchorElement>(
    `.site-nav__link[href="/#${anchor.id}"]`,
  ));
  const current = new IntersectionObserver(entries => {
    for (const entry of entries) {
      const link = links[panels.indexOf(entry.target as HTMLElement) - 1];
      if (entry.intersectionRatio > 0.5) link?.setAttribute('aria-current', 'location');
      else link?.removeAttribute('aria-current');
    }
  }, { threshold: 0.5 });
  panels.forEach(panel => current.observe(panel));

  // A fragment can be resolved against the vertical layout before hydration.
  const initialAnchor = window.location.hash === '#contact'
    ? document.getElementById('contact')
    : anchors.find(anchor => '#' + anchor.id === window.location.hash);
  const initialFrame = requestAnimationFrame(() => {
    initialAnchor?.scrollIntoView({ behavior: 'instant' });
    ScrollTrigger.refresh();
  });
  let height = window.innerHeight;
  const onResize = () => {
    const position = window.scrollY / height;
    height = window.innerHeight;
    if (position > 0 && position <= panels.length - 1 && window.innerWidth >= 960 && height >= 680) {
      window.scrollTo({ top: position * height, behavior: 'instant' });
    }
  };
  window.addEventListener('resize', onResize);

  // Tabbing into a translated panel needs to bring it back into view.
  const onFocus = (event: FocusEvent) => {
    const target = event.target;
    if (!(target instanceof HTMLElement) || !target.matches(':focus-visible')) return;
    const index = panels.findIndex(panel => panel.contains(target));
    if (index < 0) return;
    const rect = target.getBoundingClientRect();
    if (rect.left >= 0 && rect.right <= window.innerWidth) return;
    const top = container.getBoundingClientRect().top + window.scrollY + window.innerHeight * index;
    window.scrollTo({ top, behavior: 'instant' });
  };
  container.addEventListener('focusin', onFocus);
  return () => {
    cancelAnimationFrame(initialFrame);
    window.removeEventListener('resize', onResize);
    current.disconnect();
    links.forEach(link => link?.removeAttribute('aria-current'));
    container.classList.remove('is-horizontal');
    container.removeEventListener('focusin', onFocus);
  };
}

export function Motion() {
  const progressRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    gsap.registerPlugin(CustomEase, ScrollTrigger, SplitText);
    const media = gsap.matchMedia();

    const chapters = document.querySelector<HTMLElement>('.chapters');
    if (chapters) {
      media.add({
        motion: '(prefers-reduced-motion: no-preference)',
        wide: '(min-width: 960px) and (min-height: 680px)',
      }, ({ conditions }) => {
        if (!conditions?.motion) return;
        if (conditions.wide) return animateChapters(chapters);
        animateMascot();
        chapters.querySelectorAll<HTMLElement>('[data-reveal]').forEach(revealSection);
      });
    }

    media.add('(prefers-reduced-motion: no-preference)', () => {
      const heroIntroEase = CustomEase.create('heroIntro', 'M0,0 C0.5,0 0.1,1 1,1');
      let cleanupTicker: (() => void) | undefined;
      const context = gsap.context(() => {
        const main = document.getElementById('main');
        const title = main?.querySelector('[data-hero-title]');
        const tickerTrack = main?.querySelector<HTMLElement>('[data-tool-ticker]');

        if (title) {
          const words = title.querySelectorAll<HTMLElement>('[data-intro-word]');
          const copy = main?.querySelector<HTMLElement>('[data-intro-copy]');
          const cta = main?.querySelector<HTMLElement>('[data-intro-cta]');
          const intro = gsap.timeline();

          if (words.length) {
            intro.fromTo(words,
              { yPercent: 110 },
              { yPercent: 0, duration: 1, stagger: 0.079, ease: heroIntroEase },
              0.12,
            );
          }

          if (copy) {
            intro.fromTo(copy,
              { autoAlpha: 0, y: 12 },
              { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power3.out' },
              0.7,
            );
          }

          if (cta) {
            intro.fromTo(cta,
              { autoAlpha: 0, y: 10 },
              { autoAlpha: 1, y: 0, duration: 0.7, ease: 'power3.out' },
              0.9,
            );
          }
        }

        if (tickerTrack) {
          let tickerWidth = 0;
          let tickerOffset = 0;
          const tickerSpeed = { value: -20 };
          const setTickerX = gsap.quickSetter(tickerTrack, 'x', 'px');
          const measureTicker = () => {
            const nextWidth = tickerTrack.scrollWidth / 2;
            if (!nextWidth) return;

            if (tickerWidth) tickerOffset = gsap.utils.wrap(-nextWidth, 0, tickerOffset);
            tickerWidth = nextWidth;
            setTickerX(tickerOffset);
          };
          let tickerVisible = false;
          const tickerObserver = new IntersectionObserver(([entry]) => {
            tickerVisible = entry.isIntersecting;
          });
          tickerObserver.observe(tickerTrack);
          const moveTicker = (_time: number, deltaTime: number) => {
            if (!tickerVisible) return;
            if (!tickerWidth) return;

            const delta = Math.min(deltaTime, 50) / 1000;
            tickerOffset = gsap.utils.wrap(-tickerWidth, 0, tickerOffset + tickerSpeed.value * delta);
            setTickerX(tickerOffset);
          };
          const resizeObserver = new ResizeObserver(measureTicker);
          resizeObserver.observe(tickerTrack);
          measureTicker();

          const setTickerSpeed = gsap.quickTo(tickerSpeed, 'value', {
            duration: 0.16,
            ease: 'power2.out',
          });
          let lastScrollDirection: -1 | 1 = -1;
          const restoreDrift = gsap.delayedCall(0.24, () => {
            setTickerSpeed(lastScrollDirection * 20);
          }).pause();

          ScrollTrigger.create({
            trigger: document.documentElement,
            start: 0,
            end: () => ScrollTrigger.maxScroll(window) || 1,
            onUpdate: (self) => {
              const velocity = self.getVelocity();
              if (Math.abs(velocity) < 12) return;

              const speed = gsap.utils.clamp(56, 200, 56 + Math.abs(velocity) * 0.13);
              const direction = self.direction || Math.sign(velocity);
              lastScrollDirection = direction > 0 ? -1 : 1;
              setTickerSpeed(lastScrollDirection * speed);
              restoreDrift.restart(true);
            },
          });

          gsap.ticker.add(moveTicker);
          cleanupTicker = () => {
            gsap.ticker.remove(moveTicker);
            resizeObserver.disconnect();
            tickerObserver.disconnect();
          };
        }

        main?.querySelectorAll<HTMLElement>('[data-reveal]').forEach((element) => {
          if (!chapters?.contains(element)) revealSection(element);
        });

        if (progressRef.current) {
          gsap.fromTo(progressRef.current,
            { scaleX: 0 },
            {
              scaleX: 1, ease: 'none',
              scrollTrigger: {
                trigger: document.documentElement,
                start: 'top top',
                end: () => ScrollTrigger.maxScroll(window),
                scrub: true,
              },
            },
          );
        }
      }, document.body);

      return () => {
        cleanupTicker?.();
        context.revert();
      };
    });

    return () => media.revert();
  }, []);

  return (
    <>
      <div className="scroll-progress" ref={progressRef} aria-hidden="true" />
      <ScrollMascot />
    </>
  );
}

