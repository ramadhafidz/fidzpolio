import { useState } from 'react';
import frame from './Preview.module.css';
import styles from './Server.module.css';

const serverViews = [
  {
    name: 'Backup drive',
    usage: '18 / 32 GiB',
    filled: 18,
    rows: [
      ['SSD health', 'Healthy'],
      ['Last backup', 'Today, 04:00'],
      ['Scheduled tasks', '3 active'],
    ],
  },
  {
    name: 'Docker volumes',
    usage: '12 / 32 GiB',
    filled: 12,
    rows: [
      ['Containers', 'Isolated'],
      ['Root filesystem', 'Read-only'],
      ['Network', 'Private'],
    ],
  },
  {
    name: 'Snapshot pool',
    usage: '22 / 32 GiB',
    filled: 22,
    rows: [
      ['Encryption', 'Enabled'],
      ['Retention', '30 days'],
      ['Restore check', 'Sample'],
    ],
  },
] as const;

export function ServerPreview({ title }: { title: string }) {
  const [viewIndex, setViewIndex] = useState(0);
  const view = serverViews[viewIndex];

  return (
    <div className={`${frame.stage} ${frame.limeDots}`}>
      <div className={styles.serverWindow}>
        <div className={styles.serverBar}>
          <strong>{title}</strong>
          <span className={styles.sample}>Sample data</span>
        </div>
        <div className={styles.serverHeadingRow}>
          <div className={styles.serverHeading}>Storage overview</div>
          <button type="button" className={frame.serverCycle}
            onClick={() => setViewIndex(v => (v + 1) % serverViews.length)}>
            Next drive <span aria-hidden="true">↻</span>
          </button>
        </div>
        <div className={styles.driveMeta} role="status">
          <span>{view.name}</span>
          <b>{view.usage}</b>
        </div>
        <div className={styles.meterBars} aria-hidden="true">
          {Array.from({ length: 32 }, (_, i) => (
            <i key={i} data-on={i < view.filled} />
          ))}
        </div>
        <div className={styles.serverRows}>
          {view.rows.map(([label, value]) => (
            <div className={styles.serverRow} key={label}>
              <span>{label}</span>
              <b>{value}</b>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
