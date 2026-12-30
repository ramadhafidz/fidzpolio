#!/usr/bin/env node
// Local stdio MCP server for managing fidzpolio YAML content safely.
// Reuses the exact Zod 4 schemas and AI chat validators used by builds.
import { existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import readline from 'node:readline';
import { parse, stringify } from 'yaml';
import { z } from 'zod';
import {
  channelArts,
  channelSchema,
  contentSlug,
  experienceSchema,
  loadPortfolio,
  projectPreviews,
  projectSchema,
} from '../src/data/content.ts';
import { validateKnowledge } from '../src/data/knowledge.ts';

const collections = {
  projects: { schema: projectSchema, homepageLimit: 3 },
  experience: { schema: experienceSchema, homepageLimit: 3 },
  playground: { schema: channelSchema, homepageLimit: 4 },
};

const root = resolve(process.env.FIDZPOLIO_ROOT || process.cwd());

function safePath(collection, slug) {
  if (!Object.hasOwn(collections, collection)) {
    throw new Error('collection must be one of: projects, experience, playground');
  }
  const cleanSlug = contentSlug.parse(slug);
  const base = resolve(root, 'content', collection);
  const file = resolve(base, cleanSlug + '.yaml');
  if (!file.startsWith(base + sep)) throw new Error('Path traversal blocked');
  return { file, slug: cleanSlug };
}

function readRaw(collection, slug) {
  const { file, slug: cleanSlug } = safePath(collection, slug);
  if (!existsSync(file)) throw new Error(`Entry not found: content/${collection}/${cleanSlug}.yaml`);
  return { file, slug: cleanSlug, data: parse(readFileSync(file, 'utf8')) };
}

function listAll(filterCollection) {
  const targets = filterCollection ? [filterCollection] : Object.keys(collections);
  const out = {};
  for (const name of targets) {
    if (!Object.hasOwn(collections, name)) throw new Error('Unknown collection: ' + name);
    const dir = join(root, 'content', name);
    if (!existsSync(dir)) { out[name] = []; continue; }
    out[name] = readdirSync(dir)
      .filter(file => file.endsWith('.yaml'))
      .sort()
      .map(file => {
        const slug = file.slice(0, -5);
        const data = parse(readFileSync(join(dir, file), 'utf8'));
        const isPublished = data?.published === true;
        const parsed = isPublished ? collections[name].schema.safeParse(data) : null;
        return {
          slug,
          published: Boolean(isPublished),
          featured: Boolean(data?.featured),
          order: data?.order ?? null,
          year: data?.year ?? null,
          title: data?.title ?? data?.name ?? null,
          category: data?.category ?? null,
          ...(name === 'projects' ? { preview: data?.preview ?? 'code-tree' } : {}),
          ...(name === 'playground' ? { art: data?.art ?? 'desktop' } : {}),
          valid: !isPublished || Boolean(parsed?.success),
        };
      });
  }
  return out;
}

function writeAtomic(file, content) {
  mkdirSync(dirname(file), { recursive: true });
  const temp = file + '.tmp-' + process.pid;
  writeFileSync(temp, content, 'utf8');
  renameSync(temp, file);
}

const tools = [
  {
    name: 'content_schema',
    description: 'Return the exact Zod JSON Schemas, required fields, homepage limits, and preview/art presets for fidzpolio content collections.',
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
    description: 'Create or update one YAML content entry. Drafts (published: false) may be incomplete. Published entries must pass full schema, asset, cross-reference, and AI chat validation before being kept.',
    inputSchema: {
      type: 'object',
      required: ['collection', 'slug', 'data'],
      properties: {
        collection: { type: 'string', enum: ['projects', 'experience', 'playground'] },
        slug: { type: 'string' },
        data: { type: 'object' },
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
        dryRun: { type: 'boolean' },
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
  switch (name) {
    case 'content_schema': {
      const targets = args.collection ? [args.collection] : Object.keys(collections);
      const schemas = {};
      for (const key of targets) {
        if (!Object.hasOwn(collections, key)) throw new Error('Unknown collection: ' + key);
        const jsonSchema = z.toJSONSchema(collections[key].schema, { unrepresentable: 'any' });
        schemas[key] = {
          homepageLimit: collections[key].homepageLimit,
          required: jsonSchema.required ?? [],
          jsonSchema,
        };
      }
      return {
        previewPresets: projectPreviews,
        channelArtPresets: channelArts,
        rules: [
          'Default new unreviewed entries to published: false.',
          'Never include private IPs, internal hostnames, credentials, or unverified metrics.',
          'Do not put URLs or < > [ ] characters in text fields read by AI chat.',
          'Project screenshots/videos live under public/projects/ and appear on /work/<slug>/ only.',
        ],
        schemas,
      };
    }
    case 'content_list':
      return listAll(args.collection);
    case 'content_get': {
      const { slug, data } = readRaw(args.collection, args.slug);
      const isPublished = data?.published === true;
      const validation = isPublished ? collections[args.collection].schema.safeParse(data) : null;
      return {
        collection: args.collection,
        slug,
        data,
        valid: !isPublished || Boolean(validation?.success),
        errors: validation && !validation.success ? validation.error.issues : [],
      };
    }
    case 'content_upsert': {
      const { file, slug } = safePath(args.collection, args.slug);
      if (!args.data || typeof args.data !== 'object' || Array.isArray(args.data)) {
        throw new Error('data must be a YAML object');
      }
      const pubFlag = z.object({ published: z.boolean() }).safeParse(args.data);
      if (!pubFlag.success) throw new Error('data.published must be a boolean (true or false)');
      if (pubFlag.data.published) {
        collections[args.collection].schema.parse(args.data);
      }
      const previous = existsSync(file) ? readFileSync(file, 'utf8') : null;
      writeAtomic(file, stringify(args.data));
      try {
        const portfolio = loadPortfolio(root);
        const chat = validateKnowledge(portfolio);
        if (chat.issues.length) throw new Error(chat.issues.join('\n'));
        return {
          saved: `content/${args.collection}/${slug}.yaml`,
          published: pubFlag.data.published,
          warnings: chat.warnings,
        };
      } catch (error) {
        // Roll back atomically so invalid published writes never corrupt the repo.
        if (previous === null) rmSync(file, { force: true });
        else writeAtomic(file, previous);
        throw error;
      }
    }
    case 'content_delete': {
      const { file, slug } = safePath(args.collection, args.slug);
      if (!existsSync(file)) throw new Error(`Entry not found: content/${args.collection}/${slug}.yaml`);
      const previous = readFileSync(file, 'utf8');
      if (args.collection === 'projects') {
        const expDir = join(root, 'content', 'experience');
        if (existsSync(expDir)) {
          for (const entry of readdirSync(expDir).filter(f => f.endsWith('.yaml'))) {
            const parsed = parse(readFileSync(join(expDir, entry), 'utf8'));
            if (parsed?.published === true && parsed?.link?.project === slug) {
              throw new Error(`Cannot delete projects/${slug}: referenced by experience/${entry}`);
            }
          }
        }
      }
      if (args.dryRun) {
        return { wouldDelete: `content/${args.collection}/${slug}.yaml`, safe: true };
      }
      rmSync(file);
      try {
        loadPortfolio(root);
        return { deleted: `content/${args.collection}/${slug}.yaml` };
      } catch (error) {
        writeAtomic(file, previous);
        throw error;
      }
    }
    case 'content_check': {
      const portfolio = loadPortfolio(root);
      const chat = validateKnowledge(portfolio);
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
  if (msg.id === undefined) return; // Notification
  try {
    if (msg.method === 'initialize') {
      return send({
        jsonrpc: '2.0',
        id: msg.id,
        result: {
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
