'use client';

import dynamic from 'next/dynamic';
import { useRef, useState } from 'react';
import { Mascot } from '../BrandLockup';
import styles from './Launcher.module.css';

const Panel = dynamic(() => import('./Panel'));

export function Chat() {
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  return (
    <>
      <button ref={button} type="button" className={styles.launcher} aria-haspopup="dialog"
        aria-label="Ask my AI about Hafidz" aria-expanded={open}
        onClick={() => { setLoaded(true); setOpen(true); }}>
        <svg viewBox="336 -3 74 88" fill="currentColor" aria-hidden="true"><Mascot pixel /></svg>
        Ask my AI
      </button>
      {loaded && <Panel open={open} dismiss={() => {
        setOpen(false);
        button.current?.focus({ preventScroll: true });
      }} />}
    </>
  );
}
