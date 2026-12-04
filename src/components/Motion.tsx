'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export function Motion() {
  const progressRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);
    const media = gsap.matchMedia();

    media.add('(prefers-reduced-motion: no-preference)', () => {
      const context = gsap.context(() => {
        const main = document.getElementById('main');
        const title = main?.querySelector('[data-hero-title]');

        if (title) {
          gsap.fromTo(title,
            { autoAlpha: 0, y: 20 },
            { autoAlpha: 1, y: 0, duration: 0.68, delay: 0.08, ease: 'power3.out' },
          );
        }

        main?.querySelectorAll<HTMLElement>('[data-reveal]').forEach((element) => {
          gsap.fromTo(element,
            { autoAlpha: 0, y: 14 },
            {
              autoAlpha: 1, y: 0, duration: 0.52, ease: 'power3.out',
              scrollTrigger: { trigger: element, start: 'top 88%', once: true },
            },
          );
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

      return () => context.revert();
    });

    return () => media.revert();
  }, []);

  return <div className="scroll-progress" ref={progressRef} aria-hidden="true" />;
}

