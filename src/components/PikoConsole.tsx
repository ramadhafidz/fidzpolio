'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { achievementKeys, getAchievementSnapshot, resetAchievements, unlock, type AchievementKey } from './achievements';
import type { IdeaGlyph } from './Discovery';

type Mood = 'sleepy' | 'asleep' | 'wake' | 'wide' | 'yawn' | 'suspect';
const MOODS: readonly Mood[] = ['sleepy', 'asleep', 'wake', 'wide', 'yawn', 'suspect'];

const CHANNEL_KEY = 'fidzpolio.channel00';
const INTRO_KEY = 'fidzpolio.piko-intro';
const PHOTOBOMB_KEY = 'fidzpolio.channel00.photobomb';
const SCORE_KEY = 'fidzpolio.pikoos.catch.best';
const TV_MUTE_KEY = 'fidzpolio.tvMuted';

export type PikoConsoleApi = {
  help: () => string;
  status: () => {
    achievements: string[];
    channel00: boolean;
    mood: string;
    signalCatchBest: number;
    tvMuted: boolean;
    introSeen: boolean;
    photobombSeen: boolean;
  };
  unlock: (key: AchievementKey) => boolean;
  unlockAll: () => string[];
  reset: (options?: { reload?: boolean }) => void;
  channel00: () => void;
  pikoos: () => void;
  mood: (expression?: Mood | 'reset' | 'idle' | 'clear' | null) => string;
  replayIntro: () => void;
  replayPhotobomb: () => void;
  score: (value: number) => boolean;
  tvMute: (muted?: boolean) => boolean;
};

declare global {
  interface Window {
    piko?: PikoConsoleApi;
  }
}

function readStorage(store: 'local' | 'session', key: string) {
  try {
    return (store === 'local' ? localStorage : sessionStorage).getItem(key);
  } catch {
    return null;
  }
}

