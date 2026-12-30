import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import type { createCatalog } from '../src/data/publication.ts';

type Catalog = ReturnType<typeof createCatalog>;

// The container has only the validated snapshot. Local development always
// reads the current YAML, even after packaging a previous release.
const catalog: Catalog = process.env.CHAT_CATALOG_FILE
  ? JSON.parse(readFileSync(process.env.CHAT_CATALOG_FILE, 'utf8'))
  : (await import('../src/data/publication.ts')).createCatalog(resolve(import.meta.dirname, '..'));

export const { studies, knowledge } = catalog;
export const studySlugs = new Set(studies.map(study => study.slug));
