'use client';

import dynamic from 'next/dynamic';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';
import { gsap } from 'gsap';
import { antennaDodge, enablePikoReactions } from '../pikoReactions';
import { useDiscovery } from '../Discovery';
import { Mascot, pixelateMascot } from '../Mascot';
import { ChatContentContext, type ChatContent } from './ChatContent';
import styles from './Launcher.module.css';

const Panel = dynamic(() => import('./Panel'));

type Saved = ChatContent['knowledge'];
export const OpenChat = createContext<(returnTo: HTMLElement) => void>(() => {});
const RegisterAnswers = createContext<(answers: Saved | null) => void>(() => {});

// Page-specific answers travel with the static study. The launcher and
// conversation survive client navigation, the previous study's facts do not.
export function StudyAnswers({ answers }: { answers: Saved }) {
  const register = useContext(RegisterAnswers);
  useEffect(() => {
    register(answers);
    return () => register(null);
  }, [answers, register]);
  return null;
}

export function Chat({ content, children }: { content: ChatContent; children: ReactNode }) {
  const [study, register] = useState<Saved | null>(null);
  return (
    <RegisterAnswers value={register}>
      <Launcher content={study ? { ...content, knowledge: { ...content.knowledge, ...study } } : content}>
        {children}
      </Launcher>
    </RegisterAnswers>
  );
}

function Launcher({ content, children }: { content: ChatContent; children: ReactNode }) {
  const { glyph } = useDiscovery();
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const launch = useCallback((returnTo: HTMLElement) => {
    const control = button.current;
    if (!control) return;
    returnFocus.current = returnTo;
    control.toggleAttribute('data-pixel', !!control.querySelector('[data-lid][rx="0"]'));
    setLoaded(true);
    setOpen(true);
  }, []);

  useEffect(() => {
    const control = button.current;
    if (!control || open) return;
    const media = gsap.matchMedia();
    media.add('(prefers-reduced-motion: no-preference)', enablePikoReactions);
    media.add('(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)', () => {
      const icon = control.querySelector<SVGSVGElement>('[data-icon]')!;
      const antenna = antennaDodge(icon);
      const gaze = icon.querySelector('[data-gaze]');
      const lookX = gsap.quickTo(gaze, 'x', { duration: 0.26, ease: 'power3.out' });
      const lookY = gsap.quickTo(gaze, 'y', { duration: 0.26, ease: 'power3.out' });
      const shift = pixelateMascot(icon, 0.32).pause();
      let box = icon.getBoundingClientRect();
      const measure = () => { box = icon.getBoundingClientRect(); };
      const follow = (event: PointerEvent) => {
        if (event.pointerType === 'touch') return;
        const dx = event.clientX - box.left - box.width / 2;
        const dy = event.clientY - box.top - box.height / 2;
        if (Math.abs(dx) < 64 && Math.abs(dy) < 64) antenna.follow(event);
        else antenna.reset();
        const distance = Math.max(32, Math.hypot(dx, dy));
        lookX(5 * dx / distance);
        lookY(4 * dy / distance);
      };
      const enter = () => { shift.play(); };
      const leave = () => { shift.reverse(); };
      // The dialog can close under a stationary pointer without a new pointerenter.
      if (control.matches(':hover')) enter();
      window.addEventListener('pointermove', follow, { passive: true });
      window.addEventListener('resize', measure);
      document.addEventListener('pointerleave', antenna.reset);
      control.addEventListener('pointerenter', enter);
      control.addEventListener('pointerleave', leave);
      return () => {
        window.removeEventListener('pointermove', follow);
        window.removeEventListener('resize', measure);
        document.removeEventListener('pointerleave', antenna.reset);
        antenna.reset();
        control.removeEventListener('pointerenter', enter);
        control.removeEventListener('pointerleave', leave);
      };
    });
    return () => media.revert();
  }, [open]);

  return (
    <>
      <OpenChat value={launch}>{children}</OpenChat>
      <button ref={button} type="button" className={styles.launcher} aria-haspopup="dialog"
        aria-label="Ask Piko about Hafidz" aria-expanded={open}
        onClick={event => launch(event.currentTarget)}>
        <svg className={styles.bubble} viewBox="0 0 156 54" preserveAspectRatio="none" aria-hidden="true">
          <path fill="currentColor" stroke="var(--ink)" strokeWidth="2"
            d="M9 1H147V5H151V9H155V35H151V39H147V43H39V48H33V53H23V43H9V39H5V35H1V9H5V5H9Z" />
        </svg>
        <svg data-icon="" className={styles.mascot} viewBox="336 -3 74 88" fill="currentColor" aria-hidden="true">
          <g className={glyph === 'bug' ? styles.puzzled : undefined}>
            <Mascot reactive />
          </g>
          {glyph === 'bug' && <path fill="var(--violet)" d="M335 0h20v5h4v10h-5v5h-5v5h-7v-9h5v-5h5V6h-11v5h-6zm7 28h7v7h-7z" />}
          {glyph === 'check' && <path fill="var(--violet)" d="M327 12h7v6h6v-6h6V6h6V0h7v10h-6v6h-6v6h-6v6h-8v-6h-6z" />}
          <circle className={styles.signal} cx="396" cy="12" r="12" fill="none" stroke="var(--c-accent-on-dark)" strokeWidth="4" />
          <g className={styles.sparks} fill="var(--c-lime)">
            <path d="M331 21h8v8h-8zM408 58h7v7h-7z" />
            <path fill="var(--cream)" d="M349 5h6v6h-6zM329 64h6v6h-6z" />
          </g>
        </svg>
        <span>Ask Piko</span>
        <svg className={styles.dots} viewBox="0 0 16 14" fill="currentColor" aria-hidden="true">
          {[0, 6, 12].map(x => <rect key={x} x={x} y="6" width="4" height="4" />)}
        </svg>
      </button>
      {loaded && (
        <ChatContentContext value={content}>
          <Panel launcher={button} open={open} dismiss={() => {
            setOpen(false);
            const target = returnFocus.current;
            (target?.getClientRects().length ? target : button.current)?.focus({ preventScroll: true });
          }} />
        </ChatContentContext>
      )}
    </>
  );
}
