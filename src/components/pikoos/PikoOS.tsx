'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useRef, useState, useSyncExternalStore, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import type { Study } from '@/data/content';
import { cv } from '@/data/portfolio';
import { site } from '@/data/site';
import { Mascot } from '@/components/Mascot';
import { badges, useAchievements } from '@/components/achievements';
import { triggerPikoReaction } from '@/components/pikoReactions';
import { autocompleteTerminal, resolveTerminalCommand, type TerminalResult } from '@/components/terminal/commands';
import { SharedOutput } from '@/components/terminal/SharedOutput';
import { MatrixRain } from '@/components/terminal/TerminalWidgets';
import { APP_META, DOCK_APPS, PIKOOS_BADGES, PIXEL_ICONS, PROJECT_COLORS, WALLPAPER_ORDER, WALLPAPERS, type AppId, type WallpaperId } from './data';
import { SignalCatch } from './SignalCatch';
import { Wallpaper } from './Wallpaper';
import './pikoos.css';

type StudySummary = Pick<Study, 'slug' | 'title' | 'category' | 'status' | 'stack' | 'summary' | 'highlights' | 'repo'>;
type WinState = { x: number; y: number; w: number; h: number; minimized: boolean; maximized: boolean; z: number };
type TermLine = { id: number; cmd: string; body: ReactNode };

const subscribeNone = () => () => {};
const isCompact = () => window.innerWidth <= 720;

function PixelIcon({ name }: { name: keyof typeof PIXEL_ICONS }) {
  return (
    <svg viewBox="0 0 16 16" fill="currentColor" fillRule="evenodd" aria-hidden="true">
      <path d={PIXEL_ICONS[name]} />
    </svg>
  );
}

function PikoMark() {
  return (
    <svg viewBox="332 0 76 84" fill="currentColor" aria-hidden="true">
      <Mascot pixel />
    </svg>
  );
}

function defaultRect(id: AppId, sw: number, sh: number) {
  const meta = APP_META[id];
  const w = Math.min(meta.w, Math.max(280, sw - 28));
  const h = Math.min(meta.h, Math.max(190, sh - 28));
  const presets: Record<AppId, { x: number; y: number }> = {
    files: { x: Math.max(24, Math.round(sw * 0.045)), y: Math.max(22, Math.round(sh * 0.04)) },
    terminal: { x: Math.max(24, Math.round((sw - w) * 0.49)), y: Math.max(28, sh - h - 24) },
    note: { x: Math.max(24, sw - w - Math.round(sw * 0.04)), y: Math.max(24, Math.round(sh * 0.14)) },
    cv: { x: Math.max(24, Math.round((sw - w) * 0.42)), y: Math.max(22, Math.round((sh - h) * 0.30)) },
    game: { x: Math.max(24, Math.round((sw - w) * 0.72)), y: Math.max(28, Math.round((sh - h) * 0.50)) },
    wallpaper: { x: Math.max(24, sw - w - 56), y: Math.max(28, Math.round(sh * 0.18)) },
    badges: { x: Math.max(24, Math.round((sw - w) * 0.50)), y: Math.max(30, Math.round((sh - h) * 0.34)) },
  };
  const p = presets[id];
  return {
    x: Math.min(Math.max(12, p.x), Math.max(12, sw - w - 12)),
    y: Math.min(Math.max(12, p.y), Math.max(12, sh - h - 12)),
    w,
    h,
  };
}

function initialLayout(sw: number, sh: number): { wins: Partial<Record<AppId, WinState>>; focused: AppId | null; zTop: number } {
  if (sw <= 720) {
    const r = defaultRect('terminal', sw, sh);
    return { wins: { terminal: { ...r, minimized: false, maximized: false, z: 51 } }, focused: 'terminal', zTop: 51 };
  }
  return {
    wins: {
      files: { ...defaultRect('files', sw, sh), minimized: false, maximized: false, z: 51 },
      note: { ...defaultRect('note', sw, sh), minimized: false, maximized: false, z: 52 },
      terminal: { ...defaultRect('terminal', sw, sh), minimized: false, maximized: false, z: 53 },
    },
    focused: 'terminal',
    zTop: 53,
  };
}

