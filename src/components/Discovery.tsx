'use client';

import { ActionIcon } from '@/components/ActionIcon';
import { unlock, watchNight } from './achievements';
import { PikoFavicon } from './PikoFavicon';
import { PikoConsole } from './PikoConsole';
import { createContext, useCallback, useContext, useEffect, useState, useSyncExternalStore, type MouseEvent, type ReactNode } from 'react';

export type IdeaGlyph = 'lightbulb' | 'bug' | 'terminal' | 'check';
type Screen = 'preview' | 'terminal' | null;
type Discovery = {
  glyph: IdeaGlyph | null;
  unlocked: boolean;
  screen: Screen;
  channel: string | null;
  selectChannel: (slug: string) => void;
  discover: (glyph: IdeaGlyph) => void;
  tune: (screen: Screen) => void;
};

const Context = createContext<Discovery | null>(null);
const key = 'fidzpolio.channel00';
const noop = () => () => {};

function restored() {
  try {
    return sessionStorage.getItem(key) === 'open';
  } catch {
    return false;
  }
}

export function DiscoveryProvider({ children }: { children: ReactNode }) {
  const [glyph, setGlyph] = useState<IdeaGlyph | null>(null);
  const [completed, setCompleted] = useState(false);
  const [screen, tune] = useState<Screen>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const linked = useSyncExternalStore(noop, () => new URLSearchParams(location.search).get('channel'), () => null);
  const channel = selected ?? linked;
  const saved = useSyncExternalStore(noop, restored, () => false);
  const unlocked = completed || saved;

  useEffect(watchNight, []);
  useEffect(() => {
    if (unlocked) unlock('channel');
  }, [unlocked]);

  useEffect(() => {
    function restoreChannel() {
      setSelected(new URLSearchParams(location.search).get('channel'));
      tune(null);
    }
    window.addEventListener('popstate', restoreChannel);
    return () => window.removeEventListener('popstate', restoreChannel);
  }, []);

  const discover = useCallback((next: IdeaGlyph) => {
    setGlyph(next);
    // The bulb is emitted only when the fixed sequence wraps back to “ideas”.
    if (next === 'lightbulb') {
      setCompleted(true);
      tune('terminal');
      try {
        sessionStorage.setItem(key, 'open');
      } catch {
        // The in-memory unlock also works with browser storage disabled.
      }
    } else if (next === 'terminal' || next === 'check') {
      tune(prev => (unlocked || prev === 'terminal' ? 'terminal' : 'preview'));
    }
  }, [unlocked]);

  function selectChannel(slug: string) {
    setSelected(slug);
    tune(null);
  }

  return (
    <Context value={{ glyph, unlocked, screen, channel, selectChannel, discover, tune }}>
      <PikoFavicon terminal={screen === 'terminal'} />
      <PikoConsole openChannel00={discover} />
      {children}
    </Context>
  );
}

export function useDiscovery() {
  return useContext(Context)!;
}

export function DiscoveryHint() {
  const { glyph, unlocked, tune } = useDiscovery();
  const count = glyph === 'bug' ? 1 : glyph === 'terminal' ? 2 : glyph === 'check' ? 3 : 0;

  function openTerminal(event: MouseEvent<HTMLAnchorElement>) {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    tune('terminal');
    // In the stacked layout the monitor can be a full viewport below the heading.
    const id = event.currentTarget.closest('.is-horizontal') ? 'playground' : 'play-monitor';
    if (location.hash !== '#' + id) history.pushState(null, '', '#' + id);
    document.getElementById(id)?.scrollIntoView();
    if (event.detail === 0) {
      // On a keyboard activation the terminal may be mounting again after Exit.
      requestAnimationFrame(() => document.getElementById('channel-command')?.focus({ preventScroll: true }));
    }
  }

  return (
    <div className="discovery mono" role="status">
      {unlocked ? <a href="#playground" onClick={openTerminal} aria-label="Channel 00 unlocked. Open the Playground terminal">
        <span aria-hidden="true">&gt;_</span> CH 00 <ActionIcon name="down" />
      </a> : count > 0 && <span className="discovery-meter">
        <span className="sr-only">{count} of 4 signals found. Activate the word again.</span>
        {[1, 2, 3, 4].map(n => <i key={n} data-lit={n <= count} />)}
      </span>}
    </div>
  );
}
