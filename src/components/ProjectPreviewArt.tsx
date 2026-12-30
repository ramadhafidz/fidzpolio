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
  { status: 'In review', badge: '2', cta: 'Approve document →' },
  { status: 'Approved', badge: '✓', cta: 'Reset demo ↺' },
];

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

const launcherItems = [
  { id: 'terminal', name: 'Terminal', color: 'lime' },
  { id: 'files', name: 'Files', color: 'gold' },
  { id: 'settings', name: 'Settings', color: 'lavender' },
] as const;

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

const zoomLevels = [85, 100, 115];

function LumaBackdrop() {
  return (
    <svg className={styles.lumaScene} viewBox="0 0 320 202" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {/* Sunset sky gradient bands */}
      <rect width="320" height="202" fill="#7c3aed" />
      <rect y="0" width="320" height="44" fill="#6d28d9" />
      <rect y="64" width="320" height="72" fill="#9f75f6" opacity=".48" />
      <rect y="136" width="320" height="66" fill="#8b5cf6" />

      {/* Cream pixel clouds */}
      <path fill="#f4efe6" d="
        M40 42h18v-6h16v6h22v5H12v-5h28z
        M259 26h26v6h25v5h-68v-5h17z
        M252 60h46v3h-46z
        M0 74h30v-6h14v-7h12v7h8v14H0z
      " />
      <rect x="0" y="76" width="31" height="6" fill="#7c3aed" />

      {/* Pixel sun glowing behind launcher */}
      <path fill="#fcd34d" d="
        M200 50h30v6h10v8h6v30h-6v8h-10v6h-30v-6h-10v-8h-6V64h6v-8h10z
      " />

      {/* Distant purple pixel ridges */}
      <path fill="#5b21b6" d="
        M0 98h14v12h12v8h18v6h40v12H0z
        M240 100h16v-8h18v-8h26v14h20v38H240z
      " />
      <path fill="#4c1d95" d="
        M0 118h36v8h48v-8h16v18H0z
        M220 120h28v-8h34v12h38v12H220z
      " />

      {/* Lake shimmering pixel reflections */}
      <rect y="136" width="320" height="4" fill="#6d28d9" opacity=".35" />
      <path fill="#fde68a" d="
        M183 139h65v2h-65z
        M198 145h33v2h-33z
        M192 151h44v4h-44z
        M208 161h16v2h-16z
        M196 168h38v2h-38z
      " />
      <path fill="#c4b5fd" opacity=".55" d="
        M16 149h8v5h-8z
        M28 143h3v2h-3z
        M297 159h4v1h-4z
      " />

      {/* Pixel pine silhouettes & dark shoreline */}
      <path fill="#101014" d="
        M0 102h3v-21h6v6h5v16h7v10h12v23H0z
        M314 102h6v34h-12v-14h-6v-10h12z
        M0 132h128v4H0z
        M244 132h76v4h-76z
        M0 170h18v2h10v6h20v8h78v6h44v-6h18v8h36v8H0z
        M256 170h64v32H214v-16h42z
        M56 170h2v-6h3v-7h3v-5h3v5h3v7h3v6h4v12H52v-12z
        M255 166h2v-5h3v-6h3v6h3v5h3v8h-17v-8z
        M16 172h4v-6h12v6h10v8H16z
      " />
      <rect y="190" width="320" height="12" fill="#101014" />
    </svg>
  );
}

function LauncherIcon({ id, color }: { id: 'terminal' | 'files' | 'settings'; color: string }) {
  return (
    <span className={`${styles.appIcon} ${styles['icon_' + color]}`} aria-hidden="true">
      {id === 'terminal' && (
        <svg viewBox="0 0 16 16" fill="currentColor"><path d="M3 4h2v2h2v2H5v2H3V8h2V6H3zm5 6h5v1.8H8z" /></svg>
      )}
      {id === 'files' && (
        <svg viewBox="0 0 16 16" fill="currentColor"><path d="M2 3h5v2h7v8H2zm2 4v4h8V7z" /></svg>
      )}
      {id === 'settings' && (
        <svg viewBox="0 0 16 16" fill="currentColor"><path d="M7 1h2v2h2l1-1 2 2-1 1v2h2v2h-2v2l1 1-2 2-1-1H9v2H7v-2H5l-1 1-2-2 1-1V9H1V7h2V5L2 4l2-2 1 1h2zm1 4a3 3 0 1 0 0 6 3 3 0 0 0 0-6z" /></svg>
      )}
    </span>
  );
}

