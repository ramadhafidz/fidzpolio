import type { Mood } from '@/data/chat';
import { Mascot } from '../BrandLockup';
import { MascotLetter } from '../ChapterMascot';
import styles from './Face.module.css';

export function Face({ mood }: { mood: Mood }) {
  return (
    <svg className={styles.face} data-mood={mood} viewBox="318 -10 108 108" fill="currentColor" aria-hidden="true">
      <Mascot pixel />
      {mood === 'wave' && <MascotLetter />}
      {mood === 'proud' && <path className={styles.spark} fill="var(--c-accent)" d="M330 6h7v9h9v7h-9v9h-7v-9h-9v-7h9zM404 53h6v7h7v6h-7v7h-6v-7h-7v-6h7z" />}
      {mood === 'confused' && <path className={styles.shrug} d="M317 60h10v6h9v7h-15v-6h-4zM406 66h9v-6h10v7h-4v6h-15z" />}
      {mood === 'sleepy' && <path fill="var(--c-accent)" d="M324 2h19v6h-5v5h-5v5h10v5h-19v-6h5v-5h5V7h-10z" />}
      {mood === 'thinking' && <g fill="var(--c-accent)">{[0, 1, 2].map(i => <rect key={i} x={320 + i * 13} y="10" width="8" height="8" />)}</g>}
    </svg>
  );
}
