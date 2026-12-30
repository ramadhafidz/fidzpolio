import { resolve } from 'node:path';
import { loadPortfolio } from '../src/data/content.ts';
import { buildKnowledge } from '../src/data/knowledge.ts';

export const portfolio = loadPortfolio(resolve(import.meta.dirname, '..'));
export const studies = portfolio.studies;
export const studySlugs = new Set(studies.map(study => study.slug));
export const knowledge = buildKnowledge(portfolio);
