import { badges } from '@/components/achievements';

export type AppId = 'terminal' | 'files' | 'cv' | 'note' | 'game' | 'wallpaper' | 'badges';
export type WallpaperId = 'night' | 'crt' | 'cream' | 'dusk';

export const PIXEL_ICONS = {
  terminal: 'M0 2h16v12H0zm2 2v8h12V4zm1 1h2v1h1v1h1v2H6v1H5v1H3V9h1V8h1V7H4V6H3zm4 4h4v1.5H7z',
  files: 'M1 2h6l2 2h6v10H1zm2 4v6h10V6z',
  cv: 'M3 1h7l3 3v11H3zm2 2v10h6V5H9V3zm1 4h4v1H6zm0 2h4v1H6zm0 2h3v1H6z',
  note: 'M2 2h4v2h4V2h4v2h2v5h-2v2h-2v2h-2v2H6v-2H4v-2H2V9H0V4h2z',
  game: 'M2 4h12v2h2v5h-2v2h-3v-2H5v2H2v-2H0V6h2zm3 2H4v1H3v2h1v1h1V9h1V7H5zm6 0v2h2V6zm-1 3v2h2V9z',
  wallpaper: 'M1 2h14v12H1zm2 2v8h10V4zm2 2h2v2H5zm4 2h2v1h1v2H4v-1h2V9h2v1h1z',
  badges: 'M3 1h10v2h3v5h-2v2h-3v1H9v2h4v2H3v-2h4v-2H5v-1H2V8H0V3h3zm0 4H2v2h1zm10 0v2h1V5z',
  channel: 'M0 2h16v11H9v1h3v2H4v-2h3v-1H0zm2 2v7h12V4zm2 1h2v1h2v3H6v1H4V8h2V7H4zm5 3h3v2H9z',
  heart: 'M2 2h4v2h4V2h4v2h2v5h-2v2h-2v2h-2v2H6v-2H4v-2H2V9H0V4h2z',
  night: 'M6 1h2v5h2v2h5v3h-2v2h-2v2H5v-2H3v-2H1V5h2V3h3zm6 0h2v2h2v2h-2v2h-2V5h-2V3h2z',
  lost: 'M3 1h2v2h2v2h2V3h2V1h2v2h-2v2h5v10H0V5h5V3H3zm-1 6v6h9V7zm11 0v2h1V7zM4 9h2v2H4zm3 0h2v2H7z',
  hunter: 'M3 1h10v2h3v5h-2v2h-3v1H9v2h4v2H3v-2h4v-2H5v-1H2V8H0V3h3zm0 4H2v2h1zm10 0v2h1V5z',
  lock: 'M5 0h6v2h2v4h2v10H1V6h2V2h2zm0 2v4h6V2zm2 7v4h2V9z',
  check: 'M1 7h2v2h2v2h2V9h2V7h2V5h2V3h3v3h-2v2h-2v2h-2v2H8v2H4v-2H2v-2H0V7z',
  exit: 'M2 2h7v2H4v8h5v2H2zm8 2h2v2h2v2h-2v2h-2v-1H6V7h4z',
} as const;

export const WALLPAPERS: Record<WallpaperId, {
  name: string;
  desc: string;
  bgTop: string;
  bgBot: string;
  grid: string;
  hill1: string;
  hill2: string;
  moon: string;
  spark: string;
  star: string;
}> = {
  night: {
    name: 'Night Ledger',
    desc: 'Ink sky, violet crosses, lime fireflies',
    bgTop: '#0d0c14',
    bgBot: '#21153b',
    grid: 'rgba(139, 92, 246, 0.24)',
    hill1: '#191429',
    hill2: '#110f1b',
    moon: '#fcd34d',
    spark: '#a3e635',
    star: '#f4efe6',
  },
  crt: {
    name: 'CRT Moss',
    desc: 'Phosphor terminal hills & scanlines',
    bgTop: '#091008',
    bgBot: '#1d3017',
    grid: 'rgba(163, 230, 53, 0.16)',
    hill1: '#122010',
    hill2: '#0b130a',
    moon: '#a3e635',
    spark: '#fcd34d',
    star: '#c7e8a4',
  },
  cream: {
    name: 'Cream Grid',
    desc: 'Editorial Swiss daylight mode',
    bgTop: '#f4efe6',
    bgBot: '#e8e0d2',
    grid: 'rgba(16, 16, 20, 0.13)',
    hill1: '#dcd1be',
    hill2: '#cbc0ac',
    moon: '#7c3aed',
    spark: '#65a30d',
    star: '#7c3aed',
  },
  dusk: {
    name: 'Violet Dusk',
    desc: 'Quickshell notch horizon & gold stars',
    bgTop: '#2e1065',
    bgBot: '#141319',
    grid: 'rgba(196, 181, 253, 0.22)',
    hill1: '#3b1d70',
    hill2: '#1d1236',
    moon: '#f4efe6',
    spark: '#fcd34d',
    star: '#c4b5fd',
  },
};

export const WALLPAPER_ORDER: WallpaperId[] = ['night', 'crt', 'cream', 'dusk'];

export const APP_META: Record<AppId, {
  title: string;
  path: string;
  label: string;
  short: string;
  color: string;
  w: number;
  h: number;
  util?: boolean;
}> = {
  terminal: { title: 'guest@pikoos', path: '~/', label: 'Terminal', short: 'Term', color: '#a3e635', w: 500, h: 350 },
  files: { title: 'Projects', path: '~/projects', label: 'Projects', short: 'Files', color: '#c4b5fd', w: 590, h: 492 },
  cv: { title: 'CV Document', path: '~/docs/cv.md', label: 'CV Document', short: 'CV', color: '#f4efe6', w: 560, h: 520 },
  note: { title: 'note.txt', path: '~/docs/note.txt', label: 'note.txt', short: 'Note', color: '#fcd34d', w: 416, h: 456 },
  game: { title: 'Signal Catch', path: '~/games/catch', label: 'Signal Catch', short: 'Game', color: '#a3e635', w: 430, h: 396 },
  wallpaper: { title: 'Wallpapers', path: '~/.config/bg', label: 'Wallpapers', short: 'BG', color: '#c4b5fd', w: 400, h: 408, util: true },
  badges: { title: 'Achievements', path: '~/.piko/5-5', label: 'Badges 5/5', short: '5/5', color: '#fcd34d', w: 430, h: 404, util: true },
};

export const DOCK_APPS: AppId[] = ['terminal', 'files', 'cv', 'note', 'game', 'wallpaper', 'badges'];

const BADGE_DESC = {
  channel: 'Unlocked Channel 00 from the hero word cycle',
  heart: 'Pressed Piko’s heart button in About',
  night: 'Visited between 00:00 and 04:00 local time',
  lost: 'Tuned into the Wrong Channel 404 TV',
  hunter: 'Found all 4 secrets — granted access to PikoOS',
} as const;

export const PIKOOS_BADGES = badges.map(badge => ({
  ...badge,
  desc: BADGE_DESC[badge.key],
  meta: badge.key === 'hunter',
}));

export const PROJECT_COLORS: Record<string, string> = {
  approveit: '#7c3aed',
  'nixos-pulse': '#a3e635',
  'luma-dots': '#c4b5fd',
  fidzhome: '#fcd34d',
};
