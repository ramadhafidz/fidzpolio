import { badges } from '@/components/achievements';
import { email, github, linkedin } from '@/data/portfolio';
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
  | { kind: 'open'; app: 'terminal' | 'files' | 'cv' | 'note' | 'game' | 'wallpaper' | 'badges'; message: string }
  | { kind: 'wallpaper'; arg: string }
  | { kind: 'cwd'; cwd: string; message?: string }
  | { kind: 'builtin'; name: 'whoami' | 'skills' | 'projects' | 'neofetch' | 'achievements' | 'help' | 'pikoos' | 'contact' | 'cv' | 'piko-dot' | 'secrets' | 'history' }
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

export function listDir(dir: string, env: TerminalEnv, projects: TerminalProject[], showAll: boolean): DirEntry[] {
  const normalized = normalizeCwd(dir);
  let all: DirEntry[];
  if (normalized === '~/projects') {
    all = projects.map(p => ({ name: p.slug, size: '1.2K', perm: 'drwxr-xr-x', dir: true }));
  } else if (normalized === '~/docs') {
    all = [
      { name: 'cv.md', size: '4.1K', perm: '-rw-r--r--' },
      ...(env === 'pikoos' ? [{ name: 'note.txt', size: '1.4K', perm: '-rw-r--r--' }] : []),
    ];
  } else {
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
  }
  return showAll ? all : all.filter(entry => !entry.hidden);
}

function normalizeCwd(input: string) {
  const clean = input.replace(/\/+$/, '');
  if (!clean || clean === '~' || clean === '/home/guest') return '~';
  if (clean === '~/projects' || clean === 'projects') return '~/projects';
  if (clean === '~/docs' || clean === 'docs') return '~/docs';
  return '~';
}

