import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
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

  const schema = await client.tool('content_schema', {});
  assert.equal(schema.isError, false);
  assert.ok(schema.data.previewPresets.includes('workflow'));
  assert.ok(schema.data.schemas.projects.required.includes('summary'));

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

  // Invalid URL in AI-chat-facing summary rolls back automatically.
  const badChat = await client.tool('content_upsert', {
    collection: 'projects',
    slug: 'bad-url',
    data: { ...project, summary: 'Visit https://example.org today.' },
  });
  assert.equal(badChat.isError, true);

  const afterRollback = await client.tool('content_list', { collection: 'projects' });
  assert.equal(afterRollback.data.projects.some(entry => entry.slug === 'bad-url'), false);

  // Deleting a referenced project is rejected.
  const blockedDelete = await client.tool('content_delete', { collection: 'projects', slug: 'example' });
  assert.equal(blockedDelete.isError, true);
  assert.match(blockedDelete.data, /referenced by experience\/job\.yaml/);

  // Dry-run and actual delete on unreferenced draft succeed.
  const dry = await client.tool('content_delete', { collection: 'projects', slug: 'wip-app', dryRun: true });
  assert.equal(dry.data.safe, true);
  const del = await client.tool('content_delete', { collection: 'projects', slug: 'wip-app' });
  assert.equal(del.isError, false);

  const check = await client.tool('content_check', {});
  assert.equal(check.isError, false);
  assert.deepEqual(check.data.chat.issues, []);
});