function Clock() {
  const [stamp, setStamp] = useState({ date: '---', time: '--:-- WIB' });
  useEffect(() => {
    const timeFmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', hour: '2-digit', minute: '2-digit' });
    const dateFmt = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Jakarta', weekday: 'short', day: '2-digit', month: 'short' });
    let timer = 0;
    function refresh() {
      window.clearTimeout(timer);
      if (document.hidden) return;
      const now = new Date();
      setStamp({ date: dateFmt.format(now), time: `${timeFmt.format(now)} WIB` });
      timer = window.setTimeout(refresh, 60_000 - (Date.now() % 60_000));
    }
    refresh();
    document.addEventListener('visibilitychange', refresh);
    return () => {
      window.clearTimeout(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);

  return (
    <div className="piko-clock" aria-label="Indonesia date and time">
      <span className="piko-clock-dot" aria-hidden="true" />
      <span className="piko-clock-date">{stamp.date}</span>
      <span className="piko-clock-sep" aria-hidden="true">|</span>
      <span>{stamp.time}</span>
    </div>
  );
}

function TerminalApp({ studies, openApp, closeSelf, setWallpaper, replayBoot }: {
  studies: StudySummary[];
  openApp: (id: AppId) => void;
  closeSelf: () => void;
  setWallpaper: (id: WallpaperId) => void;
  replayBoot: () => void;
}) {
  const found = useAchievements();
  const [draft, setDraft] = useState('');
  const [cwd, setCwd] = useState('~');
  const [matrix, setMatrix] = useState(false);
  const [history, setHistory] = useState<string[]>(['neofetch']);
  const [cursor, setCursor] = useState<number>();
  const unfinished = useRef('');
  const nextId = useRef(1);
  const bootTime = useRef(0);
  const logRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    bootTime.current = Date.now();
  }, []);

  const renderNeofetch = () => (
    <div className="piko-term-profile">
      <PikoMark />
      <div className="piko-term-kv">
        <div><b>guest@pikoos</b></div>
        <div>OS: PikoOS 1.0 (Pixel Hunter)</div>
        <div>Host: {site.brand} static export</div>
        <div>Shell: piko-sh</div>
        <div>Badges: <span className="piko-term-gold">5/5 unlocked</span></div>
        <div>WM: notch-smart desktop</div>
      </div>
    </div>
  );

  const [lines, setLines] = useState<TermLine[]>(() => [{ id: 0, cmd: 'neofetch', body: renderNeofetch() }]);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = logRef.current.scrollHeight;
  }, [lines]);

  const stopMatrix = useCallback(() => {
    setMatrix(false);
    requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }));
  }, []);

  function renderResult(result: TerminalResult, historySnapshot: string[]): ReactNode {
    if (result.kind === 'builtin') {
      switch (result.name) {
        case 'neofetch':
          return renderNeofetch();
        case 'help':
          return (
            <>
              <div>neofetch · whoami · skills · ls · cat note.txt · achievements · open &lt;app&gt; · wallpaper &lt;night|crt|cream|dusk&gt; · date · clear · reboot · exit</div>
              <div className="piko-term-muted">Apps: terminal, files, cv, note, game, wallpaper, badges</div>
            </>
          );
        case 'whoami':
          return `${site.owner} — software developer from Indonesia building web apps, read-only AI tools, and custom Linux desktops.`;
        case 'skills':
          return <>Web · Laravel, PHP, TypeScript, React, Next.js<br />Tools · Go, Python, MCP<br />Systems · NixOS, Debian, Docker, Tailscale</>;
        case 'projects':
          return <div className="piko-term-grid">{studies.map(s => (
            <Link key={s.slug} href={`/work/${s.slug}/`} style={{ color: 'var(--c-lime)', textDecoration: 'underline' }}>{s.title} →</Link>
          ))}</div>;
        case 'achievements':
          return PIKOOS_BADGES.map(b => <div key={b.key} className={b.meta ? 'piko-term-gold' : undefined}>[✓] {b.title}</div>);
        case 'pikoos':
          return 'Already running PikoOS 1.0.';
        default:
          break;
      }
    }
    return <SharedOutput result={result} found={found} history={historySnapshot} />;
  }

  function run(raw: string) {
    const clean = raw.trim();
    if (!clean) return;
    setDraft('');
    setCursor(undefined);
    const nextHistory = [...history.slice(-29), clean];
    setHistory(nextHistory);

    const result = resolveTerminalCommand(clean, {
      env: 'pikoos',
      cwd,
      projects: studies,
      found,
      history: nextHistory,
      uptimeMs: Date.now() - (bootTime.current || Date.now()),
    });

    if (result.kind === 'clear') { setLines([]); return; }
    if (result.kind === 'exit') { closeSelf(); return; }
    if (result.kind === 'reboot') {
      replayBoot();
      setLines(prev => [...prev.slice(-29), { id: nextId.current++, cmd: clean, body: 'Rebooting PikoOS...' }]);
      return;
    }
    if (result.kind === 'cmatrix') {
      setLines(prev => [...prev.slice(-29), { id: nextId.current++, cmd: clean, body: <span className="piko-term-muted">Running cmatrix... press Esc or Stop to exit.</span> }]);
      setMatrix(true);
      return;
    }
    if (result.kind === 'sudo') {
      triggerPikoReaction('suspect', 2800);
    }
    if (result.kind === 'cwd') {
      setCwd(result.cwd);
      setLines(prev => [...prev.slice(-29), { id: nextId.current++, cmd: clean, body: <span className="piko-term-muted">{result.cwd}</span> }]);
      return;
    }
    if (result.kind === 'open') {
      openApp(result.app);
      setLines(prev => [...prev.slice(-29), { id: nextId.current++, cmd: clean, body: result.message }]);
      return;
    }
    if (result.kind === 'wallpaper') {
      if (result.arg in WALLPAPERS) {
        const next = result.arg as WallpaperId;
        setWallpaper(next);
        setLines(prev => [...prev.slice(-29), { id: nextId.current++, cmd: clean, body: <>Wallpaper set to <b>{WALLPAPERS[next].name}</b>.</> }]);
      } else {
        setLines(prev => [...prev.slice(-29), { id: nextId.current++, cmd: clean, body: `Available: ${WALLPAPER_ORDER.join(', ')}` }]);
      }
      return;
    }

    const body = renderResult(result, nextHistory);
    setLines(prev => [...prev.slice(-29), { id: nextId.current++, cmd: clean, body }]);
  }

  function onSubmit(event: FormEvent) {
    event.preventDefault();
    run(draft);
  }

  function onKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.ctrlKey && event.key.toLowerCase() === 'l') {
      event.preventDefault();
      setLines([]);
      return;
    }
    if (event.ctrlKey && event.key.toLowerCase() === 'c') {
      event.preventDefault();
      setDraft('');
      setCursor(undefined);
      return;
    }
    if (event.key === 'Tab' && draft.trim()) {
      event.preventDefault();
      const completed = autocompleteTerminal(draft, {
        env: 'pikoos',
        cwd,
        projects: studies,
        found,
        history,
        uptimeMs: Date.now() - (bootTime.current || Date.now()),
      });
      if (completed.next !== draft) {
        setDraft(completed.next);
        setCursor(undefined);
      } else if (completed.matches?.length) {
        setLines(prev => [...prev.slice(-29), { id: nextId.current++, cmd: draft, body: <span className="piko-term-muted">{completed.matches!.join('  ')}</span> }]);
      }
      return;
    }
    if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
    event.preventDefault();
    if (cursor === undefined) unfinished.current = draft;
    const next = Math.min(history.length, Math.max(0, (cursor ?? history.length) + (event.key === 'ArrowUp' ? -1 : 1)));
    setCursor(next);
    setDraft(history[next] ?? unfinished.current);
  }

  return (
    <div className="piko-term">
      <div className="piko-term-log" ref={logRef} role="log" aria-label="PikoOS terminal output">
        {lines.map(line => (
          <div key={line.id} className="piko-term-entry">
            <div className="piko-term-cmd">$ {line.cmd}</div>
            <div>{line.body}</div>
          </div>
        ))}
      </div>
      <form className="piko-term-form" onSubmit={onSubmit}>
        <label htmlFor="piko-cmd" aria-hidden="true">$</label>
        <input
          ref={inputRef}
          id="piko-cmd"
          type="text"
          value={draft}
          maxLength={64}
          placeholder="Type help (or open game)"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          enterKeyHint="go"
          aria-label="Terminal command"
          onChange={event => { setDraft(event.target.value); setCursor(undefined); }}
          onKeyDown={onKeyDown}
        />
        <button type="submit" disabled={!draft.trim()} aria-label="Run command"><span>Run</span><span aria-hidden="true">↵</span></button>
      </form>
      <div className="piko-term-chips" role="group" aria-label="Quick commands">
        {['neofetch', 'ls', 'achievements', 'open game', 'help'].map(cmd => (
          <button key={cmd} type="button" onClick={() => run(cmd)}>{cmd}</button>
        ))}
      </div>
      {matrix && <MatrixRain onStop={stopMatrix} />}
    </div>
  );
}

