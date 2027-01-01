import { ActionIcon } from '@/components/ActionIcon';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import type { ProjectLink } from '@/data/content';
import { site } from '@/data/site';
import { Mascot } from './Mascot';
import { badges, useAchievements } from './achievements';
import { triggerPikoReaction } from './pikoReactions';
import { autocompleteTerminal, resolveTerminalCommand, type TerminalResult } from './terminal/commands';
import { SharedOutput } from './terminal/SharedOutput';
import { MatrixRain } from './terminal/TerminalWidgets';
import styles from './SecretChannel.module.css';

const shortcuts = ['whoami', 'skills', 'projects', 'neofetch'];
const commands = [...shortcuts, 'achievements', 'help', 'clear', 'exit'];

type Entry = {
  id: number;
  command: string;
  result: TerminalResult;
  historySnapshot: string[];
};

const icons = {
  channel: 'M0 2h16v11H9v1h3v2H4v-2h3v-1H0zm2 2v7h12V4zm2 1h2v1h2v3H6v1H4V8h2V7H4zm5 3h3v2H9z',
  heart: 'M2 2h4v2h4V2h4v2h2v5h-2v2h-2v2h-2v2H6v-2H4v-2H2V9H0V4h2z',
  night: 'M6 1h2v5h2v2h5v3h-2v2h-2v2H5v-2H3v-2H1V5h2V3h3zm6 0h2v2h2v2h-2v2h-2V5h-2V3h2z',
  lost: 'M3 1h2v2h2v2h2V3h2V1h2v2h-2v2h5v10H0V5h5V3H3zm-1 6v6h9V7zm11 0v2h1V7zM4 9h2v2H4zm3 0h2v2H7z',
  hunter: 'M3 1h10v2h3v5h-2v2h-3v1H9v2h4v2H3v-2h4v-2H5v-1H2V8H0V3h3zm0 4H2v2h1zm10 0v2h1V5z',
  lock: 'M5 0h6v2h2v4h2v10H1V6h2V2h2zm0 2v4h6V2zm2 7v4h2V9z',
};

type Collection = ReturnType<typeof useAchievements>;

function Achievements({ found }: { found: Collection }) {
  return (
    <ul className={styles.badges} aria-label="Achievements">
      {badges.map(({ key, title, hint }) => {
        const earned = found.has(key);
        const launch = key === 'hunter' && earned;
        return (
          <li key={key} data-earned={earned}>
            <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" fillRule="evenodd" aria-hidden="true">
              <path d={earned ? icons[key] : icons.lock} />
            </svg>
            {title}
            {launch ? <Link className={styles.boot} href="/pikoos/">Boot <ActionIcon name="right" /></Link>
              : earned ? <><span className="sr-only">, unlocked</span><ActionIcon name="check" /></>
                : <span><span className="sr-only">, locked. Hint — </span>{hint}</span>}
          </li>
        );
      })}
    </ul>
  );
}

function rememberMonitor() {
  // A native fragment jump can leave the history entry without App Router state.
  // Replace it even if the URL already points at the monitor so Back restores it.
  const hash = document.querySelector('.chapters.is-horizontal') ? '#playground' : '#play-monitor';
  history.replaceState(null, '', hash);
}

function Output({ entry, projects, found }: { entry: Entry; projects: ProjectLink[]; found: Collection }) {
  const { result, historySnapshot } = entry;
  if (result.kind === 'builtin') {
    switch (result.name) {
      case 'achievements':
        return <Achievements found={found} />;
      case 'whoami':
        return <p>I’m {site.owner}, a software developer from Indonesia. I build web apps for clients and Linux tools for my own machine.</p>;
      case 'skills':
        return <p>Web · Laravel, PHP, TypeScript, React, Next.js<br />Tools · Go, Python, MCP<br />Systems · NixOS, Debian, Docker</p>;
      case 'projects':
        return <div className={styles.projects}>{projects.map(study =>
          <Link key={study.slug} href={`/work/${study.slug}/`} onNavigate={rememberMonitor}>{study.title} <ActionIcon name="right" /></Link>
        )}</div>;
      case 'neofetch':
        return <div className={styles.profile}>
          <svg viewBox="328 -2 84 90" fill="currentColor" aria-hidden="true"><Mascot pixel /></svg>
          <div><strong>{site.owner}</strong><br />{site.role}<br />Indonesia</div>
        </div>;
      case 'pikoos':
        return found.has('hunter')
          ? <p>Launching <Link className={styles.boot} href="/pikoos/">PikoOS 1.0 <ActionIcon name="right" /></Link>…</p>
          : <p>Access denied — find all {badges.length} badges first ({found.size}/{badges.length}).</p>;
      case 'help':
        return <p>{(found.has('hunter') ? [...commands, 'pikoos'] : commands).join(' · ')}</p>;
      default:
        break;
    }
  }
  return <SharedOutput result={result} found={found} history={historySnapshot} onNavigate={rememberMonitor} />;
}

