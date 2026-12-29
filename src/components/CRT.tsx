'use client';

import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import Image from 'next/image';
import { github } from '@/data/portfolio';
import { CRTArt } from './CRTArt';

const channels = [
  {
    name: 'Profile GIF', category: 'GitHub Actions',
    description: 'I use GitHub Actions to render a new CRT banner for my profile every day.',
    href: github, link: 'GitHub profile',
    icon: 'M1 2h18v13h-8v2h4v2H5v-2h4v-2H1zm2 2v9h14V4zm5 2h2v1h2v1h2v1h-2v1h-2v1H8z',
  },
  {
    name: 'ghiffarios', category: 'NixOS',
    description: 'I keep my NixOS workstation and user settings together with flakes and Home Manager.',
    href: github + '/ghiffarios', link: 'Repository',
    icon: 'M1 4h3v2h2v2h2v4H6v2H4v2H1v-3h2v-2h2V9H3V7H1zm9 9h9v3h-9z',
  },
  {
    name: 'niri-dots', category: 'Quickshell',
    description: 'I built a bar and an app launcher for niri, a window manager that scrolls sideways.',
    status: 'Private dotfiles',
    icon: 'M1 2h18v16H1zm2 2v2h14V4zm0 4v8h5V8zm7 0v8h7V8z',
  },
  {
    name: 'Raku', category: 'Unity + Vuforia',
    description: 'Our team of five used Unity and Vuforia to bring a mascot into augmented reality for a university project.',
    status: 'Team project',
    icon: 'M1 1h6v2H3v4H1zm12 0h6v6h-2V3h-4zM1 13h2v4h4v2H1zm16 0h2v6h-6v-2h4zM6 6h8v8H6z',
  },
];

export function CRT() {
  const [index, setIndex] = useState(0);
  const [play, setPlay] = useState(false);
  const [animate, setAnimate] = useState(false);
  const controls = useRef<HTMLDivElement>(null);
  const monitor = useRef<HTMLDivElement>(null);
  const screen = useRef<HTMLDivElement>(null);
  const channel = channels[index];

  useEffect(() => {
    if (!play || !screen.current) return;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) setPlay(false);
    });
    observer.observe(screen.current);
    return () => observer.disconnect();
  }, [play]);

  function tune(next: number, pointer: boolean) {
    if (next !== index) {
      setPlay(false);
      setAnimate(pointer);
      setIndex(next);
    }
    // Keep the heading below the fixed navigation if it fits alongside the preview.
    if (controls.current && monitor.current && screen.current && matchMedia('(max-width: 760px)').matches) {
      const controlsTop = controls.current.getBoundingClientRect().top;
      const margin = parseFloat(getComputedStyle(controls.current).scrollMarginTop);
      const titleTop = controls.current.parentElement!.getBoundingClientRect().top;
      const overflow = monitor.current.getBoundingClientRect().bottom - innerHeight;
      if (overflow > 0 && controlsTop > margin) {
        const target = screen.current.getBoundingClientRect().bottom - titleTop + margin <= innerHeight
          ? titleTop : controlsTop;
        if (target > margin) window.scrollBy({ top: target - margin, behavior: pointer ? 'auto' : 'instant' });
      }
    }
  }

  function navigate(event: KeyboardEvent<HTMLButtonElement>, i: number) {
    const count = channels.length;
    const keys: Record<string, number> = {
      ArrowRight: (i + 1) % count, ArrowLeft: (i + count - 1) % count,
      ArrowUp: (i + count - 2) % count, ArrowDown: (i + 2) % count, Home: 0, End: count - 1,
    };
    const next = keys[event.key];
    if (next === undefined) return;
    event.preventDefault();
    tune(next, false);
    controls.current?.querySelectorAll('button')[next].focus();
  }

  return (
    <div className="feature-grid">
      <div className="play-index">
        <h2 id="play-title">Built out of curiosity.</h2>
        <div className="channels" role="group" aria-label="Playground channels" ref={controls}>
          {channels.map((entry, i) => (
            <button key={entry.name} className="experiment" data-entry aria-pressed={index === i}
              aria-controls="channel-preview" onClick={event => tune(i, event.detail > 0)}
              onKeyDown={event => navigate(event, i)}>
              <svg viewBox="0 0 20 20" fill="currentColor" fillRule="evenodd" aria-hidden="true"><path d={entry.icon} /></svg>
              {entry.name}
            </button>
          ))}
        </div>
      </div>
      <div className="crt" ref={monitor}>
        <div className="crt-frame" ref={screen}>
          <div className="crt-screen" data-animate={animate} key={channel.name}>
            {play ? <Image src="/crt-profile.gif" alt="Animated GitHub profile banner" width={1536} height={1024} unoptimized />
              : <CRTArt channel={index} label={channel.category} />}
          </div>
          <div className="crt-controls mono">
            <span aria-hidden="true">CH 0{index + 1}</span>
            <span className="crt-grille" />
            {index === 0 ? <button type="button" onClick={() => setPlay(!play)}>
              {play ? '■ Stop preview' : '▶ Play profile GIF'}
            </button> : <span>Concept art</span>}
          </div>
        </div>
        <div id="channel-preview" aria-live="polite" aria-atomic="true">
          {channels.map((entry, i) => (
            <div key={entry.name} className="channel-copy" data-active={index === i}>
              <h3>{entry.name}</h3>
              {entry.href ? <a className="text-link" href={entry.href}>{entry.link} ↗</a>
                : <span className="mono">{entry.status}</span>}
              <p>{entry.description}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
