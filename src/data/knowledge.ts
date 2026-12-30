import type { Channel, Experience, Study } from './content.ts';
import { site } from './site.ts';
import { parseAnswer, type Action, type Language } from './chat.ts';

// Public answer text only. The server can select these facts but cannot add prose.
// English profile and experience reflect About and the Experience entries in content/experience.
type Fact = Record<Language, string> & { actions?: Action[] };
export type ChatSource = { studies: Study[]; experiences?: Experience[]; experiments?: Channel[] };

const profile: Record<string, Fact> = {
  profile: {
    en: `I’m ${site.owner}, a ${site.role}. I build Laravel apps, run a Debian server and write tools that help AI agents inspect NixOS.`,
    id: `Saya ${site.owner}, seorang pengembang perangkat lunak. Saya membangun aplikasi Laravel, mengelola server Debian dan membuat alat bagi agen AI untuk memeriksa NixOS.`,
    actions: [{ type: 'cv' }],
  },
  // TODO(owner): Keep the semester current and add confirmed education dates or qualifications.
  education: {
    en: 'I’m a seventh-semester Informatics student at Universitas Sultan Ageng Tirtayasa in Indonesia.',
    id: 'Saya mahasiswa Informatika semester tujuh di Universitas Sultan Ageng Tirtayasa, Indonesia.',
    actions: [{ type: 'cv' }],
  },
  clients: {
    en: 'I built Laravel apps for document approvals (ApproveIt) and Roblox top-ups with payment integration (Aveiblox).',
    id: 'Saya membuat aplikasi Laravel untuk persetujuan dokumen (ApproveIt) dan isi ulang Roblox dengan integrasi pembayaran (Aveiblox).',
    actions: [{ type: 'project', slug: 'approveit' }],
  },
  recompia: {
    en: 'I contributed NixOS packaging, a development shell, setup docs and an Indonesian translation to Recompia.',
    id: 'Saya berkontribusi pada pengemasan NixOS, shell pengembangan, dokumentasi penyiapan dan terjemahan bahasa Indonesia untuk Recompia.',
    actions: [{ type: 'github' }],
  },
  infrastructure: {
    en: 'I run Docker services, bots and AI tools on Debian, with backups, storage monitoring and Tailscale.',
    id: 'Saya menjalankan layanan Docker, bot dan alat AI di Debian, serta mengelola pencadangan, pemantauan penyimpanan dan Tailscale.',
    actions: [{ type: 'project', slug: 'fidzhome' }],
  },
  cv: { en: 'You can download my CV here.', id: 'CV saya bisa diunduh di sini.', actions: [{ type: 'cv' }] },
  contact: {
    en: 'You can reach me by email or on LinkedIn.',
    id: 'Silakan hubungi saya melalui email atau LinkedIn.',
    actions: [{ type: 'email' }, { type: 'linkedin' }, { type: 'contact' }],
  },
  github: { en: 'Here’s my GitHub profile.', id: 'Ini profil GitHub saya.', actions: [{ type: 'github' }] },
  skills: {
    en: 'My skills include Laravel and PHP, TypeScript with Next.js and React, Go, Python and Node.js, plus NixOS, Docker on Debian, Tailscale, QML with Quickshell, and MCP tooling for AI agents.',
    id: 'Keahlian saya meliputi Laravel dan PHP, TypeScript dengan Next.js dan React, Go, Python dan Node.js, serta NixOS, Docker di Debian, Tailscale, QML dengan Quickshell, dan perkakas MCP untuk agen AI.',
    actions: [{ type: 'cv' }],
  },
  availability: {
    en: 'I am currently open to freelance work and internships. You can reach me by email or on LinkedIn.',
    id: 'Saat ini saya terbuka untuk pekerjaan freelance dan magang. Silakan hubungi saya melalui email atau LinkedIn.',
    actions: [{ type: 'email' }, { type: 'linkedin' }, { type: 'contact' }],
  },
};

// Curated profile facts already cover these experience entries so we avoid duplicate facts.
const curatedExperience: Record<string, string> = {
  'client-work': 'clients',
  recompia: 'recompia',
  fidzhome: 'infrastructure',
};

// Optional Indonesian translations aligned with content/projects.
// New published projects work automatically using English copy until translated here.
type ProjectTranslation = {
  summary: string;
  status: string;
  detail: string;
  noteTitle: string;
  statusNote?: string;
};

