import { ActionIcon } from '@/components/ActionIcon';
import Link from 'next/link';
import { useLayoutEffect, useRef, useState, type KeyboardEvent } from 'react';
import type { ProjectLink } from '@/data/content';
import { site } from '@/data/site';
import { Mascot } from './Mascot';
import styles from './SecretChannel.module.css';

const shortcuts = ['whoami', 'skills', 'projects', 'neofetch'];
const commands = [...shortcuts, 'help', 'clear', 'exit'];

function rememberMonitor() {
  // A native fragment jump can leave the history entry without App Router state.
  // Replace it even if the URL already points at the monitor so Back restores it.
  const hash = document.querySelector('.chapters.is-horizontal') ? '#playground' : '#play-monitor';
  history.replaceState(null, '', hash);
}

function Output({ command, projects }: { command: string; projects: ProjectLink[] }) {
  switch (command) {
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
        <div><strong>{site.owner}</strong><br />{site.role}<br />Indonesia · NixOS</div>
      </div>;
    case 'help':
      return <p>{commands.join(' · ')}</p>;
    default:
      return <p>Unknown command. Try <strong>help</strong>.</p>;
  }
}

type Props = { exit: () => void };

export function SecretChannel({ exit, projects }: Props & { projects: ProjectLink[] }) {
  const [draft, setDraft] = useState('');
  const [entries, setEntries] = useState([{ id: 0, command: 'neofetch' }]);
  const [cursor, setCursor] = useState<number>();
  const log = useRef<HTMLDivElement>(null);
  const unfinished = useRef('');

  useLayoutEffect(() => {
    const region = log.current;
    if (region) region.scrollTop = region.scrollHeight;
  }, [entries]);

  function run(value: string) {
    const command = value.trim().toLowerCase();
    if (!command) return;
    setDraft('');
    setCursor(undefined);
    if (command === 'exit') return exit();
    if (command === 'clear') return setEntries([]);
    setEntries(previous => [...previous.slice(-19), { id: (previous.at(-1)?.id ?? 0) + 1, command }]);
  }

  function recall(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing || !['ArrowUp', 'ArrowDown'].includes(event.key)) return;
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
          <div className={styles.title}>guest@fidzpolio <span>~/playground</span></div>
          <div className={styles.log} ref={log} data-terminal-log="" role="log" aria-label="Terminal output" tabIndex={0}>
            {entries.map(({ id, command }) => <div key={id}>
              <div className={styles.command}>$ {command}</div>
              <Output projects={projects} command={command} />
            </div>)}
          </div>
          <form onSubmit={event => { event.preventDefault(); run(draft); }}>
            <label htmlFor="channel-command" aria-hidden="true">$</label>
            <input id="channel-command" aria-label="Terminal command" value={draft} maxLength={64}
              placeholder="Type help" autoComplete="off" autoCapitalize="none" spellCheck={false} enterKeyHint="go"
              onChange={event => { setDraft(event.target.value); setCursor(undefined); }} onKeyDown={recall} />
            <button type="submit" disabled={!draft.trim()} aria-label="Run command">↵</button>
          </form>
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
