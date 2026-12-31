'use client';

import { useLayoutEffect, useRef } from 'react';
import Lenis from 'lenis';
import { gsap } from 'gsap';
import { SplitText } from 'gsap/SplitText';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { chapterTransition, wheelMedia } from '@/data/chapters';
import { pixelMask } from './pixelMask';
import { animateBurst } from './portraitBurst';
import { animateChapterMascot, enableMascotInteraction } from './ScrollMascot';

function revealTitle(
  heading: HTMLElement, timeline: gsap.core.Timeline, at = 0,
  { duration = 0.32, stagger = 0.18 } = {},
) {
  const bio = heading.id === 'about-title';
  const { chars } = SplitText.create(heading, { type: 'words,chars', tag: 'span', charsClass: 'title-char' });
  gsap.set(chars, {
    yPercent: bio ? 40 : 75, rotation: bio ? 0 : 8, opacity: 0, transformOrigin: 'left bottom',
  });
  timeline.to(chars, {
    yPercent: 0, rotation: 0, opacity: 1,
    stagger: { amount: stagger }, duration, ease: 'power3.out',
  }, at);
}

// SplitText replaces the title's descendants when the chapter layout changes.
// Listen on the heading so the decorative period survives a resize or re-split.
function enableLivingDot(heading: HTMLElement) {
  let timeout: number | undefined;
  const react = (event: PointerEvent) => {
    const dot = event.target;
    if (!(dot instanceof HTMLElement && dot.matches('.bio-dot'))) return;
    if (event.pointerType === 'mouse') {
      if (event.type === 'pointerup') return;
      window.clearTimeout(timeout);
      dot.toggleAttribute('data-awake', event.type === 'pointerover');
      return;
    }
    // Only wake on release. A swipe to scroll ends in pointercancel instead.
    if (event.type !== 'pointerup') return;
    window.clearTimeout(timeout);
    dot.setAttribute('data-awake', '');
    timeout = window.setTimeout(() => dot.removeAttribute('data-awake'), 900);
  };
  const events = ['pointerover', 'pointerout', 'pointerup'] as const;
  events.forEach(type => heading.addEventListener(type, react));
  return () => {
    window.clearTimeout(timeout);
    events.forEach(type => heading.removeEventListener(type, react));
  };
}

// A stepped edge uncovers the preview in the same direction as the field.
function revealPixels(art: Element, timeline: gsap.core.Timeline, at: number, duration: number, ease = 'power2.out') {
  timeline.fromTo(art, { clipPath: pixelMask(-18) }, {
    clipPath: pixelMask(100), duration, ease,
  }, at);
}

function revealPortrait(portrait: HTMLElement, sequence?: gsap.core.Timeline, start = 0) {
  const select = gsap.utils.selector(portrait);
  const motion = gsap.timeline();
  const seed = select('.portrait-seed svg');
  const tip = select('.portrait-seed [data-tip]');
  motion.from(seed, { yPercent: 12, rotation: -12, opacity: 0, duration: 0.12, ease: 'power2.out' }, 0)
    .to(tip, { fill: 'var(--c-lime)', scale: 1.15, transformOrigin: 'center', duration: 0.06 }, 0.09)
    .to(tip, { x: -10, y: 12, scale: 0.38, duration: 0.07, ease: 'sine.inOut' }, 0.15)
    .to(select('.portrait-seed [data-stem]'), { y: 12, opacity: 0, duration: 0.07 }, 0.15)
    .fromTo(select('[data-fuse]'), { scale: 0.6, opacity: 0, transformOrigin: 'center' },
      { scale: 1.2, opacity: 1, duration: 0.055, yoyo: true, repeat: 1 }, 0.1)
    .to(select('.portrait-seed [data-eyes]'), { scaleY: 0.1, transformOrigin: 'center', duration: 0.08 }, 0.13)
    .to(seed, { scaleX: 0.88, scaleY: 0.61, rotation: 7, duration: 0.09, ease: 'power2.in' }, 0.12)
    .to(seed, { scale: 1.28, rotation: 0, duration: 0.01, ease: 'power3.out' }, 0.21);
  animateBurst(portrait, motion);
  motion.from(select('.portrait-piko [data-mascot]'), { yPercent: 50, opacity: 0, duration: 0.18 }, 0.57);
  // Scroll progress, not elapsed time, determines when both shoulders are uncovered.
  motion.set(select('.portrait-art'), { attr: { 'data-revealed': 'true' } }, 0.75);
  // Let the fuse enter the viewport before ignition. Keep the original landing beat.
  if (sequence) sequence.add(motion.timeScale(1.22), start + 0.315);
  else ScrollTrigger.create({
    trigger: portrait, start: 'top 80%', end: 'clamp(center 55%)',
    animation: motion, scrub: 0.6, invalidateOnRefresh: true,
  });
}

