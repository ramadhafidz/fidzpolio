# fidzpolio

**Hafidz Ramadhan’s personal portfolio** features case studies in web development, developer tooling, and Linux systems. A Swiss editorial layout pairs large type and numbered project lists with pixel art and interactive mascots.

**[Visit ramadhafidz.cv](https://ramadhafidz.cv)** · [Selected work](https://ramadhafidz.cv/#work) · [Design system](DESIGN.md)

[![The fidzpolio homepage with the headline “Weird ideas that work” beneath a field of violet pixels](public/og.png)](https://ramadhafidz.cv)

The site uses **Next.js 16** (App Router), **React 19**, and **TypeScript**. GSAP and ScrollTrigger coordinate section transitions with native scrolling. Cloudflare Pages serves the static export.

## Run locally

Use **Node.js 22** and **npm** to match production.

```sh
git clone https://github.com/ramadhafidz/fidzpolio.git
cd fidzpolio
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Local development requires no `.env` file. Metadata, the sitemap, and `robots.txt` use `http://localhost:3000` as the default origin.

**Using Nix?** Run `nix-shell` from the project directory before `npm ci`. The included [shell.nix](shell.nix) provides Node.js 24 and Playwright browsers.

See the [mascot chat setup guide](backend/README.md) for the optional fidzhome service, Turnstile, knowledge updates and local chat tests. Without configuration, the mascot offers direct contact.

## Update the portfolio

| What to change | Where to edit |
| --- | --- |
| Introduction, experience, experiments, and bio | [Homepage](src/app/page.tsx) |
| Case studies, contact details, and CV link | [Portfolio data](src/data/portfolio.ts) |
| Site title, description, and base URL | [Site configuration](src/data/site.ts) |
| Colors, typography, and layout | [Design tokens](src/styles/tokens.css) and [page styles](src/app/portfolio.css) |
| Scroll transitions and mascot interactions | [Motion](src/components/Motion.tsx) and [ScrollMascot](src/components/ScrollMascot.tsx) |
| CV, profile animation, and social preview | [Public assets](public/) |

### Add a case study

1. Add an entry with a unique `slug` to `studies` in [portfolio.ts](src/data/portfolio.ts). The first three entries appear in **Selected Work**.
2. Put a safe screenshot or poster in [public/projects](public/projects/). Set `media.image` to its path, such as `/projects/approveit.png`, and update `media.alt` and `media.caption`. Keep `placeholder: true` for mockups. Remove that flag when replacing them with approved captures.
3. For a video, set `media.video` to the local clip and provide `media.captions` for speech. The image remains the poster. Only set `demoUrl` for a public HTTPS demo. Keep source links in `repo`.
4. Open `/work/<slug>/` locally. For projects outside the first three, add a link from the relevant homepage section.

At build time, Next.js uses `studies` to generate the [case study pages](src/app/work/%5Bslug%5D/page.tsx) and the [sitemap](src/app/sitemap.ts).

## Verify changes

Run these checks before opening a pull request.

```sh
npm run lint
npm run typecheck
npm run build
```

Run `node scripts/study-qa.mjs` after the build to check project media, links and keyboard navigation with Playwright.

To preview the static export, run `npx serve out` and open the URL shown in the terminal. For layout or interaction changes, follow the [visual QA checklist](DESIGN.md#visual-qa).

## Deployment

**`main` is the production branch for [ramadhafidz.cv](https://ramadhafidz.cv).** Work on a separate branch and submit changes through a pull request. Cloudflare Pages skips builds when all changed files match the [documentation exclusions](AGENTS.md#deployment).

Cloudflare Pages runs `npm run build` with `NODE_VERSION=22` and `NEXT_PUBLIC_SITE_URL=https://ramadhafidz.cv`, then publishes `out/`.

Keep the [static export configuration](next.config.ts) intact. Every route must work without a Next.js server. Values prefixed with `NEXT_PUBLIC_` are visible in the browser, so keep secrets out of these variables.