const translations: Record<string, ProjectTranslation> = {
  approveit: {
    summary: 'Aplikasi persetujuan dokumen untuk sekolah dan kantor yang berjalan di server klien.',
    status: 'Aplikasi sudah digunakan, kode sumber privat. Patch streaming PDF sudah disiapkan dan belum diterapkan.',
    statusNote: 'The PDF streaming patch has not been deployed.',
    detail: 'Saya menyiapkan patch streaming yang menangani permintaan HTTP Range, dengan caching dan ETag untuk memeriksa apakah salinan dokumen masih terkini.',
    noteTitle: 'A different delivery path',
  },
  'nixos-pulse': {
    summary: 'Pemeriksaan hanya-baca untuk membantu agen AI menilai mesin NixOS sebelum rebuild.',
    status: 'Saya menggunakannya sendiri. Kode sumber tersedia untuk umum.',
    detail: 'Saya membuat server MCP untuk memeriksa kesehatan sistem, kesiapan rebuild, generasi, layanan yang gagal dan input flake.',
    noteTitle: 'What the agent sees',
  },
  'luma-dots': {
    summary: 'Lapisan khusus untuk KDE Plasma di Wayland dengan notch Quickshell yang bisa dibuka lewat pintasan keyboard.',
    status: 'Kode sumber masih privat. Proyek disiapkan untuk rilis dengan lisensi MIT.',
    detail: 'Saya membangun antarmuka dengan QML dan Quickshell. Nix dan Home Manager mengatur konfigurasinya.',
    noteTitle: 'Two layers',
  },
  fidzhome: {
    summary: 'Server Debian di rumah untuk menjalankan layanan, bot dan alat agen AI.',
    status: 'Server pribadi di jaringan privat.',
    detail: 'Saya memantau ruang penyimpanan dan kesehatan SSD, mengelola cadangan serta jaringan privat dengan Tailscale.',
    noteTitle: 'After deployment',
  },
};

const channelTranslations: Record<string, string> = {
  'profile-gif': 'Saya menggunakan GitHub Actions untuk membuat banner CRT baru di profil saya setiap hari.',
  ghiffarios: 'Saya menyimpan konfigurasi workstation NixOS dan pengguna bersama dengan flake dan Home Manager.',
  'niri-dots': 'Saya membuat bar dan peluncur aplikasi untuk niri, window manager yang menggulir ke samping.',
  raku: 'Tim kami yang beranggotakan lima orang menggunakan Unity dan Vuforia untuk menghadirkan maskot ke augmented reality dalam proyek kuliah.',
};

function githubAction(href?: string): Action[] {
  return href?.startsWith('https://github.com/') ? [{ type: 'github' }] : [];
}

function projectNote(study: Study, noteTitle?: string) {
  return (noteTitle ? study.notes.find(note => note.title === noteTitle) : undefined) ?? study.notes[0];
}

export function buildKnowledge(source: ChatSource | Study[]) {
  const { studies, experiences = [], experiments = [] } = Array.isArray(source) ? { studies: source } : source;
  const published = new Set(studies.map(study => study.slug));
  const knowledge: Record<string, Fact> = {};

  for (const [id, fact] of Object.entries(profile)) {
    const actions = fact.actions?.filter(action => action.type !== 'project' || published.has(action.slug));
    knowledge[id] = { ...fact, actions: actions?.length ? actions : undefined };
  }

  for (const study of studies) {
    const { slug, title } = study;
    const translation = Object.hasOwn(translations, slug) ? translations[slug] : undefined;
    const actions: Action[] = [{ type: 'project', slug }];
    const statusEn = `${title} — ${study.status}.${translation?.statusNote ? ' ' + translation.statusNote : ''}`;
    knowledge[slug] = {
      en: `${title} — ${study.summary}`,
      id: translation ? `${title} — ${translation.summary}` : `${title} — ${study.summary}`,
      actions,
    };
    knowledge[slug + '.stack'] = {
      en: `${title} uses ${study.stack}.`,
      id: `${title} menggunakan ${study.stack}.`,
      actions,
    };
    knowledge[slug + '.status'] = {
      en: statusEn,
      id: translation ? `${title} — ${translation.status}` : statusEn,
      actions,
    };
    const note = projectNote(study, translation?.noteTitle);
    if (note) {
      knowledge[slug + '.detail'] = {
        en: note.body,
        id: translation?.detail ?? note.body,
        actions,
      };
    }
  }

  for (const entry of experiences) {
    if (Object.hasOwn(curatedExperience, entry.slug)) continue;
    const label = `${entry.title} (${entry.category}${entry.year ? ', ' + entry.year : ''}): ${entry.description}`;
    const actions = entry.link
      ? 'project' in entry.link
        ? published.has(entry.link.project) ? [{ type: 'project', slug: entry.link.project } satisfies Action] : []
        : githubAction(entry.link.href)
      : [];
    knowledge['exp.' + entry.slug] = { en: label, id: label, actions: actions.length ? actions : undefined };
  }

  for (const entry of experiments) {
    const header = `${entry.name} (${entry.category}${entry.year ? ', ' + entry.year : ''}): `;
    const actions = githubAction(entry.href);
    const idCopy = Object.hasOwn(channelTranslations, entry.slug) ? channelTranslations[entry.slug] : entry.description;
    knowledge['channel.' + entry.slug] = {
      en: header + entry.description,
      id: header + idCopy,
      actions: actions.length ? actions : undefined,
    };
  }

  return knowledge;
}

