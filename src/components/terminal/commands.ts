import { badges } from '@/components/achievements';
import { email, github, linkedin } from '@/data/portfolio';
import type { AppId } from '@/components/pikoos/data';
import { site } from '@/data/site';

export type TerminalEnv = 'channel00' | 'pikoos';

export type TerminalProject = {
  slug: string;
  title: string;
  summary?: string;
};

export type TerminalContext = {
  env: TerminalEnv;
  cwd: string;
  projects: TerminalProject[];
  found: Set<string>;
  history: string[];
  uptimeMs: number;
};

export type DirEntry = {
  name: string;
  dir?: boolean;
  hidden?: boolean;
  size: string;
  perm: string;
};

export type TerminalResult =
  | { kind: 'clear' }
  | { kind: 'exit' }
  | { kind: 'cmatrix' }
  | { kind: 'reboot' }
  | { kind: 'pikosay'; message: string }
  | { kind: 'sudo'; message: string }
  | { kind: 'navigate'; href: string; label: string; prefix: string }
  | { kind: 'open'; app: AppId; message: string }
  | { kind: 'wallpaper'; arg: string }
  | { kind: 'cwd'; cwd: string; message?: string }
  | { kind: 'builtin'; name: 'whoami' | 'skills' | 'projects' | 'neofetch' | 'achievements' | 'help' | 'pikoos' | 'contact' | 'cv' | 'piko-dot' | 'secrets' }
  | { kind: 'history'; commands: string[] }
  | { kind: 'ls'; entries: DirEntry[]; long: boolean }
  | { kind: 'tree'; lines: string[] }
  | { kind: 'lines'; lines: string[]; muted?: boolean }
  | { kind: 'unknown'; head: string };

const QUOTES = [
  'Ship small, verify visually, never push broken main.',
  'Static exports sleep soundly at 3 AM.',
  'Coffee in, clean diffs out.',
  'Real hackers press Tab twice.',
  'Four secrets, one tiny desktop.',
  'Have you tried reading the dots? ls -a.',
];

const VIM_JOKES = 'You’re trapped in vim. Just kidding — try :q! (or :wq).';

const BUILTIN_COMPLETIONS = [
  'help', 'whoami', 'skills', 'projects', 'neofetch', 'achievements',
  'clear', 'exit', 'ls', 'll', 'tree', 'cat', 'cd', 'echo',
  'history', 'date', 'uptime', 'cmatrix', 'pikosay', 'sudo',
];

const APPS: Record<string, AppId> = {
  files: 'files', projects: 'files', cv: 'cv', note: 'note', game: 'game',
  catch: 'game', wallpaper: 'wallpaper', badges: 'badges', terminal: 'terminal',
};

const PIKOOS_COMPLETIONS = ['open', 'wallpaper', 'reboot'];

export function formatWibDate(now = new Date()) {
  return `${new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta',
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(now)} WIB`;
}

export function formatUptime(ms: number) {
  const totalSec = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(totalSec / 3600);
  const m = Math.floor((totalSec % 3600) / 60);
  const s = totalSec % 60;
  const span = h > 0 ? `${h}h ${m}m` : m > 0 ? `${m}m ${s}s` : `${s}s`;
  return `up ${span}, 1 visitor, load average: 0.04, 0.02, 0.01`;
}

