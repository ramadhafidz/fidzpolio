'use client';

import { useState } from 'react';
import type { ProjectPreview } from '@/data/content';
import styles from './ProjectPreviewArt.module.css';

type Props = {
  preset: ProjectPreview;
  title: string;
  interactive?: boolean;
  compact?: boolean;
};

const approvalSteps = [
  { label: 'Submitted', status: 'In review', cta: 'Approve document →' },
  { label: 'Reviewed', status: 'Ready to sign', cta: 'Sign & approve ✓' },
  { label: 'Approved', status: 'Signed & archived', cta: 'Reset demo ↺' },
];

const terminalChecks = [
  {
    id: 'ready',
    tab: 'readiness',
    verdict: 'GO',
    tone: 'ok',
    rows: [
      ['Memory', '12 GiB free'],
      ['Disk', '64 GiB free'],
      ['Failed units', '0'],
    ],
    cmd: '--max-jobs 4 --cores 2',
  },
  {
    id: 'units',
    tab: 'services',
    verdict: 'OK',
    tone: 'ok',
    rows: [
      ['Active units', 'healthy'],
      ['Journal body', 'omitted'],
      ['Write access', 'read-only'],
    ],
    cmd: 'scope: unit names only',
  },
  {
    id: 'flake',
    tab: 'flakes',
    verdict: 'SYNC',
    tone: 'accent',
    rows: [
      ['Lock file', 'clean'],
      ['Inputs', 'pinned'],
      ['Eval mode', 'read-only'],
    ],
    cmd: 'check before rebuild',
  },
] as const;

const launcherApps = ['Terminal', 'Browser', 'Settings'];

const serverNodes = [
  { id: 'docker', label: 'Docker', state: 'UP', note: 'Isolated subnets · read-only root' },
  { id: 'backup', label: 'Backup', state: 'SYNC', note: 'Encrypted snapshots · sample' },
  { id: 'tailscale', label: 'Tailscale', state: 'PRIV', note: 'Private mesh · no open ports' },
];