function cwdToFullPath(cwd: string) {
  if (cwd === '~/projects') return '/home/guest/projects';
  if (cwd === '~/docs') return '/home/guest/docs';
  return '/home/guest';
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

function buildTree(ctx: TerminalContext, showAll: boolean) {
  const lines = ['.'];
  lines.push('├── projects/');
  ctx.projects.forEach((p, idx) => {
    const branch = idx === ctx.projects.length - 1 ? '│   └── ' : '│   ├── ';
    lines.push(`${branch}${p.slug}/`);
  });
  const rootFiles = listDir('~', ctx.env, ctx.projects, showAll).filter(e => !e.dir);
  rootFiles.forEach((file, idx) => {
    lines.push(`${idx === rootFiles.length - 1 ? '└── ' : '├── '}${file.name}`);
  });
  lines.push(`${ctx.projects.length + 1} directories, ${rootFiles.length} files`);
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

  // Handle `ls-l` or `ls-a`? Support standard ls / ll / flags.
  if (head === 'ls' || head === 'll') {
    let showAll = false;
    let long = head === 'll';
    let targetDir = ctx.cwd;
    for (const token of restTokens) {
      if (token.startsWith('-') && token.length > 1) {
        const flags = token.slice(1).toLowerCase();
        if (flags.includes('a')) showAll = true;
        if (flags.includes('l')) long = true;
      } else {
        const t = token.replace(/\/+$/, '').toLowerCase();
        if (t === '~' || t === '/' || t === '..') targetDir = '~';
        else if (t === 'projects' || t === '~/projects') targetDir = '~/projects';
        else if (t === 'docs' || t === '~/docs') targetDir = '~/docs';
        else if (t === '.') targetDir = ctx.cwd;
        else return { kind: 'lines', lines: [`ls: cannot access '${token}': No such file or directory`] };
      }
    }
    return { kind: 'ls', entries: listDir(targetDir, ctx.env, ctx.projects, showAll), long };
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
      return { kind: 'builtin', name: 'history' };

    case 'tree':
      return { kind: 'tree', lines: buildTree(ctx, restTokens.some(t => t === '-a' || t === '-la' || t === '-al')) };

    case 'echo':
      return { kind: 'lines', lines: [expandVars(argRaw, ctx) || ''] };

    case 'cd': {
      const target = arg.replace(/\/+$/, '');
      if (!target || target === '~' || target === '/' || target === '/home/guest') {
        return { kind: 'cwd', cwd: '~' };
      }
      if (target === '..') {
        return { kind: 'cwd', cwd: '~' };
      }
      if (target === '.') {
        return { kind: 'cwd', cwd: ctx.cwd };
      }
      if (target === 'projects' || target === '~/projects') {
        return { kind: 'cwd', cwd: '~/projects' };
      }
      if (target === 'docs' || target === '~/docs') {
        if (ctx.env === 'pikoos') return { kind: 'cwd', cwd: '~/docs' };
        return { kind: 'lines', lines: ['cd: docs: No such directory in CH 00.'] };
      }
      if (target === '/pikoos' || target === 'pikoos') {
        if (ctx.env === 'pikoos') return { kind: 'lines', lines: ['Already inside PikoOS 1.0.'] };
        if (hunter) return { kind: 'navigate', href: '/pikoos/', label: 'PikoOS 1.0', prefix: 'Booting' };
        return { kind: 'lines', lines: [`cd: /pikoos: Permission denied (${ctx.found.size}/${badges.length} badges found).`] };
      }
      return { kind: 'lines', lines: [`cd: ${argRaw}: No such file or directory`] };
    }

    case 'cat': {
      const clean = arg.replace(/^\.\//, '');
      if (!clean) return { kind: 'lines', lines: ['cat: missing file operand. Try: ls -a'] };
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
      if (clean === 'cv.md' || clean === 'cv.txt' || clean === 'docs/cv.md') {
        if (ctx.env === 'pikoos') return { kind: 'open', app: 'cv', message: 'Opening cv.md...' };
        return { kind: 'builtin', name: 'cv' };
      }
      if (clean === 'note.txt' || clean === 'docs/note.txt') {
        if (ctx.env === 'pikoos') return { kind: 'open', app: 'note', message: 'Opening note.txt...' };
        return {
          kind: 'lines',
          lines: [
            hunter
              ? 'note.txt lives inside PikoOS — run `pikoos` to read it.'
              : `note.txt is locked behind ${badges.length}/${badges.length} badges (${ctx.found.size}/${badges.length} found).`,
          ],
        };
      }
      if (clean === '.env') {
        return { kind: 'lines', lines: ['# nice try :)', 'SITE_MODE=static-export', 'SECRETS=none_live_here'] };
      }
      if (clean === '.secrets') return { kind: 'builtin', name: 'secrets' };
      if (clean === '.piko') return { kind: 'builtin', name: 'piko-dot' };
      if (clean === '.bash_history') return { kind: 'builtin', name: 'history' };
      if (clean === 'badges.log' && ctx.env === 'pikoos') return { kind: 'builtin', name: 'achievements' };
      if (clean === 'wallpaper.conf' && ctx.env === 'pikoos') {
        return { kind: 'open', app: 'wallpaper', message: 'Opening wallpaper.conf...' };
      }
      if (clean === 'signal-catch.exe' && ctx.env === 'pikoos') {
        return { kind: 'open', app: 'game', message: 'Launching Signal Catch...' };
      }
      const projMatch = ctx.projects.find(p => clean === `projects/${p.slug}` || clean === p.slug);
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
        const map: Record<string, 'files' | 'cv' | 'note' | 'game' | 'wallpaper' | 'badges' | 'terminal'> = {
          files: 'files', projects: 'files', cv: 'cv', note: 'note',
          game: 'game', catch: 'game', wallpaper: 'wallpaper', badges: 'badges', terminal: 'terminal',
        };
        if (arg in map) return { kind: 'open', app: map[arg], message: `Launching ${map[arg]}...` };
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

  if (cmd === 'cat' || cmd === 'cd') {
    const showHidden = currentArg.startsWith('.');
    const entries = listDir(ctx.cwd, ctx.env, ctx.projects, showHidden);
    const pool = cmd === 'cd'
      ? [
        ...entries.filter(e => e.dir).map(e => e.name.replace(/\/$/, '')),
        ...(ctx.cwd !== '~' ? ['..', '~'] : []),
        ...(ctx.env === 'channel00' && ctx.found.has('hunter') ? ['/pikoos'] : []),
      ]
      : entries.filter(e => !e.dir).map(e => e.name);
    const matches = [...new Set(pool)].filter(name => name.toLowerCase().startsWith(currentArg.toLowerCase())).sort();
    if (matches.length === 1) return { next: prefix + matches[0] };
    if (matches.length > 1) {
      const lcp = longestCommonPrefix(matches);
      return { next: lcp.length > currentArg.length ? prefix + lcp : draft, matches };
    }
  }

  if (cmd === 'open' && ctx.env === 'pikoos') {
    const apps = ['files', 'cv', 'note', 'game', 'wallpaper', 'badges', 'terminal'];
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
