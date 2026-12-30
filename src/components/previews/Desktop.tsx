import { useRef, useState } from 'react';
import { LumaBackdrop } from './LumaBackdrop';
import frame from './Preview.module.css';
import styles from './Desktop.module.css';

const launcherItems = [
  { id: 'terminal', name: 'Terminal', color: 'lime' },
  { id: 'files', name: 'Files', color: 'gold' },
  { id: 'settings', name: 'Settings', color: 'lavender' },
] as const;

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

export function DesktopPreview({ title }: { title: string }) {
  const [picked, setPicked] = useState(0);
  const [open, setOpen] = useState(true);
  const toggle = useRef<HTMLButtonElement>(null);

  return (
    <div className={`${frame.stage} ${frame.lumaStage}`}>
      <LumaBackdrop />
      <button type="button" className={styles.lumaNotch} ref={toggle} aria-expanded={open}
        aria-label={`Toggle ${title} launcher`} onClick={() => setOpen(v => !v)}>
        <span className={styles.notchStar}>✦</span>
        <span>{title}</span>
        <svg viewBox="0 0 12 8" width="12" height="8" fill="currentColor" aria-hidden="true">
          <path d="M0 0h2v2h2v2h4V2h2V0h2v4h-2v2H8v2H4V6H2V4H0z" />
        </svg>
      </button>
      <div className={styles.lumaModal} inert={!open} onKeyDown={event => {
        if (event.key !== 'Escape') return;
        setOpen(false);
        toggle.current?.focus({ preventScroll: true });
      }}>
        <div className={styles.lumaSearch}>
          <span aria-hidden="true">⌕</span>
          <span>{launcherItems[picked].name}</span>
        </div>
        <div className={styles.lumaList} role="group"
          aria-label={title + ' apps'}>
          {launcherItems.map((item, index) => (
            <button key={item.id} type="button" className={styles.lumaItem}
              aria-pressed={picked === index} onClick={() => setPicked(index)}>
              <LauncherIcon id={item.id} color={item.color} />
              <span>{item.name}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