function revealSection(element: HTMLElement) {
  if (element.matches('h2')) {
    revealTitle(element, gsap.timeline({
      scrollTrigger: { trigger: element, start: 'top 90%', once: true },
    }));
    return;
  }
  // Keep a returning preview visible while the shared artwork settles.
  if (element.matches('.project-preview, .work-chapter [data-reveal]') &&
      (location.hash === '#work' || location.hash === '#' + element.id)) return;
  const cover = element.querySelector('.project-preview:first-of-type .art');
  if (cover) {
    revealPixels(cover, gsap.timeline({
      scrollTrigger: { trigger: cover, start: 'top 90%', once: true },
    }), 0, 0.6);
  }
  gsap.fromTo(element,
    { opacity: 0, y: 16 },
    {
      opacity: 1, y: 0, duration: 0.48, ease: 'power3.out',
      clearProps: 'transform,opacity',
      scrollTrigger: { trigger: element, start: 'top 90%', once: true },
    },
  );
}

function smoothWheel() {
  const scroll = new Lenis({
    autoRaf: true,
    wheelMultiplier: 0.55,
    lerp: 0.065,
    prevent: node => node.matches('dialog, .chapter-menu nav, select, textarea'),
    virtualScroll({ event, deltaY }) {
      if (event.type !== 'wheel' || event.ctrlKey || event.defaultPrevented) return false;
      // Let the browser scroll the transcript only while it can move in this direction.
      const log = event.target instanceof Element && event.target.closest('[data-terminal-log]');
      if (log) {
        const remaining = deltaY < 0 ? log.scrollTop : log.scrollHeight - log.clientHeight - log.scrollTop;
        if (remaining > 1) {
          interrupt();
          return false;
        }
      }
      // Drop the previous destination immediately when the wheel reverses.
      if (deltaY * scroll.velocity < 0) scroll.reset();
      return true;
    },
  });
  scroll.on('scroll', () => ScrollTrigger.update());

  // Native focus, fragment and history jumps take priority over a pending glide.
  const interrupt = () => {
    if (scroll.isScrolling === 'smooth') scroll.reset();
  };
  const events = ['pointerdown', 'keydown', 'popstate', 'resize'];
  events.forEach(event => window.addEventListener(event, interrupt, true));
  return () => {
    events.forEach(event => window.removeEventListener(event, interrupt, true));
    scroll.destroy();
  };
}

