import { serve } from '@hono/node-server';
import { createApp, verify } from './app.ts';
import { createModel } from './answers.ts';
import { openStore } from './store.ts';

function required(name: string) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error('Missing configuration for ' + name);
  return value;
}

const base = required('MODEL_BASE_URL');
// HTTPS everywhere, except a model router on the same host or private network
// (for example 9router-go on fidzhome via host.docker.internal), where the
// traffic never leaves the machine. Public HTTP endpoints stay rejected.
const baseUrl = new URL(base);
const privateHost = /^(localhost|host\.docker\.internal|127(?:\.\d{1,3}){3}|10(?:\.\d{1,3}){3}|192\.168(?:\.\d{1,3}){2}|172\.(?:1[6-9]|2\d|3[01])(?:\.\d{1,3}){2}|\[::1\])$/
  .test(baseUrl.hostname);
if (baseUrl.protocol !== 'https:' && !(baseUrl.protocol === 'http:' && privateHost)) {
  throw new Error('Use an HTTPS model endpoint, or HTTP only on a private host');
}
const model = createModel(base, required('MODEL_NAME'), required('MODEL_API_KEY'));
const secret = required('TURNSTILE_SECRET_KEY');
const store = openStore(process.env.DB_PATH ?? 'chat.sqlite', Number(process.env.GLOBAL_DAILY_CAP ?? 300));
setInterval(store.cleanup, 60000).unref();
const app = createApp(store, model, (token, host) => verify(secret, token, host), process.env.ALLOW_LOCALHOST === 'true');
const server = serve({ fetch: app.fetch, port: 8787, hostname: process.env.LISTEN_HOST ?? '127.0.0.1' });
server.setTimeout(25000);
