<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Visual QA
- Follow [DESIGN.md](DESIGN.md) for visual and interaction decisions. Reuse the shared tokens in `src/styles/tokens.css`.
- Run visual QA whenever web references inform the work or a substantial visual change is made.

## Git
- Use one branch per unit of work.
- Write clear, concise commit messages that describe the changes.
- Never push directly to `main`. Always go through a branch and a pull request, because `main` is production (see Deployment).

## Deployment
- `main` is production. Merging or pushing to `main` automatically deploys https://ramadhafidz.cv through Cloudflare Pages CI/CD. Treat every merge to `main` as a production release.
- This site is a static export. Keep `output: 'export'`, `trailingSlash: true`, and `images.unoptimized: true` in `next.config.ts`. Do not add API routes, server actions, SSR, or anything that stops `npm run build` from producing the static `out/` folder.
- Cloudflare Pages settings: build command `npm run build`, build output directory `out`, production branch `main`, environment variables `NODE_VERSION=22` and `NEXT_PUBLIC_SITE_URL=https://ramadhafidz.cv`. Do not change these settings, the custom domain, or DNS without the owner's explicit approval.
- Build watch paths: documentation-only changes must not burn a Cloudflare build (free plan allows 500 builds per month). The Pages project excludes these paths from triggering builds: `README.md`, `AGENTS.md`, `DESIGN.md`, `scope-portfolio.md`, `docs/*`, `backend/*`, `skills/*`, `.github/*`, `scripts/chat-qa.mjs`, `scripts/site-qa.mjs`, `scripts/study-qa.mjs`, `scripts/content-mcp.mjs`, `scripts/*.test.mjs`, `shell.nix`, `docker-compose.yml`, `.dockerignore`, and `eslint.config.mjs`. Backend-only and content-tooling changes deploy through fidzhome, not Pages. Never exclude `scripts/content.mjs`, `content/*`, `src/*`, or `public/*`: the site build reads them. This list mirrors the live Cloudflare setting (Workers & Pages, fidzpolio, Settings, Build, Build watch paths); keep the two in sync. When the owner adds a new documentation file that does not affect the site and asks for it to be excluded, update both the Cloudflare build watch paths and this list in the same change. Never exclude `*.md` wholesale, because site content may live in markdown under `src/` one day and those changes must still deploy.
- Before opening a pull request, run `npm run lint`, `npm run typecheck`, and `npm run build` locally. A build that fails locally will fail on Cloudflare too, and a broken merge to `main` takes the live site down with it.
- Never commit secrets. Anything prefixed with `NEXT_PUBLIC_` is public and visible in the browser, so API keys and tokens must never use that prefix or live in this repository.
- Any future backend lives separately at `api.ramadhafidz.cv` on the owner's home server. The frontend in this repository stays static and must keep working when that backend is down.