function listDir(dir: string, { env, projects }: TerminalContext, showAll: boolean): DirEntry[] {
  // Each project is a readable case study, not a subdirectory.
  let all: DirEntry[];
  if (dir === '~/projects') {
    all = projects.map(p => ({ name: p.slug, size: '1.2K', perm: '-rw-r--r--' }));
  } else if (dir === '~/docs' && env === 'pikoos') {
    all = [
      { name: 'cv.md', size: '4.1K', perm: '-rw-r--r--' },
      ...(env === 'pikoos' ? [{ name: 'note.txt', size: '1.4K', perm: '-rw-r--r--' }] : []),
    ];
  } else if (dir === '~') {
    all = [
      { name: 'projects/', dir: true, size: '4.0K', perm: 'drwxr-xr-x' },
      ...(env === 'pikoos' ? [{ name: 'docs/', dir: true, size: '4.0K', perm: 'drwxr-xr-x' }] : []),
      { name: 'about.txt', size: '0.6K', perm: '-rw-r--r--' },
      { name: 'README.md', size: '0.5K', perm: '-rw-r--r--' },
      { name: 'cv.md', size: '4.1K', perm: '-rw-r--r--' },
      { name: 'contact.txt', size: '0.3K', perm: '-rw-r--r--' },
      { name: 'skills.txt', size: '0.2K', perm: '-rw-r--r--' },
      ...(env === 'pikoos'
        ? [
          { name: 'note.txt', size: '1.4K', perm: '-rw-r--r--' },
          { name: 'signal-catch.exe', size: '8.0K', perm: '-rwxr-xr-x' },
          { name: 'wallpaper.conf', size: '0.4K', perm: '-rw-r--r--' },
          { name: 'badges.log', size: '0.5K', perm: '-rw-r--r--' },
        ]
        : []),
      { name: '.piko', hidden: true, size: '0.3K', perm: '-rw-r--r--' },
      { name: '.env', hidden: true, size: '0.1K', perm: '-rw-------' },
      { name: '.secrets', hidden: true, size: '0.4K', perm: '-rw-------' },
      { name: '.bash_history', hidden: true, size: '0.2K', perm: '-rw-------' },
    ];
  } else {
    return [];
  }
  return showAll ? all : all.filter(entry => !entry.hidden);
}

// The virtual root and /home/guest both refer to ~. Resolve each segment
// against the listing so a typo cannot silently fall back to the home folder.
function resolvePath(input: string, ctx: TerminalContext) {
  const path = input.toLowerCase().replace(/^\/home\/guest(?=\/|$)/, '~');
  const absolute = path.startsWith('/') || path === '~' || path.startsWith('~/');
  let current = absolute ? '~' : ctx.cwd;
  let file: DirEntry | undefined;
  for (const part of path.replace(/^~(?=\/|$)/, '').split('/')) {
    if (!part) continue;
    if (file) return;
    if (part === '.') continue;
    if (part === '..') {
      current = current === '~' ? '~' : current.slice(0, current.lastIndexOf('/'));
      continue;
    }
    const entry = listDir(current, ctx, true).find(e => e.name.replace(/\/$/, '').toLowerCase() === part);
    if (!entry) return;
    current += '/' + part;
    if (!entry.dir) file = entry;
  }
  if (file && path.endsWith('/')) return;
  return { path: current, file };
}

function cwdToFullPath(cwd: string) {
  return cwd.replace(/^~/, '/home/guest');
}

function expandVars(text: string, ctx: TerminalContext) {
  const host = ctx.env === 'pikoos' ? 'pikoos' : site.brand;
  return text
    .replaceAll('$USER', 'guest')
    .replaceAll('$SHELL', 'piko-sh')
    .replaceAll('$HOME', '/home/guest')
    .replaceAll('$PWD', cwdToFullPath(ctx.cwd))
    .replaceAll('$HOSTNAME', host)
    .replaceAll('$LANG', 'en_US.UTF-8');
}

function buildTree(root: string, ctx: TerminalContext, showAll: boolean) {
  const lines = [root === ctx.cwd ? '.' : root];
  let directories = 0;
  let files = 0;

  function visit(dir: string, indent: string) {
    const entries = listDir(dir, ctx, showAll);
    entries.forEach((entry, index) => {
      const last = index === entries.length - 1;
      lines.push(indent + (last ? '└── ' : '├── ') + entry.name);
      if (entry.dir) {
        directories++;
        visit(dir + '/' + entry.name.slice(0, -1), indent + (last ? '    ' : '│   '));
      } else {
        files++;
      }
    });
  }

  visit(root, '');
  lines.push(`${directories} ${directories === 1 ? 'directory' : 'directories'}, ${files} ${files === 1 ? 'file' : 'files'}`);
  return lines;
}

export function randomPikoQuote(seed?: number) {
  const idx = seed === undefined ? Math.floor(Math.random() * QUOTES.length) : Math.abs(seed) % QUOTES.length;
  return QUOTES[idx];
}