export function validateKnowledge(source: ChatSource) {
  const { studies, experiences = [], experiments = [] } = source;
  const published = new Set(studies.map(study => study.slug));
  const knowledge = buildKnowledge(source);
  const issues: string[] = [];
  const warnings: string[] = [];

  for (const [id, fact] of Object.entries(knowledge)) {
    const actions = fact.actions ?? [];
    for (const action of actions) {
      if (action.type === 'project' && !published.has(action.slug)) {
        issues.push(`chat fact "${id}": links to unknown or unpublished project "${action.slug}"`);
      }
    }
    for (const language of ['en', 'id'] as const) {
      const parsed = parseAnswer({ answer: fact[language], mood: 'talking', actions, suggestions: [] }, published);
      if (!parsed) {
        issues.push(`chat fact "${id}" (${language}): fails wire validation (plain text, <=150 words, <=1600 chars, no URLs/markup)`);
      } else if (parsed.actions.length !== actions.length) {
        issues.push(`chat fact "${id}" (${language}): contains an invalid action`);
      }
    }
  }

  for (const study of studies) {
    const translation = Object.hasOwn(translations, study.slug) ? translations[study.slug] : undefined;
    if (!translation) {
      warnings.push(`content/projects/${study.slug}.yaml: missing Indonesian chat translation (using English fallback)`);
    } else if (!study.notes.some(note => note.title === translation.noteTitle)) {
      warnings.push(`content/projects/${study.slug}.yaml: Indonesian detail note "${translation.noteTitle}" not found (using first note)`);
    }
  }
  for (const slug of Object.keys(translations)) {
    if (!published.has(slug)) {
      warnings.push(`src/data/knowledge.ts: unused Indonesian translation for unpublished project "${slug}"`);
    }
  }

  const channelSlugs = new Set(experiments.map(entry => entry.slug));
  for (const entry of experiments) {
    if (!Object.hasOwn(channelTranslations, entry.slug)) {
      warnings.push(`content/playground/${entry.slug}.yaml: missing Indonesian chat translation (using English fallback)`);
    }
  }
  for (const slug of Object.keys(channelTranslations)) {
    if (!channelSlugs.has(slug)) {
      warnings.push(`src/data/knowledge.ts: unused Indonesian translation for unpublished channel "${slug}"`);
    }
  }

  const experienceSlugs = new Set(experiences.map(entry => entry.slug));
  for (const [slug, factId] of Object.entries(curatedExperience)) {
    if (!experienceSlugs.has(slug)) {
      warnings.push(`src/data/knowledge.ts: curated fact "${factId}" references missing experience "${slug}"`);
    }
  }

  return { count: Object.keys(knowledge).length, issues, warnings };
}

// Only send titles and the English saved answers actually used by the chat panel.
export function getChatContent(source: ChatSource | Study[]) {
  const { studies } = Array.isArray(source) ? { studies: source } : source;
  const facts = buildKnowledge(source);
  const first = studies.find(item => item.slug === 'nixos-pulse') ?? studies[0];
  const keys = ['clients', ...(first ? [first.slug] : []), 'availability',
    ...studies.flatMap(({ slug }) => [slug + '.stack', slug + '.status'])];
  const knowledge: Record<string, Pick<Fact, 'en' | 'actions'>> = {};
  for (const key of keys) {
    const fact = facts[key];
    if (fact) knowledge[key] = { en: fact.en, actions: fact.actions };
  }
  return { knowledge, studies: studies.map(({ slug, title }) => ({ slug, title })) };
}
