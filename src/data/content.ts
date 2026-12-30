import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { z } from 'zod';
import { channelsPerPage } from './channels.ts';
import { slugPattern } from './chat.ts';

const text = z.string().trim().min(1);
export const contentSlug = z.string().regex(slugPattern);
const https = z.url({ protocol: /^https$/ });
const asset = z.string().regex(/^\/(?:[\w-]+\/)*[\w-]+(?:\.[\w-]+)+$/, 'Use a local path such as /projects/example.png');
const common = {
  published: z.literal(true),
  featured: z.boolean().default(false),
  order: z.int().nonnegative(),
  year: z.int().min(1900).max(9999).optional(),
  category: text,
};

export const projectPreviews = ['workflow', 'terminal', 'desktop', 'server', 'code-tree', 'ar-marker'] as const;
export const channelArts = ['profile', 'files', 'desktop', 'ar'] as const;

export const projectSchema = z.strictObject({
  ...common, title: text, status: text, stack: text, summary: text,
  preview: z.enum(projectPreviews).default('code-tree'),
  repo: https.optional(), demoUrl: https.optional(),
  media: z.strictObject({
    image: asset, alt: text, caption: text, placeholder: z.boolean().optional(),
    video: asset.optional(), captions: asset.optional(),
  }),
  notes: z.array(z.strictObject({ title: text, body: text })).min(1),
});

export const experienceSchema = z.strictObject({
  ...common, title: text, description: text,
  link: z.union([
    z.strictObject({ project: contentSlug, label: text }),
    z.strictObject({ href: https, label: text }),
  ]).optional(),
});

export const channelSchema = z.strictObject({
  ...common, name: text, description: text, status: text.optional(),
  art: z.enum(channelArts).default('desktop'),
  href: https.optional(), link: text.optional(),
}).refine(item => Boolean(item.href) === Boolean(item.link), 'Provide both href and link, or neither');

type Entry = { slug: string; featured: boolean; order: number };
export type ProjectPreview = typeof projectPreviews[number];
export type Study = z.infer<typeof projectSchema> & Entry;
export type Experience = z.infer<typeof experienceSchema> & Entry;
export type Channel = z.infer<typeof channelSchema> & Entry;
export type ProjectLink = Pick<Study, 'slug' | 'title'>;

function collection<T extends { order: number }>(root: string, folder: string, schema: z.ZodType<T>) {
  const dir = join(root, 'content', folder);
  const items: (T & { slug: string })[] = [];
  for (const file of readdirSync(dir).filter(name => name.endsWith('.yaml'))) {
    try {
      const id = contentSlug.parse(file.slice(0, -5));
      const data: unknown = parse(readFileSync(join(dir, file), 'utf8'));
      // Drafts can be incomplete. Missing or misspelled publication flags fail closed.
      if (!z.object({ published: z.boolean() }).parse(data).published) continue;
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

export function loadPortfolio(root = process.cwd()) {
  const studies = loadProjects(root);
  const experiences = collection(root, 'experience', experienceSchema);
  const experiments = collection(root, 'playground', channelSchema);
  function checkAsset(entry: string, path?: string) {
    if (path && !statSync(join(root, 'public', path), { throwIfNoEntry: false })?.isFile()) {
      throw new Error(`content/${entry}.yaml: missing public${path}`);
    }
  }
  for (const { slug, media } of studies) {
    checkAsset('projects/' + slug, media.image);
    checkAsset('projects/' + slug, media.video);
    checkAsset('projects/' + slug, media.captions);
  }

  const published = new Set(studies.map(study => study.slug));
  for (const { slug, link } of experiences) {
    if (link && 'project' in link && !published.has(link.project)) {
      throw new Error(`content/experience/${slug}.yaml: unknown or unpublished project "${link.project}"`);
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
