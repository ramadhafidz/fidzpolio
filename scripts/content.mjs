import { writeFileSync } from 'node:fs';
import { stringify } from 'yaml';
import { contentSlug, loadPortfolio } from '../src/data/content.ts';

const [command, folder, slug] = process.argv.slice(2);
const templates = {
  projects: {
    title: '', status: '', stack: '', summary: '',
    media: { image: '', alt: '', caption: '', placeholder: true },
    notes: [{ title: '', body: '' }],
  },
  experience: { title: '', description: '' },
  playground: { name: '', description: '', art: 'desktop' },
};

try {
  if (command === 'new') {
    if (!Object.hasOwn(templates, folder) || !contentSlug.safeParse(slug).success) {
      throw new Error('Use npm run content:new -- <projects|experience|playground> <lowercase-slug>');
    }
    const file = 'content/' + folder + '/' + slug + '.yaml';
    const draft = { published: false, featured: false, order: 100, category: '', ...templates[folder] };
    writeFileSync(file, stringify(draft), { flag: 'wx' });
    console.log('Created draft', file);
  } else {
    const { studies, experiences, experiments, selected, records, channels } = loadPortfolio();
    for (const [name, all, picks] of [
      ['Projects', studies, selected], ['Experience', experiences, records], ['Playground', experiments, channels],
    ]) {
      console.log(name, '—', all.length, 'published · Homepage →', picks.map(item => item.slug).join(', '));
      const extra = all.filter(item => item.featured && !picks.includes(item));
      if (extra.length) console.warn('Outside homepage limit →', extra.map(item => item.slug).join(', '));
    }
  }
} catch (error) {
  console.error(error.code === 'EEXIST' ? 'Already exists — ' + error.path : error.message);
  process.exitCode = 1;
}
