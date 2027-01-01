import Link from 'next/link';
import { badges } from '@/components/achievements';
import { cv } from '@/data/portfolio';
import { site } from '@/data/site';
import { getContactLinks, type TerminalResult } from './commands';
import { PikoSay, SuspiciousPiko } from './TerminalWidgets';
import styles from './TerminalWidgets.module.css';

const DOT_PIKO = [
  '   ■',
  ' ▄▄▄▀',
  '█▪ ▪█',
  ' ▀▀▀',
].join('\n');

export function SharedOutput({
  result,
  found,
  history,
  onNavigate,
}: {
  result: TerminalResult;
  found: Set<string>;
  history: string[];
  onNavigate?: () => void;
}) {
  switch (result.kind) {
    case 'ls':
      if (result.long) {
        return (
          <div className={styles.lsLong}>
            {result.entries.map(entry => (
              <div key={entry.name} className={styles.lsLongRow}>
                <span className={styles.lsPerm}>{entry.perm}</span>
                <span>{entry.size}</span>
                <span className={entry.dir ? styles.lsDir : entry.hidden ? styles.lsHidden : undefined}>
                  {entry.name}
                </span>
              </div>
            ))}
          </div>
        );
      }
      return (
        <div className={styles.lsGrid}>
          {result.entries.map(entry => (
            <span
              key={entry.name}
              className={entry.dir ? styles.lsDir : entry.hidden ? styles.lsHidden : undefined}
            >
              {entry.name}
            </span>
          ))}
        </div>
      );

    case 'tree':
      return <pre className={styles.tree}>{result.lines.join('\n')}</pre>;

    case 'lines':
      return (
        <div className={result.muted ? styles.muted : undefined}>
          {result.lines.map((line, i) => <div key={i}>{line || '\u00a0'}</div>)}
        </div>
      );

    case 'pikosay':
      return <PikoSay message={result.message} />;

    case 'sudo':
      return <SuspiciousPiko message={result.message} />;

    case 'navigate':
      return (
        <div>
          {result.prefix}{' '}
          <Link href={result.href} onNavigate={onNavigate} style={{ color: 'var(--c-lime)', textDecoration: 'underline', textUnderlineOffset: '0.2em' }}>
            {result.label} →
          </Link>
        </div>
      );

    case 'builtin':
      switch (result.name) {
        case 'contact':
          return (
            <div className={styles.links}>
              <div>{site.owner} · {site.role}</div>
              {getContactLinks().map(item => (
                <a key={item.href} href={item.href} target="_blank" rel="noopener noreferrer">
                  {item.label} ↗
                </a>
              ))}
            </div>
          );

        case 'cv':
          return (
            <div className={styles.links}>
              <div>{site.owner} — {site.role} (Indonesia)</div>
              <Link href="/cv/" onNavigate={onNavigate}>Preview CV →</Link>
              <a href={cv} download>Download PDF ↓</a>
            </div>
          );

        case 'secrets': {
          const locked = badges.filter(b => !found.has(b.key) && b.key !== 'hunter');
          if (!locked.length) {
            return <div className={styles.gold}>All 4 secrets uncovered. Pixel Hunter unlocked — enjoy PikoOS.</div>;
          }
          return (
            <div>
              <div className={styles.muted}># {found.size}/{badges.length} badges found. Remaining whispers:</div>
              {locked.map(b => <div key={b.key}>· {b.hint}</div>)}
            </div>
          );
        }

        case 'piko-dot':
          return (
            <div className={styles.dotPiko}>
              <pre aria-hidden="true">{DOT_PIKO}</pre>
              <div>
                <div>hi, i’m piko.</div>
                <div className={styles.muted}>try `sudo` if you dare.</div>
              </div>
            </div>
          );

        case 'history':
          if (!history.length) return <div className={styles.muted}>(empty session history)</div>;
          return (
            <div className={styles.historyList}>
              {history.map((cmd, idx) => (
                <div key={`${idx}-${cmd}`}>
                  <span className={styles.historyIdx}>{String(idx + 1).padStart(2, ' ')}</span>
                  <span>{cmd}</span>
                </div>
              ))}
            </div>
          );

        default:
          return null;
      }

    case 'unknown':
      return <div>Unknown command: <b>{result.head}</b>. Try <b>help</b>.</div>;

    default:
      return null;
  }
}