function animateChapters(container: HTMLElement, weighted: boolean) {
  const panels = Array.from(container.querySelectorAll<HTMLElement>('.chapter'));
  container.classList.add('is-horizontal');

  // Use the same native scroll distance for the timeline, focus and fragment links.
  const step = () => (container.offsetHeight - innerHeight) / (panels.length - 1);
  const sequence = gsap.timeline({
    scrollTrigger: {
      // Wheel motion is already smoothed before it reaches the timeline.
      trigger: container, start: 'top top', end: 'bottom bottom', scrub: weighted ? true : 0.72,
      invalidateOnRefresh: true,
    },
  });
  // Flatten the peak speed and keep the first small movement visible.
  const sine = gsap.parseEase('sine.inOut');
  const glide = (t: number) => 0.3 * t + 0.7 * sine(t);
  gsap.set(panels, { xPercent: (i) => i * 100 });
  panels.forEach((panel, index) => {
    if (!index) return;
    const transition = chapterTransition(index, panels.length - 1, weighted);
    const start = index - 1 + transition.start;
    sequence.to(panels, {
      xPercent: (i) => (i - index) * 100, duration: transition.end - transition.start, ease: weighted ? glide : sine,
    }, start);
    const heading = panel.querySelector('h2');
    const entries = panel.querySelectorAll('[data-entry]');
    gsap.set(entries, { y: 32, opacity: 0 });
    const portrait = panel.querySelector<HTMLElement>('.portrait');
    if (portrait && heading) {
      revealPortrait(portrait, sequence, start);
      // The bio enters from the far column. Let the flash lead, then bring
      // each letter up as it crosses the right edge of the viewport.
      const end = index - 1 + transition.end;
      revealTitle(heading, sequence, end - 0.38, { duration: 0.16, stagger: 0.22 });
      sequence.to(entries, {
        y: 0, opacity: 1, stagger: { amount: 0.135 }, duration: 0.18, ease: 'power2.out',
      }, end - 0.33);
      return;
    }
    const playground = panel.classList.contains('playground');
    if (heading) {
      // Give the barrel roll room before the two-line Playground title rises.
      if (playground) revealTitle(heading, sequence, start + 0.59, { duration: 0.128, stagger: 0.072 });
      else revealTitle(heading, sequence, start + 0.23);
    }
    animateChapterMascot(panel, sequence, start);
    const cover = panel.querySelector('.project-preview:first-of-type .art');
    // The preview sits in the right column. Let its edge enter the viewport first.
    if (cover) revealPixels(cover, sequence, start + 0.52, 0.38, 'sine.inOut');
    const art = panel.querySelectorAll('.crt');
    if (art.length) sequence.from(art, {
      rotation: 6, y: 48, opacity: 0, scale: 0.95, transformOrigin: 'right bottom',
      duration: 0.32, ease: 'power3.out',
    }, start + 0.45);
    sequence.to(entries, {
      y: 0, opacity: 1, stagger: 0.045, duration: playground ? 0.19 : 0.28, ease: 'power2.out',
    }, start + (playground ? 0.6 : 0.38));
  });
  sequence.fromTo(panels[0], { '--edge-fade': 0 },
    { '--edge-fade': 1, duration: 0.16, ease: 'power2.out' }, 0);
  // Move the words independently of their translucent background masks.
  sequence.fromTo(container.querySelectorAll('.hero__word-mask'),
    { translate: '0em 0px' },
    { translate: '-0.55em 0px', stagger: 0.04, duration: 0.55, ease: 'power2.in' }, 0);
  const syncPosition = () => {
    sequence.scrollTrigger?.update();
    // Only the touch timeline has a trailing tween to finish on instant jumps.
    const scrub = sequence.scrollTrigger?.getTween();
    if (scrub) scrub.progress(1);
  };
  // Stacked project URLs share the Work panel in horizontal mode.
  const target = location.hash ? document.getElementById(location.hash.slice(1)) : null;
  const initialAnchor = target?.matches('.project-preview') ? document.getElementById('work')
    : target?.id === 'play-monitor' ? document.getElementById('playground') : target;
  // The return transition captures its destination before the next animation frame.
  if (initialAnchor?.matches('.chapter-anchor, #contact')) {
    initialAnchor.scrollIntoView({ behavior: 'instant' });
    sequence.scrollTrigger?.refresh();
    syncPosition();
  }
  const initialFrame = requestAnimationFrame(() => ScrollTrigger.refresh());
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
    syncPosition();
  };
  container.addEventListener('focusin', onFocus);
  return () => {
    cancelAnimationFrame(initialFrame);
    window.removeEventListener('resize', onResize);
    container.classList.remove('is-horizontal');
    container.removeEventListener('focusin', onFocus);
  };
}

