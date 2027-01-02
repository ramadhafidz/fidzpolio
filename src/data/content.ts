import { lstatSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { z } from 'zod';
import { channelsPerPage } from './channels.ts';
import { slugPattern } from './chat.ts';

const text = z.string().trim().min(1);
export const contentSlug = z.string().max(80).regex(slugPattern);
const https = z.url({ protocol: /^https$/ }).refine(value => {
  if (!URL.canParse(value)) return false;
  const { hostname, username, password } = new URL(value);
  return !username && !password && hostname.replace(/\.$/, '').includes('.') && !hostname.startsWith('[')
    && !/^([0-9]+\.){3}[0-9]+$/.test(hostname)
    && !/\.(localhost|local|internal|lan|home|private)\.?$/i.test(hostname);
}, 'Use an HTTPS URL with a public domain and no credentials');
const asset = z.string().regex(/^\/(?:[\w-]+\/)*[\w-]+(?:\.[\w-]+)+$/, 'Use a local path such as /projects/example.png');
const common = {
  published: z.literal(true),
  featured: z.boolean().default(false),
  order: z.int().nonnegative(),
  year: z.int().min(1900).max(9999).optional(),
  category: text,
};

export const projectPreviews = ['workflow', 'terminal', 'desktop', 'server', 'code-tree', 'ar-marker', 'payment'] as const;
export const channelArts = ['profile', 'files', 'desktop', 'ar'] as const;

export const projectSchema = z.strictObject({
  ...common, title: text, status: text, stack: text, summary: text,
  highlights: z.strictObject({ contribution: text, outcome: text }).optional(),
  chat: z.strictObject({
    summaryEn: text.optional(), detailEn: text.optional(),
    summaryId: text, statusId: text, detailId: text, noteTitle: text, statusNote: text.optional(),
  }).optional(),
  preview: z.enum(projectPreviews).default('code-tree'),
  repo: https.optional(), demoUrl: https.optional(),
  media: z.strictObject({
    image: asset.regex(/\.(png|jpe?g|gif|webp|avif)$/i), alt: text, caption: text, placeholder: z.boolean().optional(),
    video: asset.regex(/\.(mp4|webm)$/i).optional(), captions: asset.regex(/\.vtt$/i).optional(),
  }),
  notes: z.array(z.strictObject({ title: text, body: text })).min(1),
});

export const experienceSchema = z.strictObject({
  ...common, title: text, description: text, chatDescription: text.optional(), descriptionId: text.optional(),
  link: z.union([
    z.strictObject({ project: contentSlug, label: text }),
    z.strictObject({ href: https, label: text }),
  ]).optional(),
  projects: z.array(z.strictObject({
    project: contentSlug, label: text, contribution: text,
  })).min(1).max(6).optional(),
}).refine(entry => !entry.projects || !entry.link, 'Use link or projects, not both')
  .refine(({ projects }) => !projects || new Set(projects.map(p => p.project)).size === projects.length,
    'List each project once per role');

export const channelSchema = z.strictObject({
  ...common, name: text, description: text, chatDescription: text.optional(), descriptionId: text.optional(), status: text.optional(),
  art: z.enum(channelArts).default('desktop'),
  href: https.optional(), link: text.optional(),
}).refine(item => Boolean(item.href) === Boolean(item.link), 'Provide both href and link, or neither');

type Entry = { slug: string; featured: boolean; order: number };
export type ProjectPreview = typeof projectPreviews[number];
export type Study = z.infer<typeof projectSchema> & Entry;
export type Experience = z.infer<typeof experienceSchema> & Entry;
export type Channel = z.infer<typeof channelSchema> & Entry;
export type ProjectLink = Pick<Study, 'slug' | 'title'>;

export function experienceProjectSlugs({ link, projects }: Experience) {
  if (projects) return projects.map(({ project }) => project);
  return link && 'project' in link ? [link.project] : [];
}

export type ContentChange = { collection: string; slug: string; yaml: string | null };
export const publicationFlag = z.object({ published: z.boolean() });

export function assertRegularPath(root: string, ...parts: string[]) {
  let path = root;
  for (const part of parts) {
    path = join(path, part);
    if (lstatSync(path, { throwIfNoEntry: false })?.isSymbolicLink()) {
      throw new Error('Symbolic links are not supported: ' + path);
    }
  }
  return path;
}

function collection<T extends { order: number }>(root: string, folder: string, schema: z.ZodType<T>, change?: ContentChange) {
  const dir = assertRegularPath(root, 'content', folder);
  const files = new Set(readdirSync(dir).filter(name => name.endsWith('.yaml')));
  const candidate = change?.collection === folder ? change : undefined;
  if (candidate) files.add(candidate.slug + '.yaml');
  const items: (T & { slug: string })[] = [];
  for (const file of files) {
    try {
      const id = contentSlug.parse(file.slice(0, -5));
      const path = assertRegularPath(dir, file);
      const yaml = candidate?.slug === id ? candidate.yaml : readFileSync(path, 'utf8');
      if (yaml === null) continue;
      const data: unknown = parse(yaml);
      // Drafts can be incomplete. Missing or misspelled publication flags fail closed.
      if (!publicationFlag.parse(data).published) continue;
      items.push({ ...schema.parse(data), slug: id });
    } catch (error) {
      throw new Error(`content/${folder}/${file}: ${error instanceof Error ? error.message : error}`);
    }
  }
  return items.sort((a, b) => a.order - b.order || a.slug.localeCompare(b.slug, 'en'));
}

export function loadProjects(root = process.cwd()) {
  return collection(root, 'projects', projectSchema);
}

function featured<T extends Entry>(items: T[], limit: number, folder: string) {
  const picks = items.filter(entry => entry.featured).slice(0, limit);
  if (!picks.length) throw new Error(`content/${folder}: mark at least one published entry as featured`);
  return picks;
}

export function loadPortfolio(root = process.cwd(), change?: ContentChange) {
  const studies = collection(root, 'projects', projectSchema, change);
  const experiences = collection(root, 'experience', experienceSchema, change);
  const experiments = collection(root, 'playground', channelSchema, change);
  function checkAsset(entry: string, path?: string) {
    if (path && !lstatSync(assertRegularPath(root, 'public', ...path.slice(1).split('/')), { throwIfNoEntry: false })?.isFile()) {
      throw new Error(`content/${entry}.yaml: missing public${path}`);
    }
  }
  for (const { slug, media } of studies) {
    checkAsset('projects/' + slug, media.image);
    checkAsset('projects/' + slug, media.video);
    checkAsset('projects/' + slug, media.captions);
  }

  const published = new Set(studies.map(study => study.slug));
  for (const entry of experiences) {
    for (const project of experienceProjectSlugs(entry)) {
      if (!published.has(project)) {
        throw new Error(`content/experience/${entry.slug}.yaml: unknown or unpublished project "${project}"`);
      }
    }
  }
  // Reserve the first slots for the curated picks, then follow editorial order.
  const picks = featured(experiments, channelsPerPage, 'playground');
  const lineup = [...picks, ...experiments.filter(item => !picks.includes(item))];
  return {
    studies, experiences, experiments, lineup,
    // Keep the editorial order within each year and for entries without dates.
    timeline: experiences.toSorted((a, b) => (b.year ?? 0) - (a.year ?? 0)),
    selected: featured(studies, 3, 'projects'),
    records: featured(experiences, 3, 'experience'),
    channels: lineup.slice(0, channelsPerPage),
  };
}
