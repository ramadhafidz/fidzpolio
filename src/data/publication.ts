import { readdirSync } from 'node:fs';
import { join } from 'node:path';
import { assertRegularPath, loadPortfolio, type ContentChange, type Study } from './content.ts';
import { validateKnowledge } from './knowledge.ts';

// Next exports all of public/, even files no page links to. Only these site-wide
// files and media explicitly referenced by a published study may ship.
const siteAssets = [
  'portraits/hafidz.webp', 'portraits/hafidz-smile.webp',
  '_headers', 'Hafidz-Ramadhan-CV.pdf', 'og.png',
  'cursors/arrow.svg', 'cursors/hand.svg', 'cursors/open.svg', 'cursors/spark.svg', 'cursors/zoom.svg',
];

function checkPublicFiles(root: string, studies: Study[]) {
  const allowed = new Set(siteAssets);
  for (const { media } of studies) {
    for (const path of [media.image, media.video, media.captions]) {
      if (path) allowed.add(path.slice(1));
    }
  }
  const dir = assertRegularPath(root, 'public');
  function visit(prefix: string) {
    for (const item of readdirSync(join(dir, prefix), { withFileTypes: true })) {
      const path = prefix + item.name;
      if (item.isDirectory()) visit(path + '/');
      else if (!item.isFile() || !allowed.has(path)) {
        throw new Error(`Unapproved public file: public/${path}. Move private or unused media outside public/.`);
      }
    }
  }
  visit('');
}

// The CLI, Next render, MCP candidate and chat release all share this gate.
export function checkPublication(root = process.cwd(), change?: ContentChange) {
  const portfolio = loadPortfolio(root, change);
  checkPublicFiles(root, portfolio.studies);
  const chat = validateKnowledge(portfolio);
  if (chat.issues.length) throw new Error(chat.issues.join('\n'));
  return { portfolio, chat };
}

export function createCatalog(root: string) {
  const { portfolio, chat } = checkPublication(root);
  return {
    studies: portfolio.studies.map(({ slug, title }) => ({ slug, title })),
    knowledge: chat.knowledge,
  };
}