type Props = { exit: () => void };

export function SecretChannel({ exit, projects }: Props & { projects: ProjectLink[] }) {
  const router = useRouter();
  const found = useAchievements();
  const [draft, setDraft] = useState('');
  const [cwd, setCwd] = useState('~');
  const [matrix, setMatrix] = useState(false);
  const [entries, setEntries] = useState<Entry[]>([
    { id: 0, command: 'neofetch', result: { kind: 'builtin', name: 'neofetch' }, historySnapshot: ['neofetch'] },
  ]);
  const [cursor, setCursor] = useState<number>();
  const log = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const unfinished = useRef('');
  const bootTime = useRef(0);
  const nextId = useRef(1);

  useEffect(() => {
    bootTime.current = Date.now();
  }, []);

  useLayoutEffect(() => {
    const region = log.current;
    if (region) region.scrollTop = region.scrollHeight;
  }, [entries]);

  const stopMatrix = useCallback(() => {
    setMatrix(false);
    requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }));
  }, []);

  function run(value: string) {
    const clean = value.trim();
    if (!clean) return;
    setDraft('');
    setCursor(undefined);
    const historyList = [...entries.map(e => e.command), clean].slice(-30);
    const result = resolveTerminalCommand(clean, {
      env: 'channel00',
      cwd,
      projects,
      found,
      history: historyList,
      uptimeMs: Date.now() - (bootTime.current || Date.now()),
    });

    if (result.kind === 'exit') return exit();
    if (result.kind === 'clear') return setEntries([]);
    if (result.kind === 'cmatrix') {
      setEntries(previous => [...previous.slice(-19), { id: nextId.current++, command: clean, result: { kind: 'lines', lines: ['Running cmatrix... press Esc or Stop to exit.'], muted: true }, historySnapshot: historyList }]);
      setMatrix(true);
      return;
    }
    if (result.kind === 'sudo') {
      triggerPikoReaction('suspect', 2800);
    }
    if (result.kind === 'cwd') {
      setCwd(result.cwd);
      const line: TerminalResult = { kind: 'lines', lines: [result.cwd], muted: true };
      setEntries(previous => [...previous.slice(-19), { id: nextId.current++, command: clean, result: line, historySnapshot: historyList }]);
      return;
    }
    if (result.kind === 'navigate' && result.href === '/pikoos/') {
      setEntries(previous => [...previous.slice(-19), { id: nextId.current++, command: clean, result, historySnapshot: historyList }]);
      router.push(result.href);
      return;
    }
    if (result.kind === 'builtin' && result.name === 'pikoos' && found.has('hunter')) {
      setEntries(previous => [...previous.slice(-19), { id: nextId.current++, command: clean, result, historySnapshot: historyList }]);
      router.push('/pikoos/');
      return;
    }
    setEntries(previous => [...previous.slice(-19), { id: nextId.current++, command: clean, result, historySnapshot: historyList }]);
  }

  function recall(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.ctrlKey && event.key.toLowerCase() === 'l') {
      event.preventDefault();
      setEntries([]);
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
        env: 'channel00',
        cwd,
        projects,
        found,
        history: entries.map(e => e.command),
        uptimeMs: Date.now() - (bootTime.current || Date.now()),
      });
      if (completed.next !== draft) {
        setDraft(completed.next);
        setCursor(undefined);
      } else if (completed.matches?.length) {
        const line: TerminalResult = { kind: 'lines', lines: [completed.matches.join('  ')], muted: true };
        setEntries(previous => [...previous.slice(-19), { id: nextId.current++, command: draft, result: line, historySnapshot: entries.map(e => e.command) }]);
      }
      return;
    }
    if (!['ArrowUp', 'ArrowDown'].includes(event.key)) return;
    event.preventDefault();
    if (cursor === undefined) unfinished.current = draft;
    const position = (cursor ?? entries.length) + (event.key === 'ArrowUp' ? -1 : 1);
    const next = Math.min(entries.length, Math.max(0, position));
    setCursor(next);
    setDraft(entries[next]?.command ?? unfinished.current);
  }

  return (
    <>
      <div className="crt-frame">
        <div className={`crt-screen ${styles.terminal}`}>
          <div className={styles.title}>{cwd === '~' ? 'guest@fidzpolio' : `guest@fidzpolio ${cwd}`}
            <button type="button" onClick={() => run('achievements')}
              aria-label={`Achievements, ${found.size} of ${badges.length} unlocked`} title="Achievements">
              <svg viewBox="0 0 16 16" width="16" height="16" fill="currentColor" fillRule="evenodd" aria-hidden="true">
                <path d={icons.hunter} />
              </svg>
              {found.size}/{badges.length}
            </button>
          </div>
          <div className={styles.log} ref={log} data-terminal-log="" role="log" aria-label="Terminal output" tabIndex={0}>
            {entries.map(entry => <div key={entry.id}>
              <div className={styles.command}>$ {entry.command}</div>
              <Output entry={entry} projects={projects} found={found} />
            </div>)}
          </div>
          <form onSubmit={event => { event.preventDefault(); run(draft); }}>
            <label htmlFor="channel-command" aria-hidden="true">$</label>
            <input ref={inputRef} id="channel-command" aria-label="Terminal command" value={draft} maxLength={64}
              placeholder="Type help" autoComplete="off" autoCapitalize="none" spellCheck={false} enterKeyHint="go"
              onChange={event => { setDraft(event.target.value); setCursor(undefined); }} onKeyDown={recall} />
            <button type="submit" disabled={!draft.trim()} aria-label="Run command"><span>Run</span><span aria-hidden="true">↵</span></button>
          </form>
          {matrix && <MatrixRain onStop={stopMatrix} />}
        </div>
        <div className="crt-controls mono">
          <span>CH 00</span>
          <button type="button" onClick={exit}><ActionIcon name="left" /> Exit terminal</button>
        </div>
      </div>
      <div className={styles.shortcuts} role="group" aria-label="Run a command">
        {shortcuts.map(command => <button key={command} type="button" onClick={() => run(command)}>{command}</button>)}
      </div>
    </>
  );
}