// The pen sweeps back from the large loop before lifting for the last underline.
function Signature() {
  return (
    <svg className={styles.sigSvg} viewBox="60 68 760 454" preserveAspectRatio="xMinYMid meet"
      fill="none" stroke="currentColor" strokeWidth="18" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path pathLength="1" d="
        M80 258
        C103 161 141 88 211 88
        C245 88 295 137 282 190
        C267 251 210 337 170 397
        C160 412 164 414 175 400
        C227 334 291 244 324 244
        C342 244 367 275 360 319
        C355 351 329 385 317 415
        C312 427 318 428 323 416
        C343 368 382 304 392 304
        C404 304 374 363 362 388
        C356 401 360 403 367 390
        C381 364 395 320 402 320
        C411 320 393 374 400 374
        C407 374 418 313 425 313
        C433 313 414 371 421 371
        C428 371 439 310 446 310
        C454 310 433 372 440 372
        C447 372 458 315 463 312
        C467 310 456 339 451 348
        C443 363 439 357 442 335
        C451 264 508 214 569 212
        C608 211 661 275 652 321
        C637 397 485 459 350 498
        C333 503 336 505 351 501
        C428 480 611 448 771 436" />
      <path pathLength="1" d="M243 473 C388 442 608 414 800 398" />
    </svg>
  );
}

