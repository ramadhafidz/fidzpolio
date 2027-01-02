#!/usr/bin/env node
// Local stdio MCP server for managing fidzpolio YAML content safely.
// Reuses the exact Zod 4 schemas and AI chat validators used by builds.
import { createHash, randomUUID } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import readline from 'node:readline';
import { parse, stringify } from 'yaml';
import { z } from 'zod';
import {
  channelArts,
  channelSchema,
  contentSlug,
  experienceSchema,
  assertRegularPath,
  publicationFlag,
  projectPreviews,
  projectSchema,
} from '../src/data/content.ts';
import { checkPublication } from '../src/data/publication.ts';

const instructions = 'Call content_schema before editing. Choose projects for product case studies, experience for roles and responsibilities, and playground for experiments. Check content_list for existing entries.';

const guidance = {
  projects: 'Work — Give each product its own case study and slug, including separate entries for ApproveIt and Aveiblox. Describe the problem, contribution, technical decisions and verified results. Separate deployed features from plans. Label mockups with media.placeholder. Keep archive additions unfeatured unless asked to feature them.',
  experience: 'Experience — Use a role as title, organization or context as category, and responsibilities as description. Omit unknown years. Use link for one destination or projects for separate contributions under one role. Never supply both. Each projects row needs a unique published project slug, label and contribution. The freelance role links to ApproveIt and Aveiblox separately. Keep chatDescription and descriptionId aligned with the rows.',
  playground: 'Playground — Describe a short experiment, the idea and what you tried. Credit teams and indicate private work. Examples include Profile GIF, ghiffarios, niri-dots and Raku. Use Work when the focus is a full technical case study, as with luma-dots.',
};

const collections = {
  projects: { schema: projectSchema, homepageLimit: 3 },
  experience: { schema: experienceSchema, homepageLimit: 3 },
  playground: { schema: channelSchema, homepageLimit: 4 },
};

const root = resolve(process.env.FIDZPOLIO_ROOT || process.cwd());

function safePath(collection, slug) {
  if (typeof collection !== 'string' || !Object.hasOwn(collections, collection)) {
    throw new Error('collection must be one of: projects, experience, playground');
  }
  const cleanSlug = contentSlug.parse(slug);
  const file = assertRegularPath(root, 'content', collection, cleanSlug + '.yaml');
  return { file, slug: cleanSlug };
}

function readRaw(collection, slug) {
  const { file, slug: cleanSlug } = safePath(collection, slug);
  if (!existsSync(file)) throw new Error(`Entry not found: content/${collection}/${cleanSlug}.yaml`);
  const yaml = readFileSync(file, 'utf8');
  const data = parse(yaml);
  const flag = publicationFlag.safeParse(data);
  const validation = flag.success && flag.data.published ? collections[collection].schema.safeParse(data) : flag;
  return { slug: cleanSlug, data, revision: revision(yaml), valid: validation.success,
    errors: validation.success ? [] : validation.error.issues };
}

function revision(yaml) {
  return yaml === null ? null : createHash('sha256').update(yaml).digest('hex');
}

function listAll(filterCollection) {
  const targets = filterCollection ? [filterCollection] : Object.keys(collections);
  const out = {};
  for (const name of targets) {
    if (!Object.hasOwn(collections, name)) throw new Error('Unknown collection: ' + name);
    const dir = assertRegularPath(root, 'content', name);
    if (!existsSync(dir)) { out[name] = []; continue; }
    out[name] = readdirSync(dir)
      .filter(file => file.endsWith('.yaml'))
      .sort()
      .map(file => {
        const { slug, data, valid } = readRaw(name, file.slice(0, -5));
        return {
          slug,
          published: data?.published === true,
          featured: Boolean(data?.featured),
          order: data?.order ?? null,
          year: data?.year ?? null,
          title: data?.title ?? data?.name ?? null,
          category: data?.category ?? null,
          ...(name === 'projects' ? { preview: data?.preview ?? 'code-tree' } : {}),
          ...(name === 'playground' ? { art: data?.art ?? 'desktop' } : {}),
          valid,
        };
      });
  }
  return out;
}