function ExplorerApp({ studies, openApp }: { studies: StudySummary[]; openApp: (id: AppId) => void }) {
  const [folder, setFolder] = useState<'projects' | 'documents' | 'system'>('projects');
  const [selected, setSelected] = useState<string>(studies[0]?.slug ?? '');

  const docs = [
    { id: 'cv', title: 'cv.md', sub: 'Curriculum vitae', color: '#f4efe6', icon: 'cv' as const, open: 'cv' as AppId, desc: 'Readable CV synced with the print document, plus a PDF download.' },
    { id: 'note', title: 'note.txt', sub: 'Personal note', color: '#fcd34d', icon: 'note' as const, open: 'note' as AppId, desc: 'A short thank-you note from Hafidz for unlocking all 5/5 hidden achievements.' },
  ];
  const sys = [
    { id: 'game', title: 'signal-catch.exe', sub: 'Mini game', color: '#a3e635', icon: 'game' as const, open: 'game' as AppId, desc: 'Catch lime signal bytes and gold trophies with Piko. Dodge corrupted violet bugs.' },
    { id: 'wallpaper', title: 'wallpaper.conf', sub: '4 presets', color: '#c4b5fd', icon: 'wallpaper' as const, open: 'wallpaper' as AppId, desc: 'Switch between Night Ledger, CRT Moss, Cream Grid, and Violet Dusk.' },
    { id: 'badges', title: 'badges.log', sub: '5/5 unlocked', color: '#fcd34d', icon: 'badges' as const, open: 'badges' as AppId, desc: 'Record of all five fidzpolio hidden achievements.' },
  ];

  const activeStudy = folder === 'projects' ? (studies.find(s => s.slug === selected) ?? studies[0]) : undefined;
  const activeUtil = folder === 'documents'
    ? (docs.find(d => d.id === selected) ?? docs[0])
    : folder === 'system' ? (sys.find(s => s.id === selected) ?? sys[0]) : undefined;
  const count = folder === 'projects' ? studies.length : folder === 'documents' ? docs.length : sys.length;

  return (
    <div className="piko-exp">
      <div className="piko-exp-side" role="tablist" aria-label="Folders">
        <div className="piko-exp-label">Places</div>
        {([['projects', 'files'], ['documents', 'cv'], ['system', 'wallpaper']] as const).map(([key, icon]) => (
          <button
            key={key}
            type="button"
            className="piko-exp-folder"
            role="tab"
            aria-selected={folder === key}
            onClick={() => {
              setFolder(key);
              setSelected(key === 'projects' ? (studies[0]?.slug ?? '') : key === 'documents' ? 'cv' : 'game');
            }}
          >
            <PixelIcon name={icon} />
            <span>{key}</span>
          </button>
        ))}
        <div className="piko-exp-meta">Pixel Hunter OS<br />{studies.length} projects · 5/5 badges</div>
      </div>
      <div className="piko-exp-main">
        <div className="piko-exp-crumb">
          <span>~/{folder}</span>
          <span>{count} items</span>
        </div>
        <div className="piko-exp-grid">
          {folder === 'projects' && studies.map(study => (
            <button
              key={study.slug}
              type="button"
              className="piko-exp-entry"
              aria-pressed={activeStudy?.slug === study.slug}
              onClick={() => setSelected(study.slug)}
            >
              <span style={{ color: PROJECT_COLORS[study.slug] ?? '#c4b5fd' }}><PixelIcon name="files" /></span>
              <strong>{study.title}</strong>
              <small>{study.category}</small>
            </button>
          ))}
          {(folder === 'documents' ? docs : folder === 'system' ? sys : []).map(item => (
            <button
              key={item.id}
              type="button"
              className="piko-exp-entry"
              aria-pressed={activeUtil?.id === item.id}
              onClick={() => setSelected(item.id)}
              onDoubleClick={() => openApp(item.open)}
            >
              <span style={{ color: item.color }}><PixelIcon name={item.icon} /></span>
              <strong>{item.title}</strong>
              <small>{item.sub}</small>
            </button>
          ))}
        </div>
        <div className="piko-exp-preview">
          {activeStudy ? (
            <>
              <div className="piko-exp-preview-head">
                <strong>{activeStudy.title}</strong>
                <span className="tag">{activeStudy.status}</span>
              </div>
              <p>{activeStudy.summary}</p>
              <div className="hi"><b>Stack:</b> {activeStudy.stack}</div>
              {activeStudy.highlights && (
                <>
                  <div className="hi"><b>Contribution:</b> {activeStudy.highlights.contribution}</div>
                  <div className="hi"><b>Outcome:</b> {activeStudy.highlights.outcome}</div>
                </>
              )}
              <div className="piko-exp-actions">
                <Link className="piko-btn" href={`/work/${activeStudy.slug}/`}>Case study →</Link>
                {activeStudy.repo && (
                  <a className="piko-btn ghost" href={activeStudy.repo} target="_blank" rel="noopener noreferrer">GitHub ↗</a>
                )}
              </div>
            </>
          ) : activeUtil ? (
            <>
              <div className="piko-exp-preview-head">
                <strong>{activeUtil.title}</strong>
                <span className="tag">{activeUtil.sub}</span>
              </div>
              <p>{activeUtil.desc}</p>
              <div className="piko-exp-actions">
                <button type="button" className="piko-btn" onClick={() => openApp(activeUtil.open)}>
                  Open {activeUtil.title}
                </button>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </div>
  );
}

function NoteApp() {
  const [lang, setLang] = useState<'en' | 'id'>('en');
  const copy = lang === 'en' ? {
    sub: 'Unlocked at 5/5 · Pixel Hunter',
    p1: 'Hey — you actually found all five secrets. Most people scroll past the word cycle, never poke Piko in About, and definitely never visit at midnight.',
    p2: 'I built this tiny desktop because I love turning ordinary tools into places with personality — the same impulse behind my NixOS setup, Quickshell notch, and fidzhome server.',
    p3: 'Thanks for exploring slowly. Try Signal Catch, swap the wallpaper, or drop a message anytime if you have a weird idea worth building.',
  } : {
    sub: 'Terbuka di 5/5 · Pixel Hunter',
    p1: 'Hei — kamu beneran nemuin kelima rahasianya. Kebanyakan orang cuma lewat aja tanpa nekan kata ideas, tanpa nyapa Piko di About, apalagi mampir lewat tengah malam.',
    p2: 'Desktop kecil ini kubuat karena aku suka bikin tools biasa terasa punya karakter — alasan yang sama di balik setup NixOS, notch Quickshell, dan server fidzhome.',
    p3: 'Makasih sudah menjelajah pelan-pelan. Coba main Signal Catch, ganti wallpaper, atau kirim pesan kapan aja kalau kamu punya ide aneh yang seru buat dibangun.',
  };

  return (
    <div className="piko-paper">
      <div className="piko-paper-tools">
        <span>~/docs/note.txt</span>
        <div className="piko-lang" role="group" aria-label="Note language">
          <button type="button" aria-pressed={lang === 'en'} onClick={() => setLang('en')}>EN</button>
          <button type="button" aria-pressed={lang === 'id'} onClick={() => setLang('id')}>ID</button>
        </div>
      </div>
      <div className="piko-note-head">
        <PikoMark />
        <div>
          <h2>You made it.</h2>
          <small>{copy.sub}</small>
        </div>
      </div>
      <p>{copy.p1}</p>
      <p>{copy.p2}</p>
      <p>{copy.p3}</p>
      <div className="piko-note-sign">
        <span>— {site.owner}</span>
        <span className="piko-stamp">Pixel Hunter 5/5</span>
      </div>
    </div>
  );
}

function WallpaperApp({ wallpaper, setWallpaper, scanlines, setScanlines }: {
  wallpaper: WallpaperId;
  setWallpaper: (id: WallpaperId) => void;
  scanlines: boolean;
  setScanlines: (next: boolean) => void;
}) {
  return (
    <div className="piko-wp-panel">
      <div className="piko-wp-grid">
        {WALLPAPER_ORDER.map(key => {
          const wp = WALLPAPERS[key];
          return (
            <button key={key} type="button" className="piko-wp-card" aria-pressed={wallpaper === key} onClick={() => setWallpaper(key)}>
              <div className="piko-wp-thumb" style={{ background: `linear-gradient(180deg, ${wp.bgTop}, ${wp.bgBot})` }}>
                <div style={{ position: 'absolute', inset: 0, background: `radial-gradient(circle at 76% 32%, ${wp.moon} 0 10px, transparent 11px)` }} />
                <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 20, background: wp.hill1, clipPath: 'polygon(0 60%,20% 25%,42% 55%,66% 18%,86% 45%,100% 30%,100% 100%,0 100%)' }} />
                <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 12, background: wp.hill2 }} />
              </div>
              <strong>{wp.name}</strong>
              <small>{wp.desc}</small>
            </button>
          );
        })}
      </div>
      <div className="piko-wp-toggle">
        <span>CRT Scanlines</span>
        <button
          type="button"
          className="piko-switch"
          role="switch"
          aria-checked={scanlines}
          aria-label="Toggle CRT scanlines"
          onClick={() => setScanlines(!scanlines)}
        />
      </div>
    </div>
  );
}