export function resolveTerminalCommand(raw: string, ctx: TerminalContext): TerminalResult {
  const trimmed = raw.trim();
  const tokens = trimmed.split(/\s+/);
  const head = (tokens[0] ?? '').toLowerCase();
  const restTokens = tokens.slice(1);
  const argRaw = trimmed.slice(tokens[0]?.length ?? 0).trim();
  const arg = argRaw.toLowerCase();
  const host = ctx.env === 'pikoos' ? 'pikoos' : site.brand;
  const hunter = ctx.found.has('hunter');

  // Vim exit jokes
  if (head === ':q!' || head === ':q' || head === ':qa!' || head === ':wq') {
    return {
      kind: 'lines',
      lines: [head === ':wq' ? 'Read-only filesystem, nothing written — escaped cleanly anyway.' : 'Escaped cleanly. Piko is proud.'],
    };
  }
  if (head === ':w') {
    return { kind: 'lines', lines: ['E45: portfolio.img is read-only. Try :q! instead.'] };
  }

  if (head === 'ls' || head === 'll' || head === 'tree') {
    let showAll = false;
    let long = head === 'll';
    let target: string | undefined;
    for (const token of restTokens) {
      if (token.startsWith('-')) {
        if (!/^-[al]+$/i.test(token)) return { kind: 'lines', lines: [`${head}: unsupported option '${token}'`] };
        showAll ||= token.toLowerCase().includes('a');
        long ||= token.toLowerCase().includes('l');
      } else if (target) {
        return { kind: 'lines', lines: [`${head}: specify one path at a time`] };
      } else {
        target = token;
      }
    }
    const resolved = resolvePath(target ?? '.', ctx);
    if (!resolved) return { kind: 'lines', lines: [`${head}: cannot access '${target}': No such file or directory`] };
    if (resolved.file) {
      if (head === 'tree') return { kind: 'lines', lines: [`tree: ${target}: Not a directory`] };
      return { kind: 'ls', entries: [resolved.file], long };
    }
    if (head === 'tree') return { kind: 'tree', lines: buildTree(resolved.path, ctx, showAll) };
    return { kind: 'ls', entries: listDir(resolved.path, ctx, showAll), long };
  }

  switch (head) {
    case 'clear':
    case 'cls':
      return { kind: 'clear' };

    case 'exit':
    case 'quit':
    case 'q':
    case 'logout':
    case 'bye':
      return { kind: 'exit' };

    case 'help':
    case '?':
      return { kind: 'builtin', name: 'help' };

    case 'whoami':
      return { kind: 'builtin', name: 'whoami' };

    case 'id':
      return { kind: 'lines', lines: ['uid=1000(guest) gid=1000(visitors) groups=1000(visitors),42(curious)'] };

    case 'hostname':
      return { kind: 'lines', lines: [host] };

    case 'pwd':
      return { kind: 'lines', lines: [cwdToFullPath(ctx.cwd)] };

    case 'uname':
      return {
        kind: 'lines',
        lines: [arg.includes('-a') ? `PikoOS 1.0.0 ${host}-x86_64 static-export GNU/Linux-ish` : 'PikoOS'],
      };

    case 'skills':
      return { kind: 'builtin', name: 'skills' };

    case 'projects':
      return { kind: 'builtin', name: 'projects' };

    case 'neofetch':
    case 'fastfetch':
    case 'fetch':
      return { kind: 'builtin', name: 'neofetch' };

    case 'achievements':
    case 'badges':
    case 'trophies':
      return { kind: 'builtin', name: 'achievements' };

    case 'pikoos':
      return { kind: 'builtin', name: 'pikoos' };

    case 'date':
      return { kind: 'lines', lines: [formatWibDate()] };

    case 'uptime':
      return { kind: 'lines', lines: [formatUptime(ctx.uptimeMs)] };

    case 'history':
      return { kind: 'history', commands: ctx.history };

    case 'echo':
      return { kind: 'lines', lines: [expandVars(argRaw, ctx) || ''] };

    case 'cd': {
      const target = arg.replace(/\/+$/, '');
      if (target === '/pikoos' || target === 'pikoos') {
        if (ctx.env === 'pikoos') return { kind: 'lines', lines: ['Already inside PikoOS 1.0.'] };
        if (hunter) return { kind: 'navigate', href: '/pikoos/', label: 'PikoOS 1.0', prefix: 'Booting' };
        return { kind: 'lines', lines: [`cd: /pikoos: Permission denied (${ctx.found.size}/${badges.length} badges found).`] };
      }
      const resolved = resolvePath(arg || '~', ctx);
      if (!resolved) return { kind: 'lines', lines: [`cd: ${argRaw}: No such file or directory`] };
      if (resolved.file) return { kind: 'lines', lines: [`cd: ${argRaw}: Not a directory`] };
      return { kind: 'cwd', cwd: resolved.path };
    }

    case 'cat': {
      if (!arg) return { kind: 'lines', lines: ['cat: missing file operand. Try: ls -a'] };
      if (ctx.env === 'channel00' && arg === 'note.txt') {
        return { kind: 'lines', lines: [
          hunter
            ? 'note.txt lives inside PikoOS — run `pikoos` to read it.'
            : `note.txt is locked behind ${badges.length}/${badges.length} badges (${ctx.found.size}/${badges.length} found).`,
        ] };
      }
      const resolved = resolvePath(arg === 'cv.txt' ? 'cv.md' : arg, ctx);
      if (resolved && !resolved.file) return { kind: 'lines', lines: [`cat: ${argRaw}: Is a directory`] };
      const clean = resolved?.path.slice(2);
      if (clean === 'about.txt' || clean === 'readme.md') {
        return {
          kind: 'lines',
          lines: [
            `# ${site.brand}`,
            `${site.owner} — ${site.role} from Indonesia.`,
            'Web apps, developer tools, and Linux systems. Static export with zero backend dependency.',
          ],
        };
      }
      if (clean === 'skills.txt') return { kind: 'builtin', name: 'skills' };
      if (clean === 'contact.txt') return { kind: 'builtin', name: 'contact' };
      if (clean === 'cv.md' || clean === 'docs/cv.md') {
        if (ctx.env === 'pikoos') return { kind: 'open', app: 'cv', message: 'Opening cv.md...' };
        return { kind: 'builtin', name: 'cv' };
      }
      if (clean === 'note.txt' || clean === 'docs/note.txt') {
        return { kind: 'open', app: 'note', message: 'Opening note.txt...' };
      }
      if (clean === '.env') {
        return { kind: 'lines', lines: ['# nice try :)', 'SITE_MODE=static-export', 'SECRETS=none_live_here'] };
      }
      if (clean === '.secrets') return { kind: 'builtin', name: 'secrets' };
      if (clean === '.piko') return { kind: 'builtin', name: 'piko-dot' };
      if (clean === '.bash_history') return { kind: 'history', commands: ctx.history };
      if (clean === 'badges.log' && ctx.env === 'pikoos') return { kind: 'builtin', name: 'achievements' };
      if (clean === 'wallpaper.conf' && ctx.env === 'pikoos') {
        return { kind: 'open', app: 'wallpaper', message: 'Opening wallpaper.conf...' };
      }
      if (clean === 'signal-catch.exe' && ctx.env === 'pikoos') {
        return { kind: 'open', app: 'game', message: 'Launching Signal Catch...' };
      }
      const projMatch = ctx.projects.find(p => clean === `projects/${p.slug}` || (ctx.cwd === '~' && arg === p.slug));
      if (projMatch) {
        return {
          kind: 'navigate',
          href: `/work/${projMatch.slug}/`,
          label: projMatch.title,
          prefix: projMatch.summary ? `${projMatch.summary} →` : 'View case study:',
        };
      }
      return { kind: 'lines', lines: [`cat: ${argRaw}: No such file or directory`] };
    }

    case 'cmatrix':
    case 'matrix':
      return { kind: 'cmatrix' };

    case 'pikosay':
    case 'cowsay':
      return { kind: 'pikosay', message: argRaw || randomPikoQuote(ctx.history.length) };

    case 'sudo': {
      if (arg.includes('rm -rf /') || arg.includes('rm -fr /')) {
        return { kind: 'sudo', message: 'Nice try. Static exports are surprisingly stubborn.' };
      }
      if (arg === 'su' || arg.startsWith('su ')) {
        return { kind: 'sudo', message: 'Password? Piko keeps the keys.' };
      }
      if (arg === 'make me a sandwich') {
        return { kind: 'sudo', message: 'Nice try. Piko is watching your sandwich request.' };
      }
      return { kind: 'sudo', message: 'guest is not in the sudoers file. Piko will remember this.' };
    }

    case 'su':
      return { kind: 'sudo', message: 'Password? Piko keeps the keys.' };

    case 'rm':
      if (arg.includes('-rf /') || arg.includes('-fr /')) {
        return { kind: 'sudo', message: 'Nice try. Static exports are surprisingly stubborn.' };
      }
      return { kind: 'lines', lines: ['rm: read-only filesystem: portfolio.img'] };

    case 'mv':
    case 'mkdir':
    case 'touch':
    case 'chmod':
    case 'chown':
      return { kind: 'lines', lines: [`${head}: read-only filesystem: portfolio.img`] };

    case 'vim':
    case 'nvim':
    case 'vi':
    case 'nano':
    case 'emacs':
      return { kind: 'lines', lines: [VIM_JOKES] };

    case 'ps':
    case 'htop':
    case 'top':
      return {
        kind: 'lines',
        lines: [
          '  PID  COMMAND',
          '  001  piko-idle',
          '  042  crt-scanlines',
          '  108  pixel-field',
          '  404  night-watcher',
          '  999  guest@piko-sh',
        ],
      };

    case 'git':
      if (arg === 'status') {
        return {
          kind: 'lines',
          lines: ['On branch main', 'Your portfolio is up to date.', 'nothing to commit, working tree shipped'],
        };
      }
      if (arg.startsWith('log')) {
        return {
          kind: 'lines',
          lines: [
            'c0ffee1  ship hidden terminal easter eggs',
            'b007000  unlock PikoOS 1.0 desktop',
            '0000001  weird ideas that work',
          ],
        };
      }
      return { kind: 'lines', lines: [`git: '${restTokens[0] ?? ''}' not found. Try: git status | git log`] };

    case 'ping':
      return {
        kind: 'lines',
        lines: [
          `PING ${restTokens[0] || 'localhost'} (127.0.0.1): static-site mode`,
          '1 packet transmitted, 1 imagined, 0.00ms — no network call made.',
        ],
      };

    case 'curl':
    case 'wget':
      return { kind: 'lines', lines: [`${head}: offline sandbox — try cat contact.txt or cat .env instead.`] };

    case 'ssh':
      return { kind: 'lines', lines: ['ssh: connection refused. Piko guards the port.'] };

    case 'which': {
      if (!arg) return { kind: 'lines', lines: ['which: missing command name'] };
      if (arg === 'piko') return { kind: 'lines', lines: ['/usr/local/bin/piko'] };
      if (BUILTIN_COMPLETIONS.includes(arg) || (ctx.env === 'pikoos' && PIKOOS_COMPLETIONS.includes(arg))) {
        return { kind: 'lines', lines: [`/bin/${arg}`] };
      }
      return { kind: 'lines', lines: [`which: no ${arg} in (/usr/local/bin:/bin)`] };
    }

    case 'coffee':
    case 'tea':
      return {
        kind: 'lines',
        lines: head === 'tea'
          ? ['418 I’m a teapot.']
          : ['   ( (', '    ) )', '  ........', '  |      |]', '  \\      /', '   `----´  fresh brew'],
      };

    case 'open':
      if (ctx.env === 'pikoos') {
        if (Object.hasOwn(APPS, arg)) return { kind: 'open', app: APPS[arg], message: `Launching ${APPS[arg]}...` };
        return { kind: 'lines', lines: ['Try: open files | open cv | open note | open game | open wallpaper | open badges'] };
      }
      return { kind: 'unknown', head };

    case 'wallpaper':
      if (ctx.env === 'pikoos') return { kind: 'wallpaper', arg };
      return { kind: 'unknown', head };

    case 'reboot':
      if (ctx.env === 'pikoos') return { kind: 'reboot' };
      return { kind: 'unknown', head };

    default:
      return { kind: 'unknown', head };
  }
}

