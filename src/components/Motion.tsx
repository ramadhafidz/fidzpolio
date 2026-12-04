'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';
import { CustomEase } from 'gsap/CustomEase';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

export function Motion() {
  const progressRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    gsap.registerPlugin(CustomEase, ScrollTrigger);
    const media = gsap.matchMedia();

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
          const moveTicker = (_time: number, deltaTime: number) => {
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
          };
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

      return () => {
        cleanupTicker?.();
        context.revert();
      };
    });

    return () => media.revert();
  }, []);

  return <div className="scroll-progress" ref={progressRef} aria-hidden="true" />;
}

