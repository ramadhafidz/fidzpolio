import type { Study } from './content.ts';
import { site } from './site.ts';
import { slugs, type Action, type Language, type Slug } from './chat.ts';

// Public answer text only. The server can select these facts but cannot add prose.
// English profile and experience reflect About and the Experience entries in content/experience.
type Fact = Record<Language, string> & { actions?: Action[] };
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

// Summaries, stacks, deployment status and selected technical notes come from content/projects.
// Keep these translations aligned when editing the studies. Never import site.ts projects.
const translations: Record<Slug, { summary: string; status: string; detail: string; note: number }> = {
  approveit: {
    summary: 'Aplikasi persetujuan dokumen untuk sekolah dan kantor yang berjalan di server klien.',
    status: 'Aplikasi sudah digunakan, kode sumber privat. Patch streaming PDF sudah disiapkan dan belum diterapkan.',
    detail: 'Saya menyiapkan patch streaming yang menangani permintaan HTTP Range, dengan caching dan ETag untuk memeriksa apakah salinan dokumen masih terkini.',
    note: 2,
  },
  'nixos-pulse': {
    summary: 'Pemeriksaan hanya-baca untuk membantu agen AI menilai mesin NixOS sebelum rebuild.',
    status: 'Saya menggunakannya sendiri. Kode sumber tersedia untuk umum.',
    detail: 'Saya membuat server MCP untuk memeriksa kesehatan sistem, kesiapan rebuild, generasi, layanan yang gagal dan input flake.',
    note: 1,
  },
  'luma-dots': {
    summary: 'Lapisan khusus untuk KDE Plasma di Wayland dengan notch Quickshell yang bisa dibuka lewat pintasan keyboard.',
    status: 'Kode sumber masih privat. Proyek disiapkan untuk rilis dengan lisensi MIT.',
    detail: 'Saya membangun antarmuka dengan QML dan Quickshell. Nix dan Home Manager mengatur konfigurasinya.',
    note: 1,
  },
  fidzhome: {
    summary: 'Server Debian di rumah untuk menjalankan layanan, bot dan alat agen AI.',
    status: 'Server pribadi di jaringan privat.',
    detail: 'Saya memantau ruang penyimpanan dan kesehatan SSD, mengelola cadangan serta jaringan privat dengan Tailscale.',
    note: 1,
  },
};

export function buildKnowledge(studies: Study[]) {
  const knowledge: Record<string, Fact> = { ...profile };
  for (const slug of slugs) {
    const study = studies.find(s => s.slug === slug);
    if (!study) continue;
    const translation = translations[slug];
    const actions: Action[] = [{ type: 'project', slug }];
    const title = study.title;
    knowledge[slug] = { en: `${title} — ${study.summary}`, id: `${title} — ${translation.summary}`, actions };
    knowledge[slug + '.stack'] = {
      en: `${title} uses ${study.stack}.`, id: `${title} menggunakan ${study.stack}.`, actions,
    };
    knowledge[slug + '.status'] = {
      en: `${title} — ${study.status}. ${slug === 'approveit' ? 'The PDF streaming patch has not been deployed.' : ''}`.trim(),
      id: `${title} — ${translation.status}`, actions,
    };
    const note = study.notes[translation.note];
    if (note) knowledge[slug + '.detail'] = { en: note.body, id: translation.detail, actions };
  }
  return knowledge;
}

// Only send titles and the English saved answers actually used by the chat panel.
export function getChatContent(studies: Study[]) {
  const facts = buildKnowledge(studies);
  const projects = studies.filter(item => slugs.some(slug => slug === item.slug));
  const keys = ['clients', 'nixos-pulse', 'availability',
    ...projects.flatMap(({ slug }) => [slug + '.stack', slug + '.status'])];
  const knowledge: Record<string, Pick<Fact, 'en' | 'actions'>> = {};
  for (const key of keys) {
    const fact = facts[key];
    if (fact) knowledge[key] = { en: fact.en, actions: fact.actions };
  }
  return { knowledge, studies: projects.map(({ slug, title }) => ({ slug, title })) };
}
