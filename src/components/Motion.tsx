'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { CustomEase } from 'gsap/CustomEase';
import { SplitText } from 'gsap/SplitText';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { animateChapterMascot, enableMascotInteraction } from './ScrollMascot';

function revealTitle(heading: HTMLElement, timeline: gsap.core.Timeline, at = 0, speed = 1) {
  const { chars } = SplitText.create(heading, { type: 'words,chars', tag: 'span' });
  gsap.set(chars, { yPercent: 75, rotation: 8, opacity: 0, transformOrigin: 'left bottom' });
  timeline.to(chars, {
    yPercent: 0, rotation: 0, opacity: 1,
    stagger: { amount: 0.18 / speed }, duration: 0.32 / speed, ease: 'power3.out',
  }, at);
}

function revealSection(element: HTMLElement) {
  if (element.matches('h2')) {
    revealTitle(element, gsap.timeline({
      scrollTrigger: { trigger: element, start: 'top 90%', once: true },
    }));
    return;
  }
  gsap.fromTo(element,
    { opacity: 0, y: 24 },
    {
      opacity: 1, y: 0, duration: 0.7, ease: 'power3.out',
      clearProps: 'transform,opacity',
      scrollTrigger: { trigger: element, start: 'top 90%', once: true },
    },
  );
}

function animateChapters(container: HTMLElement) {
  const panels = Array.from(container.querySelectorAll<HTMLElement>('.chapter'));
  container.classList.add('is-horizontal');

  // Use the same native scroll distance for the timeline, focus and fragment links.
  const step = () => (container.offsetHeight - innerHeight) / (panels.length - 1);
  const sequence = gsap.timeline({
    scrollTrigger: {
      trigger: container, start: 'top top', end: 'bottom bottom', scrub: 0.72,
      invalidateOnRefresh: true,
    },
  });
  gsap.set(panels, { xPercent: (i) => i * 100 });
  panels.forEach((panel, index) => {
    if (!index) return;
    const start = index - 1 + (index === 1 ? 0 : 0.1);
    const end = index === panels.length - 1 ? index : index - 0.1;
    sequence.to(panels, {
      xPercent: (i) => (i - index) * 100, duration: end - start, ease: 'sine.inOut',
    }, start);
    // Let the title lead, with the artwork settling as the panel stops.
    const heading = panel.querySelector('h2');
    const playground = panel.classList.contains('playground');
    if (heading) {
      // Give the barrel roll room before the two-line Playground title rises.
      if (playground) revealTitle(heading, sequence, start + 0.59, 2.5);
      else revealTitle(heading, sequence, start + 0.23);
    }
    animateChapterMascot(panel, sequence, start);
    const art = panel.querySelectorAll('#project-preview, .crt');
    if (art.length) sequence.from(art, {
      rotation: 6, y: 48, opacity: 0, scale: 0.95, transformOrigin: 'right bottom',
      duration: 0.32, ease: 'power3.out',
    }, start + 0.45);
    const entries = panel.querySelectorAll('[data-entry]');
    gsap.set(entries, { y: 32, opacity: 0 });
    sequence.to(entries, {
      y: 0, opacity: 1, stagger: playground ? 0.025 : 0.045, duration: playground ? 0.12 : 0.28, ease: 'power2.out',
    }, start + (playground ? 0.6 : 0.38));
  });
  sequence.fromTo(panels[0], { '--edge-fade': 0 },
    { '--edge-fade': 1, duration: 0.16, ease: 'power2.out' }, 0);
  // Move the words independently of their translucent background masks.
  sequence.fromTo(container.querySelectorAll('.hero__word-mask'),
    { translate: '0em 0px' },
    { translate: '-0.55em 0px', stagger: 0.04, duration: 0.55, ease: 'power2.in' }, 0);
  const anchors = Array.from(container.querySelectorAll<HTMLElement>('.chapter-anchor'));
  // A fragment can be resolved against the vertical layout before hydration.
  const initialAnchor = window.location.hash === '#contact'
    ? document.getElementById('contact')
    : anchors.find(anchor => '#' + anchor.id === window.location.hash);
  const initialFrame = requestAnimationFrame(() => {
    initialAnchor?.scrollIntoView({ behavior: 'instant' });
    ScrollTrigger.refresh();
  });
  let distance = step();
  const onResize = () => {
    const position = window.scrollY / distance;
    distance = step();
    if (position > 0 && position <= panels.length - 1 && window.innerWidth >= 960 && window.innerHeight >= 680) {
      window.scrollTo({ top: position * distance, behavior: 'instant' });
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
    const top = container.getBoundingClientRect().top + window.scrollY + step() * index;
    window.scrollTo({ top, behavior: 'instant' });
  };
  container.addEventListener('focusin', onFocus);
  return () => {
    cancelAnimationFrame(initialFrame);
    window.removeEventListener('resize', onResize);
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
        stacked: '(max-width: 760px)',
        wide: '(min-width: 960px) and (min-height: 680px)',
      }, ({ conditions }) => {
        if (!conditions?.motion) return;
        if (conditions.wide) return animateChapters(chapters);
        chapters.querySelectorAll<HTMLElement>('.chapter:has(.chapter-mascot)').forEach(panel => {
          animateChapterMascot(panel);
        });
        // A stacked project list can span several screens. Reveal each item locally.
        const groups = conditions.stacked
          ? 'h2, .project-preview, [data-entry]:not(.project-option), .crt'
          : '[data-reveal]';
        chapters.querySelectorAll<HTMLElement>(groups).forEach(revealSection);
      });
    }

    media.add('(prefers-reduced-motion: no-preference)', () => {
      const interactions = Array.from(
        document.querySelectorAll<HTMLElement>('.chapter:has(.mascot-play)'),
        enableMascotInteraction,
      );
      const heroIntroEase = CustomEase.create('heroIntro', 'M0,0 C0.5,0 0.1,1 1,1');
      const context = gsap.context(() => {
        const main = document.getElementById('main');
        const title = main?.querySelector('[data-hero-title]');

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

        const footer = document.querySelector<HTMLElement>('.site-footer');
        if (footer) animateChapterMascot(footer);
        document.querySelectorAll<HTMLElement>('.site-footer h2, .email-row').forEach(revealSection);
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
        interactions.forEach(dispose => dispose?.());
        context.revert();
      };
    });

    return () => media.revert();
  }, []);

  return <div className="scroll-progress" ref={progressRef} aria-hidden="true" />;
}
