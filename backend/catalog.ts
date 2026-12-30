import { resolve } from 'node:path';
import { loadProjects } from '../src/data/content.ts';
import { buildKnowledge } from '../src/data/knowledge.ts';

export const studies = loadProjects(resolve(import.meta.dirname, '..'));
export const knowledge = buildKnowledge(studies);