export function getContactLinks() {
  return [
    { label: email, href: `mailto:${email}` },
    { label: 'github.com/ramadhafidz', href: github },
    { label: 'linkedin.com/in/ramadhafidz', href: linkedin },
  ];
}

function longestCommonPrefix(items: string[]) {
  if (!items.length) return '';
  let prefix = items[0];
  for (let i = 1; i < items.length; i++) {
    while (!items[i].startsWith(prefix)) {
      prefix = prefix.slice(0, -1);
      if (!prefix) return '';
    }
  }
  return prefix;
}

export function autocompleteTerminal(draft: string, ctx: TerminalContext): { next: string; matches?: string[] } {
  const hasLeading = draft.trimStart();
  if (!hasLeading) return { next: draft };

  const endsWithSpace = /\s$/.test(draft);
  const parts = hasLeading.split(/\s+/);

  if (parts.length === 1 && !endsWithSpace) {
    const token = parts[0].toLowerCase();
    const pool = [
      ...BUILTIN_COMPLETIONS,
      ...(ctx.env === 'pikoos' ? PIKOOS_COMPLETIONS : []),
      ...(ctx.found.has('hunter') && ctx.env === 'channel00' ? ['pikoos'] : []),
    ];
    const matches = [...new Set(pool)].filter(cmd => cmd.startsWith(token)).sort();
    if (matches.length === 1) {
      const needsArg = ['cat', 'cd', 'echo', 'pikosay', 'open', 'wallpaper'].includes(matches[0]);
      return { next: matches[0] + (needsArg ? ' ' : '') };
    }
    if (matches.length > 1) {
      const lcp = longestCommonPrefix(matches);
      return { next: lcp.length > token.length ? lcp : draft, matches };
    }
    return { next: draft };
  }

  const cmd = parts[0].toLowerCase();
  const currentArg = endsWithSpace ? '' : parts[parts.length - 1];
  const prefix = draft.slice(0, draft.length - currentArg.length);

  if (['cat', 'cd', 'ls', 'll', 'tree'].includes(cmd)) {
    const split = currentArg.lastIndexOf('/') + 1;
    const base = currentArg.slice(0, split);
    const name = currentArg.slice(split);
    const parent = resolvePath(base || '.', ctx);
    if (!parent || parent.file) return { next: draft };
    const dirsOnly = cmd === 'cd' || cmd === 'tree';
    const pool = listDir(parent.path, ctx, name.startsWith('.'))
      .filter(entry => !dirsOnly || entry.dir)
      .map(entry => base + (cmd === 'cd' ? entry.name.replace(/\/$/, '') : entry.name));
    if (cmd === 'cd' && !base && ctx.cwd !== '~') pool.push('..', '~');
    if (cmd === 'cd' && ctx.env === 'channel00' && ctx.found.has('hunter')) pool.push('/pikoos');
    const matches = pool.filter(item => item.toLowerCase().startsWith(currentArg.toLowerCase())).sort();
    if (matches.length === 1) return { next: prefix + matches[0] };
    if (matches.length > 1) {
      const lcp = longestCommonPrefix(matches);
      return { next: lcp.length > currentArg.length ? prefix + lcp : draft, matches };
    }
  }

  if (cmd === 'open' && ctx.env === 'pikoos') {
    const apps = [...new Set(Object.values(APPS))];
    const matches = apps.filter(a => a.startsWith(currentArg.toLowerCase()));
    if (matches.length === 1) return { next: prefix + matches[0] };
    if (matches.length > 1) return { next: prefix + longestCommonPrefix(matches), matches };
  }

  if (cmd === 'wallpaper' && ctx.env === 'pikoos') {
    const wps = ['night', 'crt', 'cream', 'dusk'];
    const matches = wps.filter(w => w.startsWith(currentArg.toLowerCase()));
    if (matches.length === 1) return { next: prefix + matches[0] };
    if (matches.length > 1) return { next: prefix + longestCommonPrefix(matches), matches };
  }

  return { next: draft };
}