function drawTimelineStep(step: HTMLElement) {
  const track = gsap.timeline({
    scrollTrigger: { trigger: step, start: 'top 65%', end: 'bottom 65%', scrub: true },
  });
  track.fromTo(step.querySelector('svg'), { opacity: 0, scale: .72 },
    { opacity: 1, scale: 1, duration: .09, ease: 'power2.out' }, 0);
  track.fromTo(step.querySelector('.timeline-fill'), { scaleY: 0 },
    { scaleY: 1, duration: 1, ease: 'none' }, 0);
}

export function Motion() {
  const progressRef = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    gsap.registerPlugin(ScrollTrigger, SplitText);
    const media = gsap.matchMedia();

    if (location.hash.startsWith('#entry-') || (location.hash === '#play-monitor' && matchMedia('(prefers-reduced-motion: reduce)').matches)) {
      document.getElementById(location.hash.slice(1))?.scrollIntoView({ behavior: 'instant' });
    }
    const chapters = document.querySelector<HTMLElement>('.chapters');
    const aboutTitle = chapters?.querySelector<HTMLElement>('#about-title');
    const disposeDot = aboutTitle && enableLivingDot(aboutTitle);
    if (chapters) {
      media.add({
        motion: '(prefers-reduced-motion: no-preference)',
        weighted: wheelMedia,
        stacked: '(max-width: 760px)',
        wide: '(min-width: 960px) and (min-height: 680px)',
      }, ({ conditions }) => {
        if (!conditions?.motion) return;
        if (conditions.wide) return animateChapters(chapters, conditions.weighted);
        if (location.hash === '#play-monitor') {
          document.getElementById('play-monitor')?.scrollIntoView({ behavior: 'instant' });
        }
        chapters.querySelectorAll<HTMLElement>('.chapter:has(.chapter-mascot)').forEach(panel => {
          animateChapterMascot(panel);
        });
        const portrait = chapters.querySelector<HTMLElement>('.portrait');
        if (portrait) revealPortrait(portrait);
        // A stacked project list can span several screens. Reveal each item locally.
        const groups = conditions.stacked
          ? 'h2, .project-preview, [data-entry]:not(.project-option), .crt'
          : '[data-reveal], .bio h2, .bio [data-entry]';
        chapters.querySelectorAll<HTMLElement>(groups).forEach(revealSection);

        // The browser may leave part of a tall preview below the viewport on Tab.
        const showPreview = (event: FocusEvent) => {
          const target = event.target;
          if (!(target instanceof HTMLElement) || !target.matches('.project-preview:focus-visible')) return;
          const bounds = target.getBoundingClientRect();
          if (bounds.bottom > innerHeight || bounds.top < parseFloat(getComputedStyle(target).scrollMarginTop)) {
            target.scrollIntoView({ block: 'center', behavior: 'instant' });
          }
        };
        chapters.addEventListener('focusin', showPreview);
        return () => chapters.removeEventListener('focusin', showPreview);
      });
    }

    media.add(wheelMedia, smoothWheel);
    media.add('(prefers-reduced-motion: no-preference)', () => {
      // Filtering or changing layout moves the footer without resizing the window.
      const archive = document.querySelector('.archive, .channel-guide');
      const resize = archive && new ResizeObserver(() => ScrollTrigger.refresh());
      if (archive) resize?.observe(archive);
      const interactions = Array.from(
        document.querySelectorAll<HTMLElement>('.chapter:has(.mascot-play, [data-action="launch"])'),
        enableMascotInteraction,
      );
      const context = gsap.context(() => {
        const main = document.getElementById('main');
        const footer = document.querySelector<HTMLElement>('.site-footer');
        if (footer) animateChapterMascot(footer);
        main?.querySelectorAll<HTMLElement>('.timeline-step').forEach(drawTimelineStep);
        document.querySelectorAll<HTMLElement>('.site-footer h2, .address-label, .email-row button').forEach(revealSection);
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
        resize?.disconnect();
        interactions.forEach(dispose => dispose?.());
        context.revert();
      };
    });

    return () => {
      disposeDot?.();
      media.revert();
    };
  }, []);

  return <div className="scroll-progress" ref={progressRef} aria-hidden="true" />;
}
