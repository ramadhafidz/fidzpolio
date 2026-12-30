# Portfolio chat on fidzhome

Cloudflare Pages serves the static site. The chat opens on demand and calls a separate Hono process on Node 24. Only the public API origin and Turnstile site key go into the site build. Missing configuration or a failed health check leaves the rest of the site usable and shows email and LinkedIn in the panel.

## Prepare the content and credentials

1. Review [the bilingual facts](../src/data/knowledge.ts), especially the semester. Confirm that education, skills and availability are current. Check project and experience translations in the relevant YAML files.
2. Create a [Managed Turnstile widget](https://developers.cloudflare.com/turnstile/get-started/widget-management/dashboard/) for **ramadhafidz.cv**. Keep its secret on fidzhome. Only the site key goes to Pages. The [widget](https://developers.cloudflare.com/turnstile/get-started/client-side-rendering/widget-configurations/) uses action `chat`. The service [checks the token, action and hostname](https://developers.cloudflare.com/turnstile/get-started/server-side-validation/) before accepting a question.
3. Choose an OpenAI-compatible provider with Chat Completions, JSON object mode and `max_tokens` support. Public providers must be HTTPS; plain HTTP is accepted only for a private host, which is how the local 9router-go combo on fidzhome is reached (`http://host.docker.internal:20128/v1`, model `fidzfolio-cv`, with a dedicated 9router API key). Obtain a model ID and API key. Review the provider's retention policy and configure a spending limit there too. Questions and up to four prior questions go to that provider. Cloudflare processes the challenge.
4. Keep secrets in a password manager and enter them directly in the server's editor. Never put credentials in chat, Git, shell arguments, the public build, or a screenshot.

## Install one container on fidzhome

Use an account with Docker Compose access and write access to the apps directory. From the reviewed checkout on your development machine, export the files for the **same revision** you intend to release. Run the following from the repository root. Replace `fidzhome` with your own SSH alias if needed.

```sh
# Start from a clean, reviewed checkout with npm ci completed.
set -eu
npm run chat:catalog
bundle=$(mktemp -d)
git archive HEAD .dockerignore docker-compose.yml backend src/data/chat.ts |
  tar -xf - -C "$bundle"
mkdir "$bundle/build"
cp build/chat-catalog.json "$bundle/build/"
app=/opt/fidzhome/compose/03-apps/fidzfolio-ai-chat
ssh fidzhome "mkdir -p '$app'"
tar -cf - -C "$bundle" . | ssh fidzhome "tar -xf - -C '$app'"

```

On fidzhome, the Compose file must now be at `/opt/fidzhome/compose/03-apps/fidzfolio-ai-chat/docker-compose.yml`. For the first installation only, create the private file and edit it locally.

```sh
cd /opt/fidzhome/compose/03-apps/fidzfolio-ai-chat
umask 077
cp -n backend/.env.example backend/.env
chmod 600 backend/.env
nano backend/.env
```

| Server variable | Value |
| --- | --- |
| `MODEL_BASE_URL` | Provider's API base, including its version path if required. HTTPS for public providers; HTTP only on a private host such as `http://host.docker.internal:20128/v1` for 9router-go on the same machine. The service appends `/chat/completions`. |
| `MODEL_NAME` | Exact provider model ID, or the 9router-go combo name `fidzfolio-cv` |
| `MODEL_API_KEY` | Private model credential |
| `TURNSTILE_SECRET_KEY` | Private secret for the widget |
| `GLOBAL_DAILY_CAP` | Positive integer, default 300 |
| `ALLOW_LOCALHOST` | Keep `false` on fidzhome. Development mode allows `http://localhost:3000` and groups all requests into a single local quota. |

Use single quotes around values containing dollar signs in the Compose env file. The image build uses an allowlist in [.dockerignore](../.dockerignore). Inspect configuration with `--quiet` to avoid printing secrets.

```sh
docker compose config --quiet
docker compose up -d --build
docker compose ps
curl -fsS http://127.0.0.1:8787/health
```

Expect `{"ok":true}`. This checks process availability without spending model tokens. Run one replica for the in-process concurrency guard and the local SQLite volume. The container runs as the Node user with a read-only root, a 160 MiB memory ceiling and half a CPU.

## Connect the tunnel and the static site

1. Use an authenticated `cloudflared` connector **on the Debian host** that can reach `http://127.0.0.1:8787`. A connector inside a different container has its own loopback. Use a host connector for this Compose configuration. Do not publish the port on all interfaces or forward router ports. The service trusts `CF-Connecting-IP` from this tunnel.
2. In the [Cloudflare Tunnel dashboard](https://developers.cloudflare.com/cloudflare-one/networks/connectors/cloudflare-tunnel/get-started/create-remote-tunnel/), select the tunnel, then **Routes → Add route → Published application**. Set hostname `api.ramadhafidz.cv`, service type HTTP and address `127.0.0.1:8787`. Review the DNS record Cloudflare proposes before saving. Leave the portfolio hostname and Pages domain alone. Allow browser OPTIONS requests, avoid caching the API and preserve Cloudflare's visitor address header.
3. Run `curl -fsS https://api.ramadhafidz.cv/health`. Repeat with `-H 'Origin: https://ramadhafidz.cv'` to check the tunnel header and remaining quota. Health never calls the model.
4. In Pages → fidzpolio → Settings → Variables and Secrets, add the **production** build variables below. Keep `NODE_VERSION=22`, `NEXT_PUBLIC_SITE_URL=https://ramadhafidz.cv`, branch `main`, command `npm run build` and output `out`. Public variables are embedded at build time.
   - `NEXT_PUBLIC_CHAT_API_URL=https://api.ramadhafidz.cv`
   - `NEXT_PUBLIC_TURNSTILE_SITE_KEY` set to the widget's public site key
5. Review and merge the PR only when ready for the automatic production release. Use a fresh merge message without a [Pages skip prefix](https://developers.cloudflare.com/pages/configuration/git-integration/github-integration/). Verify an English project question, an Indonesian question, an unknown detail and an off-topic request in the released site. Check the links, remaining count and log. Authentication, provider behavior and actual Turnstile challenges require this live check.

To stop the service, run `docker compose stop chat`. The contact fallback remains available. Use `docker compose start chat` to resume. Avoid `down -v` unless deliberately discarding quotas and logs.

## Facts and safeguards

The static site embeds up to three general answers plus the current study’s stack and status. A small title and slug index lets the chat link to any published project even when the backend is unavailable.

The [fact selector](retrieval.ts) sends the whole approved mapping up to 32 facts. For larger catalogs it keeps Piko and profile facts and selects up to six projects, experiences or channels using names, English and Indonesian terms, and recent questions. Each selected project keeps all its facts together. A broad question may miss an entry. Test follow-ups and comparisons whenever you change the selector.

`npm run chat:catalog` writes the published project titles, slugs and bilingual chat facts to `build/chat-catalog.json`. Regenerate it for each release. If validation fails, fix the source before retrying. The release bundle replaces the entire catalog at a fixed path. The Dockerfile requires that file and copies only the runtime files and shared chat contract. Older YAML and media left by a previous deployment are outside the Docker allowlist. Preserve the private environment file and the existing Compose project and volume.

After edits, renames, unpublishing or deletion, repeat the transfer and `docker compose up -d --build`. Rebuilding the static site alone does not update the running chat service. Local development reads validated YAML directly when `CHAT_CATALOG_FILE` is unset.

Standalone greetings, identity and model questions with exact local matches use approved Piko facts directly after verification. For other allowed requests the model classifies the complete question and picks up to three fact IDs. Server code chooses only the associated approved text, actions, mood and follow-ups. The browser resolves links from the portfolio. Unknown facts offer direct contact. A classifier can still choose an irrelevant entry or misidentify the language. Check real questions before expanding the catalog.

- `GET /health` is lazy. `POST /chat` accepts JSON with `question`, `history` (previous questions as strings) and a fresh `token`. The response contains `answer`, `mood`, `actions` and `suggestions`. The exposed `X-Questions-Remaining` header reflects the smaller of the visitor and global budgets.
- Limits are 500 Unicode code points per question, four history entries, 16 KiB per request, three seconds between accepted questions and one pending submission per visitor. Model requests time out after 12 seconds. The model has 150 output tokens for classification and the final answer is limited to 150 words.
- Every verified reservation counts against the global limit (default 300 per UTC day) and starts the cooldown. Visitors sharing a public IP share a 15-question budget and up to five waivers per UTC day. A standalone greeting matched locally or a validated off-topic refusal gets a waiver while any remain. A sixth such turn costs a question. Identity, model, unknown and failed requests count normally. This bounds a visitor to 20 accepted requests and 15 substantive questions per day. The remaining count also respects the global limit. Changing networks can change the budget. The service stores a daily salted HMAC for rate limits, never the connection address. Old salts and counters expire at UTC rollover during the next request or minute of maintenance.

## Read the question log

From the Compose directory, run the following to read the newest 100 entries as JSON lines.

```sh
docker compose exec -T chat node logs.ts
```

The `chat-data` volume contains `/data/chat.sqlite`. The questions table stores UTC time, sanitized question, language and outcome (`answered`, `unknown`, `off-topic`). Model failures count as unknown. Rejected requests are excluded. The table has no visitor identifier, answer, token or history. Common email addresses, phone numbers and IPs are redacted before model use and storage. Visitors can still type identifying details, so keep access private and apply the same retention to backups. Rows older than 30 days are removed on startup and during minute-by-minute maintenance.

## Local verification

Use Node 24 for the service, tests and browser QA. The normal static site still builds independently on Node 22. From the repo root, run the following with a Playwright Chromium installation or in the project's Nix shell.

```sh
npm ci
npm --prefix backend ci
npm --prefix backend run typecheck
npm --prefix backend test
npm run lint
npm run typecheck
NEXT_PUBLIC_CHAT_API_URL=http://localhost:8787 NEXT_PUBLIC_TURNSTILE_SITE_KEY=qa-public npm run build
node scripts/chat-qa.mjs
```

The QA script intercepts requests locally, exercises the Hono handler with mocked verification and model responses, and writes desktop and mobile screenshots to `.shots/chat/`. For layout comparisons, copy the original static export into `.shots/chat/baseline/` before the QA build. The QA site key is inert outside the test. Rebuild with the intended public variables before using the export elsewhere.

For interactive local use, copy the root [.env.example](../.env.example) to `.env.local`. Use a separate Turnstile widget authorized for `localhost` and its matching secret. Fill `backend/.env` as above with `ALLOW_LOCALHOST=true`. Run `cd backend && node --env-file=.env server.ts` in one terminal and `npm run dev` at the repo root in another. Visit `http://localhost:3000`. This path makes real provider calls.
