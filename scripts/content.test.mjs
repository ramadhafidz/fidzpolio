import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { parse, stringify } from 'yaml';
import { loadPortfolio } from '../src/data/content.ts';

const base = { published: true, featured: true, order: 10, category: 'Test' };
const project = {
  ...base, title: 'Example', status: 'Prototype', stack: 'TypeScript', summary: 'Sample project.',
  media: { image: '/sample.png', alt: 'Sample image', caption: 'Sample' },
  notes: [{ title: 'Design', body: 'Sample note.' }],
};

function fixture(t) {
  const root = mkdtempSync(join(tmpdir(), 'fidzpolio-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const folder of ['projects', 'experience', 'playground']) {
    mkdirSync(join(root, 'content', folder), { recursive: true });
  }
  mkdirSync(join(root, 'public'));
  writeFileSync(join(root, 'public/sample.png'), '');
  const add = (file, item) => writeFileSync(join(root, 'content', file + '.yaml'), stringify(item));
  add('projects/example', project);
  add('experience/job', { ...base, title: 'Job', description: 'Role' });
  add('playground/demo', { ...base, name: 'Demo', description: 'Demo' });
  return { add, load: () => loadPortfolio(root), root };
}

test('50 entries per collection keep homepage limits and sort by order then slug', t => {
  const { add, load } = fixture(t);
  for (let i = 1; i < 50; i++) {
    const settings = { ...base, order: i === 49 ? 2 : i, featured: i !== 1 };
    add('projects/item-' + i, { ...project, ...settings });
    add('experience/job-' + i, { ...settings, title: 'Job', description: 'Role' });
    add('playground/item-' + i, { ...settings, name: 'Demo', description: 'Demo' });
  }
  const { studies, selected, experiences, records, experiments, channels } = load();
  assert.deepEqual([studies.length, experiences.length, experiments.length], [50, 50, 50]);
  assert.deepEqual(selected.map(item => item.slug), ['item-2', 'item-49', 'item-3']);
  assert.deepEqual(records.map(item => item.slug), ['job-2', 'job-49', 'job-3']);
  assert.deepEqual(channels.map(item => item.slug), ['item-2', 'item-49', 'item-3', 'item-4']);
});

test('timeline groups newest years first without reordering the homepage', t => {
  const { add, load } = fixture(t);
  const role = { ...base, title: 'Role', description: 'Work' };
  add('experience/previous', { ...role, order: 1, year: 2022 });
  add('experience/second', { ...role, year: 2025, featured: false });
  add('experience/first', { ...role, year: 2025, featured: false });
  add('experience/latest', { ...role, year: 2025, order: 2 });
  add('experience/other', { ...role, order: 3, featured: false });
  add('experience/draft', { published: false, year: 2026 });
  const { timeline, records } = load();
  assert.deepEqual(timeline.map(entry => entry.slug), ['latest', 'first', 'second', 'previous', 'other', 'job']);
  assert.deepEqual(records.map(entry => entry.slug), ['previous', 'latest', 'job']);
});

test('playground lineup keeps featured picks first and excludes drafts', t => {
  const { add, load } = fixture(t);
  const item = { ...base, name: 'Channel', description: 'Experiment' };
  add('playground/draft', { ...item, published: false, order: 0 });
  add('playground/extra-first', { ...item, featured: false, order: 1 });
  add('playground/pick-last', { ...item, order: 20 });
  add('playground/pick-a', { ...item, order: 5 });
  add('playground/pick-b', { ...item, order: 5 });
  add('playground/extra-late', { ...item, featured: false, order: 30 });
  const { lineup, channels } = load();
  assert.deepEqual(lineup.map(entry => entry.slug), [
    'pick-a', 'pick-b', 'demo', 'pick-last', 'extra-first', 'extra-late',
  ]);
  assert.deepEqual(channels.map(entry => entry.slug), ['pick-a', 'pick-b', 'demo', 'pick-last']);
});

test('drafts can be incomplete and cannot become public link targets', t => {
  const { add, load } = fixture(t);
  add('projects/draft', { published: false, featured: true, order: 0 });
  assert.deepEqual(load().studies.map(item => item.slug), ['example']);
  add('experience/job', { ...base, title: 'Job', description: 'Role', link: { project: 'draft', label: 'View' } });
  assert.throws(load, /experience\/job.yaml: unknown or unpublished project/);
});

test('invalid media, URLs and publication flags report the offending filename', t => {
  const { add, load } = fixture(t);
  for (const patch of [
    { media: { ...project.media, image: '/missing.png' } },
    { media: { ...project.media, image: '/../private.png' } },
    { demoUrl: 'javascript:alert(1)' }, { published: 'false' }, { featued: true },
  ]) {
    add('projects/example', { ...project, ...patch });
    assert.throws(load, /projects\/example.yaml/);
  }
});

test('the draft command cannot overwrite an entry or escape its collection', t => {
  const { root, load } = fixture(t);
  const create = slug => execFileSync(process.execPath, [
    '--experimental-strip-types', resolve('scripts/content.mjs'), 'new', 'projects', slug,
  ], { cwd: root, stdio: 'pipe' });
  create('new-entry');
  assert.equal(parse(readFileSync(join(root, 'content/projects/new-entry.yaml'), 'utf8')).published, false);
  assert.throws(() => create('example'), /Already exists/);
  assert.throws(() => create('../bad'), /lowercase-slug/);
  assert.equal(load().studies.length, 1);
});
