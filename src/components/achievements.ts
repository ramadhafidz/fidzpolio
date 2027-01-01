import { useEffect, useState } from 'react';

const secrets = [
  { key: 'channel', title: 'Curious Mind', hint: 'CH 00' },
  { key: 'heart', title: 'Heartbreaker', hint: 'About' },
  { key: 'night', title: 'Night Owl', hint: 'Midnight' },
  { key: 'lost', title: 'Lost Traveler', hint: '404' },
] as const;
export const badges = [
  ...secrets,
  { key: 'hunter', title: 'Pixel Hunter', hint: `Find all ${secrets.length}` },
] as const;

export type AchievementKey = typeof secrets[number]['key'];
const prefix = 'fidzpolio.achievements.';
const memory = new Set<AchievementKey>();
const changed = 'fidzpolio:achievement';
export const achievementKeys = secrets.map(secret => secret.key);

function earned(key: AchievementKey) {
  try {
    return memory.has(key) || localStorage.getItem(prefix + key) === '1';
  } catch {
    return memory.has(key);
  }
}

export function unlock(key: AchievementKey) {
  if (earned(key)) return;
  try {
    // Independent flags let two tabs discover different secrets at the same time.
    localStorage.setItem(prefix + key, '1');
  } catch {
    memory.add(key);
  }
  window.dispatchEvent(new Event(changed));
}

export function resetAchievements() {
  memory.clear();
  for (const { key } of secrets) {
    try {
      localStorage.removeItem(prefix + key);
    } catch {
      // Ignore storage restrictions.
    }
  }
  window.dispatchEvent(new Event(changed));
}

export function getAchievementSnapshot() {
  return [...collection()];
}

function collection() {
  const found = new Set<typeof badges[number]['key']>();
  for (const { key } of secrets) if (earned(key)) found.add(key);
  if (found.size === secrets.length) found.add('hunter');
  return found;
}

// Only the hidden terminal needs to re-render when another secret is found.
export function useAchievements() {
  const [found, setFound] = useState(collection);
  useEffect(() => {
    function refresh(event: Event) {
      if (event instanceof StorageEvent && event.key && !event.key.startsWith(prefix)) return;
      setFound(collection());
    }
    window.addEventListener(changed, refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener(changed, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);
  return found;
}

// The night visit counts independently of Piko's idle animation and motion preferences.
export function watchNight() {
  if (earned('night')) return;
  let timer: number;
  function check() {
    window.clearTimeout(timer);
    if (document.hidden) return;
    const now = new Date();
    if (now.getHours() < 4) {
      unlock('night');
      document.removeEventListener('visibilitychange', check);
      return;
    }
    const midnight = new Date(now);
    midnight.setHours(24, 0, 0, 0);
    timer = window.setTimeout(check, midnight.getTime() - now.getTime());
  }
  document.addEventListener('visibilitychange', check);
  check();
  return () => {
    window.clearTimeout(timer);
    document.removeEventListener('visibilitychange', check);
  };
}
