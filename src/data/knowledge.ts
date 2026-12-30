import type { Channel, Experience, Study } from './content.ts';
import { site } from './site.ts';
import { parseAnswer, type Action, type Language } from './chat.ts';

// Public answer text only. The server can select these facts but cannot add prose.
// Permanent profile facts live here. Project, experience and channel copy comes from published YAML.
type Fact = Record<Language, string> & { actions?: Action[] };
export type ChatSource = { studies: Study[]; experiences?: Experience[]; experiments?: Channel[] };

const profile: Record<string, Fact> = {
  intro: {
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

function githubAction(href?: string): Action[] {
  return href?.startsWith('https://github.com/') ? [{ type: 'github' }] : [];
}

export function buildKnowledge({ studies, experiences = [], experiments = [] }: ChatSource) {
  const knowledge: Record<string, Fact> = {};
  function add(key: string, fact: Fact) {
    if (Object.hasOwn(knowledge, key)) throw new Error('Duplicate chat fact: ' + key);
    knowledge[key] = fact;
  }
  for (const [id, fact] of Object.entries(profile)) add('profile.' + id, fact);

  for (const study of studies) {
    const { slug, title, chat } = study;
    const key = 'project.' + slug;
    const actions: Action[] = [{ type: 'project', slug }];
    const status = `${title} — ${study.status}.${chat?.statusNote ? ' ' + chat.statusNote : ''}`;
    add(key, {
      en: `${title} — ${study.summary}`,
      id: `${title} — ${chat?.summaryId ?? study.summary}`,
      actions,
    });
    add(key + '.stack', {
      en: `${title} uses ${study.stack}.`,
      id: `${title} menggunakan ${study.stack}.`,
      actions,
    });
    add(key + '.status', { en: status, id: chat ? `${title} — ${chat.statusId}` : status, actions });
    const note = chat ? study.notes.find(item => item.title === chat.noteTitle) : study.notes[0];
    if (!note) throw new Error(`content/projects/${slug}.yaml: missing chat note "${chat?.noteTitle}"`);
    add(key + '.detail', { en: note.body, id: chat?.detailId ?? note.body, actions });
  }

  for (const entry of [...experiences, ...experiments]) {
    const experience = 'title' in entry;
    const title = experience ? entry.title : entry.name;
    const header = `${title} (${entry.category}${entry.year ? ', ' + entry.year : ''}): `;
    const link = experience ? entry.link : entry;
    const actions: Action[] = link && 'project' in link
      ? [{ type: 'project', slug: link.project }]
      : githubAction(link?.href);
    add((experience ? 'exp.' : 'channel.') + entry.slug, {
      en: header + entry.description,
      id: header + (entry.descriptionId ?? entry.description),
      actions: actions.length ? actions : undefined,
    });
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

  for (const [folder, entries] of [
    ['projects', studies], ['experience', experiences], ['playground', experiments],
  ] as const) {
    for (const entry of entries) {
      if (!('summary' in entry ? entry.chat : entry.descriptionId)) {
        warnings.push(`content/${folder}/${entry.slug}.yaml: missing Indonesian chat translation (using English fallback)`);
      }
    }
  }

  return { count: Object.keys(knowledge).length, issues, warnings, knowledge };
}

// Keep only the three general answers in the persistent layout. The project
// index lets the client resolve approved action IDs without trusting model URLs.
function savedAnswers(facts: Record<string, Fact>, keys: string[]) {
  const knowledge: Record<string, Pick<Fact, 'en' | 'actions'>> = {};
  for (const key of keys) {
    const fact = facts[key];
    if (fact) knowledge[key] = { en: fact.en, actions: fact.actions };
  }
  return knowledge;
}

export function getChatContent(source: ChatSource, facts = buildKnowledge(source)) {
  const { studies } = source;
  const first = studies.find(item => item.slug === 'nixos-pulse') ?? studies[0];
  const knowledge = savedAnswers(facts, [
    'exp.client-work', ...(first ? ['project.' + first.slug] : []), 'profile.availability',
  ]);
  return { knowledge, studies: studies.map(({ slug, title }) => ({ slug, title })) };
}

export function getStudyAnswers(facts: Record<string, Fact>, slug: string) {
  return savedAnswers(facts, ['project.' + slug + '.stack', 'project.' + slug + '.status']);
}