function WorkflowPreview({ title, interactive }: { title: string; interactive: boolean }) {
  const [approved, setApproved] = useState(false);
  const [zoomIndex, setZoomIndex] = useState(1);
  const current = approvalSteps[Number(approved)];
  const zoom = zoomLevels[zoomIndex];

  return (
    <div className={`${styles.stage} ${styles.violetDots}`}>
      <div className={styles.approveWindow}>
        <div className={styles.approveBar}>
          <span className={styles.approveMark}>✓</span>
          <strong>{title}</strong>
          <span className={styles.approveCrumb}>Inbox / Review document</span>
          <span className={styles.avatar}>JD</span>
        </div>
        <div className={styles.approveBody}>
          <div className={styles.pdfPane}>
            <div className={styles.pdfTop}>
              <span>proposal.pdf</span>
              <span className={styles.pdfZoom}>
                {interactive ? (
                  <>
                    <button type="button" aria-label="Zoom out preview" disabled={zoomIndex === 0}
                      onClick={() => setZoomIndex(v => Math.max(0, v - 1))}>−</button>
                    <span>{zoom}%</span>
                    <button type="button" aria-label="Zoom in preview" disabled={zoomIndex === zoomLevels.length - 1}
                      onClick={() => setZoomIndex(v => Math.min(zoomLevels.length - 1, v + 1))}>+</button>
                  </>
                ) : <span>− 100% +</span>}
              </span>
            </div>
            <div className={styles.pdfSheet}>
              <div className={styles.pdfContent} style={{ transform: `scale(${zoom / 100})` }}>
                <span className={styles.pdfLogo} aria-hidden="true" />
                <div className={styles.pdfHeading}>Project proposal</div>
                <div className={styles.pdfLines}><i /><i /><i /><i /></div>
                {(approved || !interactive) && <Signature />}
              </div>
            </div>
          </div>
          <div className={styles.approveSide}>
            <span className={styles.reqCode}>REQUEST / 012</span>
            <div className={styles.sideTitle}>Document<br />approval</div>
            <div className={styles.checkRow}>
              <span className={styles.circleOk}>✓</span>
              <span>Submitted</span>
            </div>
            <div className={styles.checkRow}>
              <span className={approved ? styles.circleOk : styles.circleWait}>{current.badge}</span>
              <span>{current.status}</span>
            </div>
            {interactive ? (
              <button type="button" className={`${styles.approveBtn} ${approved ? styles.approveBtnDone : ''}`}
                onClick={() => setApproved(value => !value)}>
                {current.cta}
              </button>
            ) : (
              <span className={styles.approveBtn}>{current.cta}</span>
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
    <div className={`${styles.stage} ${styles.pulseStage}`}>
      <div className={styles.pulseWindow}>
        <div className={styles.pulseBar}>
          <span className={styles.winDots}><i /><i /><i /></span>
          <span className={styles.pulseTitle}>{title} / MCP</span>
          <span className={styles.barSpacer} aria-hidden="true" />
        </div>
        <div className={styles.pulseBody}>
          <div className={styles.pulseCmd}><span>›</span> {check.cmd}</div>
          <div className={styles.pulseRows}>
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
            <div className={styles.pulsePrompt}><span>›</span><i className={styles.pulseCursor} /></div>
            {interactive && (
              <div className={styles.pulseChips} role="group" aria-label={title + ' checks'}>
                {terminalChecks.map((entry, index) => (
                  <button key={entry.id} type="button" aria-pressed={active === index}
                    onClick={() => setActive(index)}>
                    {entry.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function DesktopPreview({ title, interactive }: { title: string; interactive: boolean }) {
  const [picked, setPicked] = useState(0);
  const [open, setOpen] = useState(true);

  return (
    <div className={`${styles.stage} ${styles.lumaStage}`} data-open={open}>
      <LumaBackdrop />
      {interactive ? (
        <button type="button" className={styles.lumaNotch} aria-pressed={open}
          aria-label={`Toggle ${title} launcher`} onClick={() => setOpen(v => !v)}>
          <span className={styles.notchStar}>✦</span>
          <span>{title}</span>
          <span className={styles.notchWave} aria-hidden="true" />
          <span className={styles.notchTime}>18:42</span>
        </button>
      ) : (
        <div className={styles.lumaNotch}>
          <span className={styles.notchStar}>✦</span>
          <span>{title}</span>
          <span className={styles.notchWave} aria-hidden="true" />
          <span className={styles.notchTime}>18:42</span>
        </div>
      )}
      {open && (
        <div className={styles.lumaModal}>
          <div className={styles.lumaSearch}>
            <span aria-hidden="true">⌕</span>
            <span>{interactive ? `Open: ${launcherItems[picked].name}` : 'Search apps'}</span>
          </div>
          <div className={styles.lumaList} role={interactive ? 'group' : undefined}
            aria-label={interactive ? title + ' apps' : undefined}>
            {launcherItems.map((item, index) => (
              interactive ? (
                <button key={item.id} type="button" className={styles.lumaItem}
                  aria-pressed={picked === index} onClick={() => setPicked(index)}>
                  <LauncherIcon id={item.id} color={item.color} />
                  <span>{item.name}</span>
                </button>
              ) : (
                <div key={item.id} className={styles.lumaItem} data-on={picked === index}>
                  <LauncherIcon id={item.id} color={item.color} />
                  <span>{item.name}</span>
                </div>
              )
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function ServerPreview({ title, interactive }: { title: string; interactive: boolean }) {
  const [viewIndex, setViewIndex] = useState(0);
  const view = serverViews[viewIndex];

  return (
    <div className={`${styles.stage} ${styles.limeDots}`}>
      <div className={styles.serverWindow}>
        <div className={styles.serverBar}>
          <strong>{title}</strong>
          <span className={styles.onlinePill}><i /> ONLINE</span>
        </div>
        <div className={styles.serverHeadingRow}>
          <div className={styles.serverHeading}>Storage overview</div>
          {interactive && (
            <button type="button" className={styles.serverCycle}
              onClick={() => setViewIndex(v => (v + 1) % serverViews.length)}>
              Switch ↻
            </button>
          )}
        </div>
        <div className={styles.driveMeta}>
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

function CodeTreePreview({ title, interactive }: { title: string; interactive: boolean }) {
  const files = [
    ['README.md', 'Overview & setup'],
    ['src/', 'Core modules'],
    ['flake.nix', 'Reproducible env'],
  ];
  const [index, setIndex] = useState(0);

  return (
    <div className={`${styles.stage} ${styles.pulseStage}`}>
      <div className={styles.pulseWindow}>
        <div className={styles.pulseBar}>
          <span className={styles.winDots}><i /><i /><i /></span>
          <span className={styles.pulseTitle}>{title}</span>
          <span className={styles.barSpacer} aria-hidden="true" />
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
    <div className={`${styles.stage} ${styles.pulseStage}`} data-locked={locked}>
      <div className={styles.arWrap}>
        <span className={styles.pulseTitle}>{title} · reticle</span>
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
          <button type="button" className={styles.serverCycle} aria-pressed={locked}
            onClick={() => setLocked(v => !v)}>
            {locked ? 'Locked ✓' : 'Pulse marker ◈'}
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