function mutate(args, deleting) {
  const { collection, dryRun = false, ifRevision } = args;
  const { file, slug } = safePath(collection, args.slug);
  if (typeof dryRun !== 'boolean') throw new Error('dryRun must be boolean');
  const location = `content/${collection}/${slug}.yaml`;
  const read = () => existsSync(file) ? readFileSync(file, 'utf8') : null;
  const lock = join(root, 'content', '.mcp-write.lock');
  // Serialize writers across stdio clients. Validation only sees the candidate
  // in memory, so a failed edit never touches a live entry.
  if (!dryRun) writeFileSync(lock, String(process.pid), { flag: 'wx' });
  try {
    const previous = read();
    if (deleting && previous === null) throw new Error('Entry not found: ' + location);
    if (ifRevision !== undefined && ifRevision !== revision(previous)) {
      throw new Error('Entry changed. Read the current revision before editing.');
    }
    if (!deleting) publicationFlag.parse(args.data);
    const yaml = deleting ? null : stringify(args.data);
    const { chat } = checkPublication(root, { collection, slug, yaml });
    if (dryRun) return { [deleting ? 'wouldDelete' : 'wouldSave']: location, safe: true,
      revision: revision(previous), warnings: chat.warnings };

    if (read() !== previous) throw new Error('Entry changed during validation.');
    if (deleting) {
      rmSync(file);
      return { deleted: location };
    }
    const temp = file + '.tmp-' + randomUUID();
    writeFileSync(temp, yaml, { flag: 'wx' });
    try {
      renameSync(temp, file);
    } finally {
      rmSync(temp, { force: true });
    }
    return { saved: location, published: args.data.published, revision: revision(yaml), warnings: chat.warnings };
  } finally {
    if (!dryRun) rmSync(lock, { force: true });
  }
}

const writeOptions = {
  dryRun: { type: 'boolean' },
  ifRevision: { type: ['string', 'null'], description: 'Revision from content_get or dry run. Null requires a new entry.' },
};