function WorkflowPreview({ title, interactive }: { title: string; interactive: boolean }) {
  const [step, setStep] = useState(0);
  const current = approvalSteps[step];
  const approved = step === 2;

  return (
    <div className={`${styles.stage} ${styles.violetDots}`} data-state={approved ? 'done' : 'active'}>
      <div className={styles.windowLight}>
        <div className={styles.chromeLight}>
          <span className={styles.badgeViolet}>✓</span>
          <strong>{title}</strong>
          <span className={styles.monoDim}>Review / 012</span>
        </div>
        <div className={styles.workflowBody}>
          <div className={styles.doc}>
            <span className={styles.docMark} />
            <span className={styles.docTitle}>proposal.pdf</span>
            <span className={styles.docLines}><i /><i /><i /></span>
            <span className={`${styles.signature} ${approved ? styles.signed : ''}`} />
          </div>
          <div className={styles.workflowSide}>
            <span className={styles.monoTiny}>STATUS · {current.status}</span>
            <div className={styles.stepRow}>
              {approvalSteps.map((entry, index) => (
                <span key={entry.label} className={index <= step ? styles.stepOn : styles.stepOff}>
                  {index < step || approved ? '✓' : index + 1} {entry.label}
                </span>
              ))}
            </div>
            {interactive ? (
              <button type="button" className={`${styles.workflowBtn} ${approved ? styles.workflowDone : ''}`}
                onClick={() => setStep(value => (value + 1) % approvalSteps.length)}>
                {current.cta}
              </button>
            ) : (
              <span className={styles.workflowBtn}>{current.cta}</span>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function TerminalPreview({ title, interactive }: { title: string; interactive: boolean }) {
  const [active, setActive] = useState(0);
  const check = terminalChecks[active];

  return (
    <div className={`${styles.stage} ${styles.inkStage}`}>
      <div className={styles.windowDark}>
        <div className={styles.chromeDark}>
          <span className={styles.dots}><i /><i /><i /></span>
          <span>{title} / MCP</span>
        </div>
        {interactive && (
          <div className={styles.tabRow} role="group" aria-label={title + ' checks'}>
            {terminalChecks.map((entry, index) => (
              <button key={entry.id} type="button" aria-pressed={active === index}
                onClick={() => setActive(index)}>
                {entry.tab}
              </button>
            ))}
          </div>
        )}
        <div className={styles.termBody}>
          <div className={styles.termCmd}>&gt; {check.tab}</div>
          {check.rows.map(([key, value]) => (
            <div className={styles.termRow} key={key}>
              <span>{key}</span>
              <b>{value}</b>
            </div>
          ))}
          <div className={styles.termFooter}>
            <span className={check.tone === 'ok' ? styles.verdictLime : styles.verdictViolet}>{check.verdict}</span>
            <span>{check.cmd}</span>
            <i className={styles.cursor} />
          </div>
        </div>
      </div>
    </div>
  );
}

function DesktopPreview({ title, interactive }: { title: string; interactive: boolean }) {
  const [open, setOpen] = useState(false);
  const [picked, setPicked] = useState(0);

  return (
    <div className={`${styles.stage} ${styles.desktopStage}`} data-open={open}>
      <div className={styles.notchWrap}>
        <div className={styles.notch}>
          <span className={styles.notchBrand}>✦ {title}</span>
          <span className={styles.notchClock}>18:42</span>
        </div>
        {open && interactive && (
          <div className={styles.notchMenu} role="group" aria-label={title + ' launcher'}>
            {launcherApps.map((app, index) => (
              <button key={app} type="button" aria-pressed={picked === index}
                onClick={() => setPicked(index)}>
                {app}
              </button>
            ))}
          </div>
        )}
      </div>
      <div className={styles.landscape} aria-hidden="true">
        <span className={styles.hillBack} />
        <span className={styles.hillFront} />
      </div>
      <div className={styles.desktopFooter}>
        {interactive ? (
          <button type="button" className={styles.keycap} aria-pressed={open}
            onClick={() => setOpen(value => !value)}>
            {open ? `Open: ${launcherApps[picked]} ×` : 'Meta + Space ↵'}
          </button>
        ) : (
          <span className={styles.keycap}>Meta + Space</span>
        )}
      </div>
    </div>
  );
}

function ServerPreview({ title, interactive }: { title: string; interactive: boolean }) {
  const [selected, setSelected] = useState(0);
  const node = serverNodes[selected];

  return (
    <div className={`${styles.stage} ${styles.limeStage}`}>
      <div className={styles.windowDark}>
        <div className={styles.chromeDark}>
          <span className={styles.statusDot} />
          <span>{title} · sample</span>
        </div>
        <div className={styles.serverGrid}>
          {serverNodes.map((entry, index) => (
            interactive ? (
              <button key={entry.id} type="button" className={styles.serverCard}
                aria-pressed={selected === index} onClick={() => setSelected(index)}>
                <span>{entry.label}</span>
                <b>{entry.state}</b>
              </button>
            ) : (
              <div key={entry.id} className={styles.serverCard} data-on={selected === index}>
                <span>{entry.label}</span>
                <b>{entry.state}</b>
              </div>
            )
          ))}
        </div>
        <div className={styles.serverNote}>
          <span>{node.label}:</span> {node.note}
        </div>
      </div>
    </div>
  );
}

function CodeTreePreview({ title, interactive }: { title: string; interactive: boolean }) {
  const files = [
    ['README.md', 'Overview & setup'],
    ['src/', 'Core modules'],
    ['flake.nix', 'Reproducible env'],
  ];
  const [index, setIndex] = useState(0);

  return (
    <div className={`${styles.stage} ${styles.inkStage}`}>
      <div className={styles.windowDark}>
        <div className={styles.chromeDark}>
          <span className={styles.badgeLime}>/</span>
          <span>{title}</span>
        </div>
        <div className={styles.treeBody}>
          {files.map(([name, desc], i) => (
            interactive ? (
              <button key={name} type="button" className={styles.treeRow}
                aria-pressed={index === i} onClick={() => setIndex(i)}>
                <span>{i === files.length - 1 ? '└─ ' : '├─ '}{name}</span>
                <small>{desc}</small>
              </button>
            ) : (
              <div key={name} className={styles.treeRow} data-on={index === i}>
                <span>{i === files.length - 1 ? '└─ ' : '├─ '}{name}</span>
                <small>{desc}</small>
              </div>
            )
          ))}
        </div>
      </div>
    </div>
  );
}

function ArMarkerPreview({ title, interactive }: { title: string; interactive: boolean }) {
  const [locked, setLocked] = useState(false);

  return (
    <div className={`${styles.stage} ${styles.inkStage}`} data-locked={locked}>
      <div className={styles.arWrap}>
        <span className={styles.monoTiny}>{title} · reticle</span>
        <svg viewBox="0 0 120 76" className={styles.arSvg} fill="currentColor" aria-hidden="true">
          <path d="M22 20v-8h8m60 0h8v8m0 36v8h-8m-60 0h-8v-8" fill="none" stroke="currentColor" strokeWidth="2" />
          <path d="M36 56l24-10 24 10-24 10Z" fill="var(--c-accent-on-dark)" />
          <g className={styles.arCube}>
            <path d="M60 16l17 8v17l-17 8-17-8V24Z" fill="var(--ink)" stroke="var(--c-lime)" strokeWidth="2" />
            <path d="M60 16l17 8-17 8-17-8Z" fill="var(--c-lime)" />
            <path d="M49 31h4v5h-4zm7 3h4v5h-4z" fill="var(--c-lime)" />
          </g>
        </svg>
        {interactive && (
          <button type="button" className={styles.keycap} aria-pressed={locked}
            onClick={() => setLocked(value => !value)}>
            {locked ? 'Target locked ✓' : 'Pulse marker ◈'}
          </button>
        )}
      </div>
    </div>
  );
}

export function ProjectPreviewArt({ preset, title, interactive = false, compact = false }: Props) {
  const content = preset === 'workflow' ? <WorkflowPreview title={title} interactive={interactive} />
    : preset === 'terminal' ? <TerminalPreview title={title} interactive={interactive} />
    : preset === 'desktop' ? <DesktopPreview title={title} interactive={interactive} />
    : preset === 'server' ? <ServerPreview title={title} interactive={interactive} />
    : preset === 'ar-marker' ? <ArMarkerPreview title={title} interactive={interactive} />
    : <CodeTreePreview title={title} interactive={interactive} />;

  return (
    <span className={`art ${styles.root}`} data-interactive={interactive} data-compact={compact}
      aria-hidden={interactive ? undefined : true}>
      {content}
    </span>
  );
}
