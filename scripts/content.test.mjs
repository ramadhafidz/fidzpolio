import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { parse, stringify } from 'yaml';
import { archivePage, archivePages, archivePath } from '../src/data/archive.ts';
import { loadPortfolio } from '../src/data/content.ts';
import { checkPublication, createCatalog } from '../src/data/publication.ts';
import { buildKnowledge, getChatContent, getStudyAnswers, validateKnowledge } from '../src/data/knowledge.ts';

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
  assert.deepEqual(archivePages(studies.length), [1, 2, 3, 4, 5]);
  assert.equal(archivePath(archivePage(11)), '/work/');
  assert.equal(archivePath(archivePage(12)), '/work/page/2/');
  assert.equal(archivePath(archivePage(49)), '/work/page/5/');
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

test('a role lists separate project actions and validates every contribution', t => {
  const { add, load } = fixture(t);
  add('projects/other', { ...project, title: 'Other' });
  const projects = [
    { project: 'example', label: 'Example', contribution: 'Built the app.' },
    { project: 'other', label: 'Other', contribution: 'Integrated checkout.' },
  ];
  const role = { ...base, title: 'Developer', description: 'Client apps', projects };
  add('experience/job', role);
  assert.deepEqual(buildKnowledge(load())['exp.job'].actions, [
    { type: 'project', slug: 'example' }, { type: 'project', slug: 'other' },
  ]);
  add('experience/job', { ...role, projects: [projects[0], projects[0]] });
  assert.throws(load, /List each project once/);
  add('experience/job', { ...role, link: { project: 'example', label: 'Example' } });
  assert.throws(load, /Use link or projects/);
  add('experience/job', role);
  add('projects/other', { published: false });
  assert.throws(load, /experience\/job.yaml: unknown or unpublished project "other"/);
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

test('chat knowledge syncs new published entries, skips drafts and catches invalid text', t => {
  const { add, load } = fixture(t);
  add('projects/new-app', { ...project, title: 'New App', featured: false, order: 20 });
  add('projects/draft-app', { published: false, title: 'Hidden Draft' });
  add('experience/new-role', {
    ...base, title: 'Intern', category: 'Internship', year: 2026,
    description: 'Built internal tools.', featured: false, order: 20,
    link: { project: 'new-app', label: 'View New App' },
  });
  add('playground/new-tool', {
    ...base, name: 'Pulse UI', category: 'Tools', year: 2026,
    description: 'A small status widget.', featured: false, order: 20,
  });
  const portfolio = load();
  const facts = buildKnowledge(portfolio);
  assert.equal(facts['project.new-app'].en, 'New App — Sample project.');
  assert.equal(facts['project.new-app.stack'].en, 'New App uses TypeScript.');
  assert.deepEqual(facts['exp.new-role'].actions, [{ type: 'project', slug: 'new-app' }]);
  assert.equal(facts['channel.new-tool'].en, 'Pulse UI (Tools, 2026): A small status widget.');
  assert.equal(Object.hasOwn(facts, 'project.draft-app'), false);
  const client = getChatContent(portfolio);
  assert.ok(client.studies.some(study => study.slug === 'new-app'));
  assert.ok(!client.knowledge['project.new-app.stack']);
  const answers = getStudyAnswers(facts, 'new-app');
  assert.deepEqual(Object.keys(answers), ['project.new-app.stack', 'project.new-app.status']);
  assert.equal(answers['project.new-app.stack'].en, facts['project.new-app.stack'].en);
  assert.deepEqual(getStudyAnswers(facts, 'draft-app'), {});
  const ok = validateKnowledge(portfolio);
  assert.deepEqual(ok.issues, []);
  assert.ok(ok.warnings.some(message => message.includes('projects/new-app.yaml')));
  assert.ok(ok.warnings.some(message => message.includes('playground/new-tool.yaml')));

  // Markup or URLs in YAML fail chat validation before deployment.
  add('projects/new-app', { ...project, title: 'New App', summary: 'See https://example.org for more.' });
  const bad = validateKnowledge(load());
  assert.ok(bad.issues.some(message => message.includes('"project.new-app"')));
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

test('drafts and private media never enter the release catalog or the static asset allowlist', t => {
  const { root, add } = fixture(t);
  const media = join(root, 'public', 'draft-only.png');
  mkdirSync(join(root, 'private'));
  writeFileSync(join(root, 'private', 'draft-only.png'), 'secret-marker');
  add('projects/draft', { published: false, title: 'secret-marker', media: { image: '/draft-only.png' } });
  assert.doesNotMatch(JSON.stringify(createCatalog(root)), /secret-marker|sample\.png|draft-only/);
  writeFileSync(media, 'secret-marker');
  assert.throws(() => checkPublication(root), /Unapproved public file/);
  assert.throws(() => createCatalog(root), /Unapproved public file/);
  rmSync(media);
  symlinkSync(join(root, 'private'), join(root, 'public', 'shortcut'), 'dir');
  assert.throws(() => checkPublication(root), /Unapproved public file/);
});

test('source edits, unpublishing and project slugs cannot leave stale or shadowed chat facts', t => {
  const { add, root, load } = fixture(t);
  for (const slug of ['contact', 'availability', 'clients', 'constructor']) {
    add('projects/' + slug, { ...project, title: 'New ' + slug });
  }
  const role = { ...base, title: 'Client', description: 'Current role', descriptionId: 'Pekerjaan sekarang' };
  add('experience/client-work', role);
  const { knowledge } = createCatalog(root);
  assert.match(knowledge['profile.contact'].en, /email/);
  assert.match(knowledge['project.contact'].en, /New contact/);
  assert.match(knowledge['profile.availability'].en, /freelance/);
  assert.match(knowledge['exp.client-work'].id, /Pekerjaan sekarang/);
  assert.ok(getChatContent(load()).knowledge['exp.client-work']);
  add('experience/client-work', { ...role, description: 'Updated role' });
  assert.match(createCatalog(root).knowledge['exp.client-work'].en, /Updated role/);
  add('experience/client-work', { published: false });
  add('projects/contact', { published: false });
  for (const data of [createCatalog(root), getChatContent(load())]) {
    assert.doesNotMatch(JSON.stringify(data), /exp\.client-work|project\.contact|New contact|Pekerjaan sekarang|ApproveIt|Recompia/);
  }
  const { studies } = load();
  assert.throws(() => buildKnowledge({ studies: [...studies, studies[0]] }), /Duplicate chat fact/);
});

test('CLI and release checks reject incompatible facts, private links and oversized slugs', t => {
  const { add, root } = fixture(t);
  const cli = command => execFileSync(process.execPath, [
    '--experimental-strip-types', resolve('scripts/content.mjs'), command,
  ], { cwd: root, stdio: 'pipe' });
  cli('catalog');
  assert.deepEqual(JSON.parse(readFileSync(join(root, 'build/chat-catalog.json'), 'utf8')),
    JSON.parse(JSON.stringify(createCatalog(root))));
  add('projects/example', { ...project, summary: 'Visit https://example.org' });
  for (const command of ['check', 'catalog']) assert.throws(() => cli(command), /fails wire validation/);
  assert.throws(() => readFileSync(join(root, 'build/chat-catalog.json')), /ENOENT/);
  for (const demoUrl of ['https://localhost', 'https://intranet.local', 'https://192.168.0.1', 'https://a:b@example.org']) {
    add('projects/example', { ...project, demoUrl });
    assert.throws(() => checkPublication(root), /public domain/);
  }
  add('projects/example', project);
  add('projects/' + 'a'.repeat(81), project);
  assert.throws(() => checkPublication(root), /80/);
});

test('collections require at least one featured entry and reject retired public media', t => {
  const { add, load, root } = fixture(t);
  add('projects/example', { ...project, featured: false });
  add('projects/other', { ...project, featured: false, order: 20 });
  assert.throws(load, /content\/projects: mark at least one published entry as featured/);
  add('projects/example', project);
  writeFileSync(join(root, 'public/crt-profile.gif'), 'retired');
  assert.throws(() => checkPublication(root), /Unapproved public file: public\/crt-profile\.gif/);
});
