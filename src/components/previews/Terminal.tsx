import { useState } from 'react';
import frame from './Preview.module.css';
import styles from './Terminal.module.css';

const terminalChecks = [
  {
    id: 'ready',
    label: 'readiness',
    cmd: 'rebuild_readiness',
    verdict: 'GO',
    tone: 'ok',
    rows: [
      ['Memory', '12 GiB available'],
      ['Disk', '64 GiB free'],
      ['Failed services', '0'],
    ],
    flags: '--max-jobs 4  --cores 2',
  },
  {
    id: 'services',
    label: 'services',
    cmd: 'failed_services',
    verdict: 'OK',
    tone: 'ok',
    rows: [
      ['Active units', 'healthy'],
      ['Journal body', 'omitted'],
      ['Access mode', 'read-only'],
    ],
    flags: '--unit-names-only',
  },
  {
    id: 'flakes',
    label: 'flakes',
    cmd: 'flake_inputs',
    verdict: 'SYNC',
    tone: 'accent',
    rows: [
      ['Lock file', 'clean'],
      ['Inputs', 'pinned'],
      ['Eval mode', 'read-only'],
    ],
    flags: '--no-write-lock-file',
  },
] as const;

export function TerminalPreview({ title }: { title: string }) {
  const [active, setActive] = useState(0);
  const check = terminalChecks[active];

  return (
    <div className={`${frame.stage} ${frame.pulseStage}`}>
      <div className={frame.pulseWindow}>
        <div className={frame.pulseBar}>
          <span className={frame.winDots}><i /><i /><i /></span>
          <span className={frame.pulseTitle}>{title}</span>
          <span className={styles.sample}>Demo</span>
        </div>
        <div className={styles.pulseBody}>
          <div className={styles.pulseCmd}><span>›</span> {check.cmd}</div>
          <div className={styles.pulseRows} role="status">
            {check.rows.map(([key, value]) => (
              <div className={styles.pulseRow} key={key}>
                <span>{key}</span>
                <b>{value}</b>
              </div>
            ))}
          </div>
          <div className={styles.pulseRule} />
          <div className={styles.pulseVerdict}>
            <span className={check.tone === 'ok' ? styles.goLime : styles.goViolet}>{check.verdict}</span>
            <span>{check.flags}</span>
          </div>
          <div className={styles.pulseBottom}>
            <div className={styles.pulsePrompt} aria-hidden="true"><span>›</span><i className={styles.pulseCursor} /></div>
            <div className={styles.pulseChips} role="group" aria-label={title + ' checks'}>
              {terminalChecks.map((entry, index) => (
                <button key={entry.id} type="button" aria-pressed={active === index}
                  onClick={() => setActive(index)}>
                  {entry.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