const tools = [
  {
    name: 'content_schema',
    description: 'Compare editorial guidance for Work, Experience and Playground. Return the exact Zod JSON Schemas, required fields, homepage limits, and preview/art presets for fidzpolio content collections.',
    inputSchema: {
      type: 'object',
      properties: {
        collection: { type: 'string', enum: ['projects', 'experience', 'playground'] },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'content_list',
    description: 'List all portfolio entries (including unpublished drafts) with featured/order/validation status.',
    inputSchema: {
      type: 'object',
      properties: {
        collection: { type: 'string', enum: ['projects', 'experience', 'playground'] },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'content_get',
    description: 'Read one content entry YAML and verify it against its schema.',
    inputSchema: {
      type: 'object',
      required: ['collection', 'slug'],
      properties: {
        collection: { type: 'string', enum: ['projects', 'experience', 'playground'] },
        slug: { type: 'string' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'content_upsert',
    description: 'Call content_schema first. Create or update one YAML content entry. Drafts (published: false) may be incomplete. Published entries must pass full schema, asset, cross-reference, and AI chat validation before being kept.',
    inputSchema: {
      type: 'object',
      required: ['collection', 'slug', 'data'],
      properties: {
        collection: { type: 'string', enum: ['projects', 'experience', 'playground'] },
        slug: { type: 'string' },
        data: { type: 'object' },
        ...writeOptions,
      },
      additionalProperties: false,
    },
  },
  {
    name: 'content_delete',
    description: 'Delete one YAML entry after checking cross-references and featured homepage minimums. Set dryRun: true to preview impact.',
    inputSchema: {
      type: 'object',
      required: ['collection', 'slug'],
      properties: {
        collection: { type: 'string', enum: ['projects', 'experience', 'playground'] },
        slug: { type: 'string' },
        ...writeOptions,
      },
      additionalProperties: false,
    },
  },
  {
    name: 'content_check',
    description: 'Validate all published collections, assets, cross-references, and AI chat facts.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
];

function callTool(name, args = {}) {
  const tool = tools.find(item => item.name === name);
  if (!tool || !args || typeof args !== 'object' || Array.isArray(args)
    || Object.keys(args).some(key => !Object.hasOwn(tool.inputSchema.properties, key))) {
    throw new Error('Unknown tool or invalid arguments');
  }
  if ('collection' in args && (typeof args.collection !== 'string' || !Object.hasOwn(collections, args.collection))) {
    throw new Error('Unknown collection');
  }
  switch (name) {
    case 'content_schema': {
      const targets = args.collection ? [args.collection] : Object.keys(collections);
      const schemas = {};
      for (const key of targets) {
        if (!Object.hasOwn(collections, key)) throw new Error('Unknown collection: ' + key);
        const jsonSchema = z.toJSONSchema(collections[key].schema, { unrepresentable: 'any' });
        schemas[key] = {
          guidance: guidance[key],
          homepageLimit: collections[key].homepageLimit,
          required: jsonSchema.required ?? [],
          jsonSchema,
        };
      }
      return {
        previewPresets: projectPreviews,
        channelArtPresets: channelArts,
        rules: [
          'Write public copy in English in the first person. Use project references in roles instead of repeating case studies.',
          'Default new unreviewed entries to published: false.',
          'Never include private IPs, internal hostnames, credentials, or unverified metrics.',
          'Do not put URLs or < > [ ] characters in text fields read by AI chat.',
          'Keep drafts outside public/. Stage only approved media in public/projects/ before publishing.',
        ],
        schemas,
      };
    }
    case 'content_list':
      return listAll(args.collection);
    case 'content_get':
      return { collection: args.collection, ...readRaw(args.collection, args.slug) };
    case 'content_upsert':
    case 'content_delete':
      return mutate(args, name === 'content_delete');
    case 'content_check': {
      const { portfolio, chat } = checkPublication(root);
      return {
        projects: { published: portfolio.studies.length, homepage: portfolio.selected.map(p => p.slug) },
        experience: { published: portfolio.experiences.length, homepage: portfolio.records.map(p => p.slug) },
        playground: { published: portfolio.experiments.length, homepage: portfolio.channels.map(p => p.slug) },
        chat: { validatedFacts: chat.count, issues: chat.issues, warnings: chat.warnings },
      };
    }
    default:
      throw new Error('Unknown tool: ' + name);
  }
}

function send(message) {
  process.stdout.write(JSON.stringify(message) + '\n');
}

const rl = readline.createInterface({ input: process.stdin, crlfDelay: Infinity });
rl.on('line', line => {
  if (!line.trim()) return;
  let msg;
  try {
    msg = JSON.parse(line);
  } catch {
    return send({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } });
  }
  if (!msg || typeof msg !== 'object' || Array.isArray(msg)) {
    return send({ jsonrpc: '2.0', id: null, error: { code: -32600, message: 'Invalid Request' } });
  }
  if (msg.id === undefined) return; // Notification
  try {
    if (msg.method === 'initialize') {
      return send({
        jsonrpc: '2.0',
        id: msg.id,
        result: {
          instructions,
          protocolVersion: '2024-11-05',
          capabilities: { tools: {} },
          serverInfo: { name: 'fidzpolio-content', version: '1.0.0' },
        },
      });
    }
    if (msg.method === 'ping') return send({ jsonrpc: '2.0', id: msg.id, result: {} });
    if (msg.method === 'tools/list') return send({ jsonrpc: '2.0', id: msg.id, result: { tools } });
    if (msg.method === 'tools/call') {
      try {
        const result = callTool(msg.params?.name, msg.params?.arguments);
        return send({
          jsonrpc: '2.0',
          id: msg.id,
          result: { content: [{ type: 'text', text: JSON.stringify(result, null, 2) }] },
        });
      } catch (error) {
        return send({
          jsonrpc: '2.0',
          id: msg.id,
          result: { isError: true, content: [{ type: 'text', text: error instanceof Error ? error.message : String(error) }] },
        });
      }
    }
    return send({ jsonrpc: '2.0', id: msg.id, error: { code: -32601, message: 'Method not found' } });
  } catch (error) {
    return send({ jsonrpc: '2.0', id: msg.id, error: { code: -32603, message: error instanceof Error ? error.message : String(error) } });
  }
});
