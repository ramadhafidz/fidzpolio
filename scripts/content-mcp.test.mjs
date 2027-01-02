import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { stringify } from 'yaml';

const base = { published: true, featured: true, order: 10, category: 'Test' };
const project = {
  ...base, title: 'Example', status: 'Prototype', stack: 'TypeScript', summary: 'Sample project.',
  preview: 'workflow',
  media: { image: '/sample.png', alt: 'Sample image', caption: 'Sample' },
  notes: [{ title: 'Design', body: 'Sample note.' }],
};

function setupTempRoot(t) {
  const root = mkdtempSync(join(tmpdir(), 'fidzpolio-mcp-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  for (const folder of ['projects', 'experience', 'playground']) {
    mkdirSync(join(root, 'content', folder), { recursive: true });
  }
  mkdirSync(join(root, 'public'));
  writeFileSync(join(root, 'public/sample.png'), '');
  writeFileSync(join(root, 'content/projects/example.yaml'), stringify(project));
  writeFileSync(join(root, 'content/experience/job.yaml'), stringify({
    ...base, title: 'Job', description: 'Role', link: { project: 'example', label: 'View' },
  }));
  writeFileSync(join(root, 'content/playground/demo.yaml'), stringify({
    ...base, name: 'Demo', description: 'Demo', art: 'profile',
  }));
  return root;
}

function mcpClient(root) {
  const proc = spawn(process.execPath, ['--experimental-strip-types', resolve('scripts/content-mcp.mjs')], {
    env: { ...process.env, FIDZPOLIO_ROOT: root },
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  let seq = 0;
  let buffer = '';
  const pending = new Map();
  proc.stdout.on('data', chunk => {
    buffer += chunk.toString();
    let idx;
    while ((idx = buffer.indexOf('\n')) >= 0) {
      const line = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 1);
      if (!line.trim()) continue;
      const msg = JSON.parse(line);
      pending.get(msg.id)?.res(msg);
      pending.delete(msg.id);
    }
  });
  proc.once('error', error => {
    for (const { rej } of pending.values()) rej(error);
    pending.clear();
  });
  const call = (method, params) => new Promise((res, rej) => {
    const id = ++seq;
    pending.set(id, { res, rej });
    proc.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
  });
  const tool = async (name, args) => {
    const response = await call('tools/call', { name, arguments: args });
    const text = response.result.content[0].text;
    return { isError: Boolean(response.result.isError), data: response.result.isError ? text : JSON.parse(text) };
  };
  return { call, tool, close: () => proc.kill() };
}

test('MCP server exposes Zod schemas, lists entries, safely upserts, and blocks bad deletes/paths', async t => {
  const root = setupTempRoot(t);
  const client = mcpClient(root);
  t.after(() => client.close());

  const init = await client.call('initialize', {});
  assert.equal(init.result.serverInfo.name, 'fidzpolio-content');

  assert.match(init.result.instructions, /content_schema/);
  const schema = await client.tool('content_schema', {});
  assert.equal(schema.isError, false);
  assert.ok(schema.data.previewPresets.includes('workflow'));
  assert.ok(schema.data.schemas.projects.required.includes('summary'));

  assert.match(schema.data.schemas.projects.guidance, /case study/);
  assert.match(schema.data.schemas.playground.guidance, /experiment/);
  const role = await client.tool('content_schema', { collection: 'experience' });
  assert.deepEqual(Object.keys(role.data.schemas), ['experience']);
  const experience = role.data.schemas.experience;
  assert.match(experience.guidance, /role/);
  assert.match(experience.guidance, /ApproveIt and Aveiblox/);
  assert.deepEqual(experience.jsonSchema.properties.projects.items.required, ['project', 'label', 'contribution']);

  const list = await client.tool('content_list', {});
  assert.equal(list.data.projects[0].slug, 'example');

  // Draft upsert works even when incomplete.
  const draft = await client.tool('content_upsert', {
    collection: 'projects', slug: 'wip-app', data: { published: false, title: 'WIP' },
  });
  assert.equal(draft.isError, false);

  // Path traversal is blocked.
  const badSlug = await client.tool('content_upsert', {
    collection: 'projects', slug: '../evil', data: { published: false },
  });
  assert.equal(badSlug.isError, true);

  // Invalid URL in AI-chat-facing summary is rejected before saving.
  const badChat = await client.tool('content_upsert', {
    collection: 'projects',
    slug: 'bad-url',
    data: { ...project, summary: 'Visit https://example.org today.' },
  });
  assert.equal(badChat.isError, true);

  const afterRejection = await client.tool('content_list', { collection: 'projects' });
  assert.equal(afterRejection.data.projects.some(entry => entry.slug === 'bad-url'), false);

  // Deleting a referenced project is rejected.
  const blockedDelete = await client.tool('content_delete', { collection: 'projects', slug: 'example' });
  assert.equal(blockedDelete.isError, true);
  assert.match(blockedDelete.data, /experience\/job\.yaml: unknown or unpublished project/);

  // Dry-run and actual delete on unreferenced draft succeed.
  const dry = await client.tool('content_delete', { collection: 'projects', slug: 'wip-app', dryRun: true });
  assert.equal(dry.data.safe, true);
  const del = await client.tool('content_delete', { collection: 'projects', slug: 'wip-app' });
  assert.equal(del.isError, false);

  const check = await client.tool('content_check', {});
  assert.equal(check.isError, false);
  assert.deepEqual(check.data.chat.issues, []);
});

test('dry runs and writes enforce the same portfolio rules without touching invalid entries', async t => {
  const root = setupTempRoot(t);
  const client = mcpClient(root);
  t.after(() => client.close());
  const target = { collection: 'experience', slug: 'job' };
  const path = join(root, 'content/experience/job.yaml');
  const original = readFileSync(path, 'utf8');
  for (const dryRun of [true, false]) {
    const deletion = await client.tool('content_delete', { ...target, dryRun });
    assert.equal(deletion.isError, true);
    assert.match(deletion.data, /at least one published entry/);
    const edit = await client.tool('content_upsert', {
      ...target, dryRun, data: { ...base, title: 'Job', description: 'Visit https://example.org' },
    });
    assert.equal(edit.isError, true);
    assert.match(edit.data, /fails wire validation/);
    assert.equal(readFileSync(path, 'utf8'), original);
  }
  const preview = await client.tool('content_upsert', {
    ...target, dryRun: true, data: { ...base, title: 'New job', description: 'Updated' },
  });
  assert.equal(preview.data.safe, true);
  assert.equal(readFileSync(path, 'utf8'), original);
  const changed = stringify({ ...base, title: 'Edited outside MCP', description: 'Updated' });
  writeFileSync(path, changed);
  const conflict = await client.tool('content_upsert', {
    ...target, ifRevision: preview.data.revision, data: { ...base, title: 'New job', description: 'Updated' },
  });
  assert.match(conflict.data, /Entry changed/);
  assert.equal(readFileSync(path, 'utf8'), changed);
});

test('missing publication flags are invalid and symlinks are never read as entries', async t => {
  const root = setupTempRoot(t);
  const client = mcpClient(root);
  t.after(() => client.close());
  const folder = join(root, 'content/experience');
  const target = { collection: 'experience', slug: 'other' };
  const path = join(folder, 'other.yaml');
  writeFileSync(path, 'publshed: false');
  assert.equal((await client.tool('content_get', target)).data.valid, false);
  const list = await client.tool('content_list', { collection: 'experience' });
  assert.equal(list.data.experience.find(item => item.slug === target.slug).valid, false);
  rmSync(path);
  symlinkSync(join(folder, 'job.yaml'), path);
  assert.match((await client.tool('content_get', target)).data, /Symbolic links/);
  assert.match((await client.tool('content_delete', target)).data, /Symbolic links/);
});

test('silent npm MCP command keeps stdout pure JSON-RPC and honors create-only and write locks', async t => {
  const root = setupTempRoot(t);
  const npm = process.platform === 'win32' ? 'npm.cmd' : 'npm';
  const proc = spawn(npm, ['run', '--silent', 'content:mcp'], {
    env: { ...process.env, FIDZPOLIO_ROOT: root },
    stdio: ['pipe', 'pipe', 'pipe'],
  });
  t.after(() => proc.kill());
  const raw = await new Promise((res, rej) => {
    let out = '';
    proc.stdout.on('data', chunk => {
      out += chunk.toString();
      if (out.includes('\n')) res(out);
    });
    proc.once('error', rej);
    proc.once('exit', code => {
      if (!out.includes('\n')) rej(new Error(`content:mcp exited early (${code}): ${out}`));
    });
    proc.stdin.write(JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: {} }) + '\n');
  });
  const lines = raw.trim().split('\n');
  assert.equal(lines.length, 1);
  assert.equal(JSON.parse(lines[0]).result.serverInfo.name, 'fidzpolio-content');
  proc.kill();

  const client = mcpClient(root);
  t.after(() => client.close());
  const overwrite = await client.tool('content_upsert', {
    collection: 'projects', slug: 'example', ifRevision: null, data: { published: false, title: 'Overwrite' },
  });
  assert.equal(overwrite.isError, true);
  assert.match(overwrite.data, /Entry changed/);
  const fresh = await client.tool('content_upsert', {
    collection: 'projects', slug: 'brand-new', ifRevision: null, data: { published: false, title: 'Fresh' },
  });
  assert.equal(fresh.isError, false);

  const lock = join(root, 'content/.mcp-write.lock');
  const jobPath = join(root, 'content/experience/job.yaml');
  const before = readFileSync(jobPath, 'utf8');
  writeFileSync(lock, '999999');
  try {
    const blockedEdit = await client.tool('content_upsert', {
      collection: 'experience', slug: 'job', data: { ...base, title: 'Blocked', description: 'Blocked' },
    });
    const blockedDelete = await client.tool('content_delete', { collection: 'experience', slug: 'job' });
    assert.equal(blockedEdit.isError, true);
    assert.match(blockedEdit.data, /EEXIST/);
    assert.equal(blockedDelete.isError, true);
    assert.match(blockedDelete.data, /EEXIST/);
    assert.equal(readFileSync(lock, 'utf8'), '999999');
    assert.equal(readFileSync(jobPath, 'utf8'), before);
  } finally {
    rmSync(lock, { force: true });
  }
});