function LockedScreen({ found }: { found: ReturnType<typeof useAchievements> }) {
  return (
    <div className="pikoos-root" data-wallpaper="crt">
      <div className="piko-boot" role="region" aria-labelledby="piko-locked-title">
        <div className="piko-boot-box">
          <div className="piko-boot-brand">
            <PikoMark />
            <div>
              <h1 id="piko-locked-title">PikoOS 1.0</h1>
              <span>Locked · {found.size}/{badges.length} achievements found</span>
            </div>
          </div>
          <div className="piko-badges" style={{ padding: 0, background: 'none' }}>
            {PIKOOS_BADGES.map(b => {
              const earned = found.has(b.key);
              return (
                <div key={b.key} className={`piko-badge-row${b.meta ? ' meta' : ''}${!earned ? ' locked' : ''}`}>
                  <PixelIcon name={earned ? b.key : 'lock'} />
                  <div>
                    <strong>{b.title}</strong>
                    <small>{earned ? 'Unlocked' : `Hint — ${b.hint}`}</small>
                  </div>
                  <span>{earned ? <PixelIcon name="check" /> : null}</span>
                </div>
              );
            })}
          </div>
          <div className="piko-locked-actions">
            <Link className="piko-btn" href="/#playground">← Back to portfolio</Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export function PikoOS({ studies, cvHtml }: { studies: StudySummary[]; cvHtml: string }) {
  const router = useRouter();
  const mounted = useSyncExternalStore(subscribeNone, () => true, () => false);
  const found = useAchievements();
  const unlocked = found.has('hunter');

  const stageRef = useRef<HTMLElement>(null);
  const launcherRef = useRef<HTMLDivElement>(null);
  const launcherBtnRef = useRef<HTMLButtonElement>(null);
  const dragRef = useRef<{ id: AppId; sx: number; sy: number; ox: number; oy: number } | null>(null);
  const zTopRef = useRef(53);

  const [wallpaper, setWallpaper] = useState<WallpaperId>('night');
  const [scanlines, setScanlines] = useState(true);
  const [launcherOpen, setLauncherOpen] = useState(false);
  const [bootStep, setBootStep] = useState<number>(0);
  const [bootDone, setBootDone] = useState(false);
  const [layout, setLayout] = useState(() => initialLayout(1280, 760));

  useEffect(() => {
    if (!mounted) return;
    const id = window.requestAnimationFrame(() => {
      const sw = stageRef.current?.clientWidth || window.innerWidth;
      const sh = stageRef.current?.clientHeight || Math.max(400, window.innerHeight - 118);
      const next = initialLayout(sw, sh);
      zTopRef.current = next.zTop;
      setLayout(next);
    });
    return () => window.cancelAnimationFrame(id);
  }, [mounted]);

  const bootTimersRef = useRef<number[]>([]);
  const finishBoot = useCallback(() => {
    bootTimersRef.current.forEach(clearTimeout);
    bootTimersRef.current = [];
    setBootStep(4);
    setBootDone(true);
  }, []);

  const replayBoot = useCallback(() => {
    setLauncherOpen(false);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      finishBoot();
      return;
    }
    bootTimersRef.current.forEach(clearTimeout);
    setBootDone(false);
    setBootStep(0);
    bootTimersRef.current = [
      window.setTimeout(() => setBootStep(1), 80),
      window.setTimeout(() => setBootStep(2), 300),
      window.setTimeout(() => setBootStep(3), 560),
      window.setTimeout(() => setBootStep(4), 820),
      window.setTimeout(finishBoot, 1120),
    ];
  }, [finishBoot]);

  useEffect(() => {
    if (!mounted || !unlocked) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const skip = window.setTimeout(finishBoot, 0);
      return () => window.clearTimeout(skip);
    }
    const timers = [
      window.setTimeout(() => setBootStep(1), 80),
      window.setTimeout(() => setBootStep(2), 300),
      window.setTimeout(() => setBootStep(3), 560),
      window.setTimeout(() => setBootStep(4), 820),
      window.setTimeout(finishBoot, 1120),
    ];
    bootTimersRef.current = timers;
    return () => {
      timers.forEach(clearTimeout);
      bootTimersRef.current = [];
    };
  }, [mounted, unlocked, finishBoot]);

  useEffect(() => {
    const onKey = (event: globalThis.KeyboardEvent) => {
      if (!bootDone && unlocked) {
        finishBoot();
        return;
      }
      if (event.key === 'Escape' && launcherOpen) setLauncherOpen(false);
    };
    const onClickOutside = (event: MouseEvent) => {
      if (!launcherOpen) return;
      const target = event.target as Node;
      if (!launcherRef.current?.contains(target) && !launcherBtnRef.current?.contains(target)) {
        setLauncherOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    document.addEventListener('click', onClickOutside);
    return () => {
      window.removeEventListener('keydown', onKey);
      document.removeEventListener('click', onClickOutside);
    };
  }, [bootDone, finishBoot, launcherOpen, unlocked]);

  const focusApp = useCallback((id: AppId) => {
    zTopRef.current += 1;
    const z = zTopRef.current;
    setLayout(prev => {
      const existing = prev.wins[id];
      if (!existing) return prev;
      return {
        ...prev,
        focused: id,
        zTop: z,
        wins: { ...prev.wins, [id]: { ...existing, minimized: false, z } },
      };
    });
  }, []);

  const openApp = useCallback((id: AppId) => {
    setLauncherOpen(false);
    zTopRef.current += 1;
    const z = zTopRef.current;
    const sw = stageRef.current?.clientWidth || window.innerWidth;
    const sh = stageRef.current?.clientHeight || Math.max(400, window.innerHeight - 118);
    setLayout(prev => {
      const existing = prev.wins[id];
      if (existing) {
        return {
          ...prev,
          focused: id,
          zTop: z,
          wins: { ...prev.wins, [id]: { ...existing, minimized: false, z } },
        };
      }
      return {
        ...prev,
        focused: id,
        zTop: z,
        wins: { ...prev.wins, [id]: { ...defaultRect(id, sw, sh), minimized: false, maximized: false, z } },
      };
    });
  }, []);

  const minimizeApp = useCallback((id: AppId) => {
    setLayout(prev => {
      const existing = prev.wins[id];
      if (!existing) return prev;
      const wins = { ...prev.wins, [id]: { ...existing, minimized: true } };
      const next = prev.focused === id
        ? (Object.entries(wins) as [AppId, WinState][])
            .filter(([, w]) => w && !w.minimized)
            .sort((a, b) => b[1].z - a[1].z)[0]?.[0] ?? null
        : prev.focused;
      return { ...prev, wins, focused: next };
    });
  }, []);

  const closeApp = useCallback((id: AppId) => {
    setLayout(prev => {
      const wins = { ...prev.wins };
      delete wins[id];
      const next = prev.focused === id
        ? (Object.entries(wins) as [AppId, WinState][])
            .filter(([, w]) => w && !w.minimized)
            .sort((a, b) => b[1].z - a[1].z)[0]?.[0] ?? null
        : prev.focused;
      return { ...prev, wins, focused: next };
    });
  }, []);

  const toggleMaximize = useCallback((id: AppId) => {
    setLayout(prev => {
      const existing = prev.wins[id];
      if (!existing) return prev;
      return { ...prev, wins: { ...prev.wins, [id]: { ...existing, maximized: !existing.maximized } } };
    });
  }, []);

  const resetLayout = useCallback(() => {
    setLauncherOpen(false);
    const sw = stageRef.current?.clientWidth || window.innerWidth;
    const sh = stageRef.current?.clientHeight || Math.max(400, window.innerHeight - 118);
    const next = initialLayout(sw, sh);
    zTopRef.current = next.zTop;
    setLayout(next);
  }, []);

  if (!mounted) {
    return (
      <div className="pikoos-root" data-wallpaper="crt">
        <div className="piko-boot" aria-busy="true">
          <div className="piko-boot-box">
            <div className="piko-boot-brand">
              <PikoMark />
              <div>
                <h1>PikoOS 1.0</h1>
                <span>Checking Pixel Hunter credentials...</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!unlocked) return <LockedScreen found={found} />;

  const renderApp = (id: AppId) => {
    switch (id) {
      case 'terminal':
        return <TerminalApp studies={studies} openApp={openApp} closeSelf={() => closeApp('terminal')} setWallpaper={setWallpaper} replayBoot={replayBoot} />;
      case 'files':
        return <ExplorerApp studies={studies} openApp={openApp} />;
      case 'cv':
        return (
          <div className="piko-paper">
            <div className="piko-paper-tools">
              <span>~/docs/cv.md · print-synced</span>
              <a className="piko-dl-btn" href={cv} download>Download PDF ↓</a>
            </div>
            <div className="piko-cv-body" dangerouslySetInnerHTML={{ __html: cvHtml }} />
          </div>
        );
      case 'note':
        return <NoteApp />;
      case 'game':
        return <SignalCatch active={layout.focused === 'game' && !layout.wins.game?.minimized && bootDone} />;
      case 'wallpaper':
        return <WallpaperApp wallpaper={wallpaper} setWallpaper={setWallpaper} scanlines={scanlines} setScanlines={setScanlines} />;
      case 'badges':
        return (
          <div className="piko-badges">
            <div className="piko-badges-head"><span>PIXEL HUNTER COLLECTION</span><span>5 / 5</span></div>
            {PIKOOS_BADGES.map(b => (
              <div key={b.key} className={`piko-badge-row${b.meta ? ' meta' : ''}`}>
                <PixelIcon name={b.key} />
                <div><strong>{b.title}</strong><small>{b.desc}</small></div>
                <PixelIcon name="check" />
              </div>
            ))}
          </div>
        );
    }
  };

  const cycleWallpaper = () => {
    setWallpaper(WALLPAPER_ORDER[(WALLPAPER_ORDER.indexOf(wallpaper) + 1) % WALLPAPER_ORDER.length]);
  };

  const bootLines = [
    ['ok', '[ OK ]', 'Loading Ledger pixel compositor'],
    ['ok', '[ OK ]', `Mounting ~/projects (${studies.length} entries)`],
    ['gold', '[ ★  ]', 'Verifying 5/5 Pixel Hunter badges'],
    ['ok', '[ OK ]', 'Starting PikoOS 1.0 desktop'],
  ];
  const bootPct = [0, 24, 56, 84, 100][bootStep] ?? 100;

  return (
    <div className="pikoos-root" data-wallpaper={wallpaper} data-scanlines={scanlines ? 'on' : 'off'}>
      <Wallpaper id={wallpaper} />
      <div className="piko-scanlines" aria-hidden="true" />

      <header className="piko-topbar" aria-label="PikoOS status bar">
        <div className="piko-bar-group">
          <button
            ref={launcherBtnRef}
            type="button"
            className="piko-bar-btn brand-pill"
            aria-expanded={launcherOpen}
            aria-controls="piko-launcher"
            onClick={() => setLauncherOpen(prev => !prev)}
          >
            <PikoMark />
            <span>PikoOS</span>
          </button>
          <span className="piko-bar-active">{layout.focused ? APP_META[layout.focused].path : 'desktop'}</span>
        </div>

        <Clock />

        <div className="piko-bar-group right">
          <span className="piko-bar-status" aria-hidden="true"><span className="piko-bar-status-dot" />LIVE</span>
          <button type="button" className="piko-bar-btn trophy" title="Achievements (5/5)" onClick={() => openApp('badges')}>
            <PixelIcon name="badges" />
            <span>5/5</span>
          </button>
          <button type="button" className="piko-bar-btn" title="Switch wallpaper" aria-label="Switch wallpaper" onClick={cycleWallpaper}>
            <PixelIcon name="wallpaper" />
          </button>
        </div>
      </header>

      {launcherOpen && (
        <div id="piko-launcher" ref={launcherRef} className="piko-launcher" role="menu" aria-label="PikoOS menu">
          <div className="piko-launcher-head">
            <PikoMark />
            <div>
              <strong>PikoOS 1.0</strong>
              <span>Pixel Hunter Edition · 5/5</span>
            </div>
          </div>
          <div className="piko-launcher-list">
            {DOCK_APPS.map(id => (
              <button key={id} type="button" className="piko-launcher-item" onClick={() => openApp(id)}>
                <span><PixelIcon name={id} />{APP_META[id].label}</span>
                <small>{APP_META[id].path}</small>
              </button>
            ))}
            <div className="piko-launcher-sep" />
            <button type="button" className="piko-launcher-item" onClick={resetLayout}><span>Reset windows</span><small>tile</small></button>
            <button type="button" className="piko-launcher-item" onClick={replayBoot}><span>Replay boot</span><small>1.1s</small></button>
            <button type="button" className="piko-launcher-item" onClick={() => router.push('/#playground')}>
              <span><PixelIcon name="exit" />Exit to portfolio</span><small>fidzpolio</small>
            </button>
          </div>
          <div className="piko-launcher-foot">
            <span>{site.brand.toUpperCase()}</span>
            <span>SECRET DESKTOP</span>
          </div>
        </div>
      )}

      <main className="piko-stage" ref={stageRef} aria-label="PikoOS desktop">
        <div className="piko-wp-badge">WALLPAPER: <b>{WALLPAPERS[wallpaper].name}</b></div>

        {(Object.entries(layout.wins) as [AppId, WinState][]).map(([id, win]) => {
          const meta = APP_META[id];
          const focused = layout.focused === id;
          return (
            <section
              key={id}
              className={`piko-win${focused ? ' focused' : ''}${win.minimized ? ' minimized' : ''}${win.maximized ? ' maximized' : ''}`}
              role="dialog"
              aria-label={meta.title}
              style={{ left: win.x, top: win.y, width: win.w, height: win.h, zIndex: win.z }}
              onPointerDown={() => { if (!focused) focusApp(id); }}
            >
              <div
                className="piko-win-bar"
                onDoubleClick={event => {
                  if (isCompact() || (event.target as HTMLElement).closest('.piko-win-btn')) return;
                  toggleMaximize(id);
                }}
                onPointerDown={event => {
                  if (isCompact() || event.button !== 0 || win.maximized || (event.target as HTMLElement).closest('.piko-win-btn')) return;
                  dragRef.current = { id, sx: event.clientX, sy: event.clientY, ox: win.x, oy: win.y };
                  event.currentTarget.setPointerCapture(event.pointerId);
                }}
                onPointerMove={event => {
                  const drag = dragRef.current;
                  if (!drag || drag.id !== id || !stageRef.current) return;
                  const sw = stageRef.current.clientWidth;
                  const sh = stageRef.current.clientHeight;
                  const x = Math.min(Math.max(0, sw - 110), Math.max(-win.w + 110, drag.ox + event.clientX - drag.sx));
                  const y = Math.min(Math.max(0, sh - 40), Math.max(0, drag.oy + event.clientY - drag.sy));
                  setLayout(prev => {
                    const cur = prev.wins[id];
                    return cur ? { ...prev, wins: { ...prev.wins, [id]: { ...cur, x, y } } } : prev;
                  });
                }}
                onPointerUp={() => { dragRef.current = null; }}
                onPointerCancel={() => { dragRef.current = null; }}
              >
                <div className="piko-win-title">
                  <PixelIcon name={id} />
                  <span>{meta.title}</span>
                  <span className="path">{meta.path}</span>
                </div>
                <div className="piko-win-actions">
                  <button type="button" className="piko-win-btn min" aria-label={`Minimize ${meta.title}`} title="Minimize" onClick={e => { e.stopPropagation(); minimizeApp(id); }}>_</button>
                  <button type="button" className="piko-win-btn max" aria-label={`Maximize ${meta.title}`} title="Maximize" onClick={e => { e.stopPropagation(); toggleMaximize(id); }}>□</button>
                  <button type="button" className="piko-win-btn close" aria-label={`Close ${meta.title}`} title="Close" onClick={e => { e.stopPropagation(); closeApp(id); }}>×</button>
                </div>
              </div>
              <div className="piko-win-body">{renderApp(id)}</div>
            </section>
          );
        })}
      </main>

      <div className="piko-dock-wrap">
        <nav className="piko-dock" aria-label="App dock">
          {DOCK_APPS.map(id => {
            const meta = APP_META[id];
            const win = layout.wins[id];
            const active = layout.focused === id && Boolean(win) && !win?.minimized;
            return (
              <span key={id} style={{ display: 'contents' }}>
                {id === 'wallpaper' && <span className="piko-dock-sep" aria-hidden="true" />}
                <button
                  type="button"
                  className="piko-dock-item"
                  data-dock-app={id}
                  data-dock-util={meta.util ? 'true' : undefined}
                  data-open={Boolean(win)}
                  data-active={active}
                  data-minimized={Boolean(win?.minimized)}
                  style={{ '--app-color': meta.color } as React.CSSProperties}
                  aria-label={meta.label}
                  onClick={() => {
                    if (!win) openApp(id);
                    else if (active && !isCompact()) minimizeApp(id);
                    else focusApp(id);
                  }}
                >
                  <PixelIcon name={id} />
                  <span className="piko-dock-label">{meta.label}</span>
                  <span className="piko-dock-short">{meta.short}</span>
                </button>
              </span>
            );
          })}
        </nav>
      </div>

      {!bootDone && (
        <div className="piko-boot" role="dialog" aria-label="PikoOS starting" onClick={finishBoot}>
          <div className="piko-boot-box">
            <div className="piko-boot-brand">
              <PikoMark />
              <div>
                <h1>PikoOS 1.0</h1>
                <span>Secret retro desktop · unlocked via 5/5 badges</span>
              </div>
            </div>
            <div className="piko-boot-lines">
              {bootLines.slice(0, bootStep).map(([tone, badge, label]) => (
                <div key={label}><span className={tone}>{badge}</span> {label}</div>
              ))}
            </div>
            <div className="piko-boot-bar"><i style={{ width: `${bootPct}%` }} /></div>
            <div className="piko-boot-skip">Click or press any key to skip</div>
          </div>
        </div>
      )}
    </div>
  );
}