function writeStorage(store: 'local' | 'session', key: string, value: string | null) {
  try {
    const target = store === 'local' ? localStorage : sessionStorage;
    if (value === null) target.removeItem(key);
    else target.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

export function PikoConsole({ openChannel00 }: { openChannel00: (glyph: IdeaGlyph) => void }) {
  const router = useRouter();
  useEffect(() => {
    const log = (message: string) => {
      console.info('%c[piko]%c ' + message, 'color:#a3e635;background:#101014;padding:1px 5px;font-weight:bold', 'color:inherit');
    };

    const api: PikoConsoleApi = {
      help() {
        const text = [
          'Piko Console Commands (fidzpolio)',
          '  piko.status()            Show current state',
          `  piko.unlock(key)         ${achievementKeys.join(' | ')}`,
          '  piko.unlockAll()         Unlock all 5/5 achievements (incl. Pixel Hunter)',
          '  piko.channel00()         Unlock & open Channel 00 terminal immediately',
          '  piko.pikoos()            Unlock 5/5 and jump to /pikoos/',
          `  piko.mood(expr)          ${MOODS.join(' | ')} | reset`,
          '  piko.replayIntro()       Clear intro flag and reload /',
          '  piko.replayPhotobomb()   Clear About photobomb flag and reload /#about',
          '  piko.score(n)            Set Signal Catch best score',
          '  piko.tvMute(bool?)       Set or toggle 404 TV mute state',
          '  piko.reset({ reload? })  Clear all saved client flags & badges',
        ].join('\n');
        console.info('%c' + text, 'color:#c4b5fd;background:#101014;padding:8px 10px;line-height:1.5;font-family:monospace');
        return text;
      },
      status() {
        return {
          achievements: getAchievementSnapshot(),
          channel00: readStorage('session', CHANNEL_KEY) === 'open',
          mood: document.body.dataset.piko ?? 'idle',
          signalCatchBest: Number(readStorage('local', SCORE_KEY) || 0) || 0,
          tvMuted: readStorage('local', TV_MUTE_KEY) === 'true',
          introSeen: Boolean(readStorage('session', INTRO_KEY)),
          photobombSeen: Boolean(readStorage('session', PHOTOBOMB_KEY)),
        };
      },
      unlock(key) {
        if (!achievementKeys.includes(key)) {
          log(`Unknown badge "${String(key)}". Valid: ${achievementKeys.join(', ')}`);
          return false;
        }
        unlock(key);
        log(`Unlocked "${key}" (${getAchievementSnapshot().length}/5).`);
        return true;
      },
      unlockAll() {
        for (const key of achievementKeys) unlock(key);
        const list = getAchievementSnapshot();
        log(`All ${list.length}/5 unlocked! Run piko.pikoos() or visit /pikoos/.`);
        return list;
      },
      channel00() {
        openChannel00('lightbulb');
        log('Channel 00 unlocked & tuned to Terminal 00.');
      },
      pikoos() {
        for (const key of achievementKeys) unlock(key);
        writeStorage('session', CHANNEL_KEY, 'open');
        log('Booting PikoOS (/pikoos/)…');
        router.push('/pikoos/');
      },
      mood(expression) {
        if (!expression || expression === 'reset' || expression === 'idle' || expression === 'clear') {
          delete document.body.dataset.piko;
          log('Mood reset to idle.');
          return 'idle';
        }
        if (!MOODS.includes(expression)) {
          log(`Unknown mood "${String(expression)}". Valid: ${MOODS.join(', ')}, reset`);
          return document.body.dataset.piko ?? 'idle';
        }
        document.body.dataset.piko = expression;
        log(`Mood set to "${expression}".`);
        return expression;
      },
      replayIntro() {
        writeStorage('session', INTRO_KEY, null);
        log('Replaying Piko intro on /…');
        if (window.location.pathname === '/') window.location.reload();
        else window.location.assign(new URL('/', window.location.origin).href);
      },
      replayPhotobomb() {
        writeStorage('session', CHANNEL_KEY, 'open');
        writeStorage('session', PHOTOBOMB_KEY, null);
        log('Replaying About photobomb on /#about…');
        if (window.location.pathname === '/' && window.location.hash === '#about') {
          window.location.reload();
        } else {
          window.location.assign(new URL('/#about', window.location.origin).href);
        }
      },
      score(value) {
        if (typeof value !== 'number' || !Number.isFinite(value) || value < 0) {
          log('Provide a non-negative number, e.g. piko.score(9999).');
          return false;
        }
        const rounded = Math.floor(value);
        writeStorage('local', SCORE_KEY, String(rounded));
        log(`Signal Catch best set to ${rounded}. Reopen the game if it is already mounted.`);
        return true;
      },
      tvMute(muted) {
        const current = readStorage('local', TV_MUTE_KEY) === 'true';
        const next = typeof muted === 'boolean' ? muted : !current;
        writeStorage('local', TV_MUTE_KEY, String(next));
        log(`404 TV mute set to ${next}.`);
        return next;
      },
      reset(options) {
        resetAchievements();
        writeStorage('session', CHANNEL_KEY, null);
        writeStorage('session', INTRO_KEY, null);
        writeStorage('session', PHOTOBOMB_KEY, null);
        writeStorage('local', SCORE_KEY, null);
        writeStorage('local', TV_MUTE_KEY, null);
        delete document.body.dataset.piko;
        log('Cleared all client flags, achievements, and high score.');
        if (options?.reload) window.location.reload();
      },
    };

    window.piko = api;
    console.info(
      '%c fidzpolio %c Curious dev? Type %cpiko.help()%c in this console.',
      'background:#7c3aed;color:#f4efe6;font-weight:bold;padding:2px 6px',
      'color:inherit;padding:2px 0',
      'background:#101014;color:#a3e635;padding:2px 5px;font-family:monospace',
      'color:inherit',
    );

    return () => {
      if (window.piko === api) delete window.piko;
    };
  }, [openChannel00, router]);

  return null;
}
