import { isIP } from 'node:net';
import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { historyLimit, nap, parseAnswer, questionLimit, record, type Answer } from '../src/data/chat.ts';
import { guessLanguage, respond, type Model } from './answers.ts';
import { studySlugs } from './catalog.ts';
import { redact, type openStore } from './store.ts';

const production = 'https://ramadhafidz.cv';
const local = 'http://localhost:3000';
const limitMessage: Answer = {
  answer: 'Please ask a question of up to 500 characters.', mood: 'confused', actions: [], suggestions: [],
};

export async function verify(secret: string, token: string, hostname: string) {
  const result = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
    method: 'POST', signal: AbortSignal.timeout(5000), redirect: 'error',
    body: new URLSearchParams({ secret, response: token }),
  });
  if (!result.ok) throw new Error('Verification unavailable');
  const data = await result.json();
  return data.success === true && data.hostname === hostname && data.action === 'chat';
}

function clean(value: unknown) {
  if (typeof value !== 'string' || [...value].length > questionLimit) return '';
  return redact(value.replace(/[\p{Cc}\p{Cf}]/gu, ' ').replace(/\s+/g, ' ').trim());
}

export function createApp(store: ReturnType<typeof openStore>, model: Model,
  check: (token: string, hostname: string) => Promise<boolean>, development = false) {
  const app = new Hono();
  const busy = new Set<string>();
  app.onError((_error, c) => c.json(nap(), 503));
  app.use('*', async (c, next) => {
    const origin = c.req.header('Origin');
    c.header('Cache-Control', 'no-store');
    c.header('Vary', 'Origin');
    if (origin !== production && !(development && origin === local)) {
      if (!origin && c.req.path === '/health' && c.req.method === 'GET') return c.json({ ok: true });
      return c.json(nap(), 403);
    }
    c.header('Access-Control-Allow-Origin', origin);
    c.header('Access-Control-Expose-Headers', 'X-Questions-Remaining');
    if (c.req.method === 'OPTIONS') {
      c.header('Access-Control-Allow-Headers', 'Content-Type');
      c.header('Access-Control-Allow-Methods', 'GET, POST');
      return c.body(null, 204);
    }
    await next();
  });
  function address(header?: string) {
    // The production listener is reachable only via the local tunnel connector.
    return development ? '127.0.0.1' : header && isIP(header) ? header : null;
  }
  app.get('/health', c => {
    const ip = address(c.req.header('CF-Connecting-IP'));
    if (!ip) return c.json(nap(), 503);
    const { remaining } = store.status(store.visitor(ip));
    return c.json({ ok: true, remaining });
  });
  app.post('/chat', bodyLimit({ maxSize: 16384, onError: c => c.json(limitMessage, 413) }), async c => {
    const ip = address(c.req.header('CF-Connecting-IP'));
    if (!ip) return c.json(nap(), 503);
    if (c.req.header('Content-Type')?.split(';')[0] !== 'application/json') return c.json(limitMessage, 415);
    const data: unknown = await c.req.json().catch(() => null);
    if (!record(data) || Object.keys(data).some(key => !['question', 'history', 'token'].includes(key))
      || !Array.isArray(data.history ?? []) || typeof data.token !== 'string' || !data.token.trim()
      || data.token.length > 2048) return c.json(limitMessage, 400);
    const question = clean(data.question);
    const history = Array.isArray(data.history) ? data.history.slice(-historyLimit).map(clean) : [];
    if (!question || history.includes('')) return c.json(limitMessage, 400);
    const language = guessLanguage(question);
    const id = store.visitor(ip);
    const retry = { ...limitMessage, answer: language === 'id' ? 'Tunggu sebentar, lalu coba lagi.' : 'Please wait a few seconds and try again.' };
    if (busy.has(id)) return c.json(retry, 429);
    busy.add(id);
    try {
      if (!await check(data.token, new URL(c.req.header('Origin')!).hostname)) return c.json(nap(language), 403);
      const visitor = store.visitor(ip);
      if (!store.reserve(visitor)) {
        const { remaining } = store.status(visitor);
        c.header('X-Questions-Remaining', String(remaining));
        return c.json(remaining ? retry : nap(language, true), 429);
      }
      try {
        const result = await respond({ question, history }, model);
        const reply = parseAnswer(result.reply, studySlugs);
        if (!reply) throw new Error('Invalid answer');
        store.log(question, result.language, result.outcome);
        if (result.greeting || result.outcome === 'off-topic') store.waive(visitor);
        c.header('X-Questions-Remaining', String(store.status(visitor).remaining));
        return c.json(reply);
      } catch {
        c.header('X-Questions-Remaining', String(store.status(visitor).remaining));
        store.log(question, language, 'unknown');
        return c.json(nap(language), 503);
      }
    } finally {
      busy.delete(id);
    }
  });
  return app;
}