export function SignalPreview({ fixed, exit }: Props & { fixed: boolean }) {
  return (
    <>
      <div className="crt-frame">
        <div className={`crt-screen ${styles.preview}`}>
          <span>~/playground $ check-signal</span>
          <svg viewBox="0 0 48 24" aria-hidden="true" fill="currentColor">
            <path d={fixed ? 'M8 10h5v4h5v4h4v-4h4v-4h4V6h4V2h6v6h-4v4h-4v4h-4v4h-4v4H16v-4h-4v-4H8z' : 'M4 0h6v4h5v4h5v8h-5v4h-5v4H4v-5h5v-5h5v-4H9V5H4zm19 19h20v5H23z'} />
          </svg>
          <strong>{fixed ? 'Patch applied' : 'Signal detected'} · {fixed ? 3 : 2}/4</strong>
        </div>
        <div className="crt-controls mono">
          <span>CH ??</span>
          <button type="button" onClick={exit}><ActionIcon name="left" /> Back to channels</button>
        </div>
      </div>
      <div className="channel-copy">
        <h3>Hidden signal</h3><a className="text-link" href="#main">Back to Intro <ActionIcon name="up" /></a>
        <p>Keep switching the purple word in the intro to unlock a secret channel.</p>
      </div>
    </>
  );
}
