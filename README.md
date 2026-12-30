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
| Featured work and case studies | [Projects](content/projects/) |
| Work history | [Experience](content/experience/) |
| Built out of curiosity | [Playground](content/playground/) |
| Introduction and bio | [Homepage](src/app/page.tsx) |
| Contact details and CV link | [Portfolio data](src/data/portfolio.ts) |
| Site title, description, and base URL | [Site configuration](src/data/site.ts) |
| Colors, typography, and layout | [Design tokens](src/styles/tokens.css) and [page styles](src/app/portfolio.css) |
| Scroll transitions and mascot interactions | [Motion](src/components/Motion.tsx) and [ScrollMascot](src/components/ScrollMascot.tsx) |
| CV, profile animation, and social preview | [Public assets](public/) |

### Add or edit content

Each entry is one YAML file. Edit it directly or use one of these commands to create a draft without overwriting an existing file. Use a current Node 22 release or Node 24 for the content commands.

```sh
npm run content:new -- projects my-project
npm run content:new -- experience my-role
npm run content:new -- playground my-experiment
```

Use lowercase letters, numbers and hyphens in the filename. Keep the name stable after publishing. For example, `content/projects/my-project.yaml` creates `/work/my-project/`.

| Field | Effect |
| --- | --- |
| `published` | Start with `false`. Set to `true` when the entry is complete and approved for public use. |
| `featured` | Set to `true` to include a published entry in the homepage selection. Defaults to `false`. |
| `order` | Lower numbers come first. Use 10, 20, 30 to leave room for additions. Ties sort by filename. This order also controls “Next project.” |
| `year` | Optional four-digit year. Leave unknown dates out. |

Keep at least one published, featured entry in each collection. The homepage shows up to three projects, three experience records and four channels. To replace a choice, clear its `featured` flag and feature the new entry. Additional experiments stay in the collection until featured.

Every published project appears in the [project archive](src/app/work/page.tsx) at `/work/`, with its own case study, sitemap entry and terminal link. Set `featured: false` to add a project without changing Selected Work. The homepage count and filter options update on build. Reuse the same spelling and capitalization for each category. The year filter appears as soon as one published project has a year. Undated projects stay visible under “All years.”

Every published experience appears on the [full timeline](src/app/experience/page.tsx) at `/experience/`. Use `featured: false` for a timeline-only entry. The timeline shows the newest year first and places undated entries last. Within each group, `order` and filename determine the sequence. The homepage always follows the featured order independently of year. Link directly to an entry with `/experience/#entry-<filename-without-extension>`.

- **Projects** — Follow [ApproveIt](content/projects/approveit.yaml) for screenshots or [luma-dots](content/projects/luma-dots.yaml) for video. Set `preview` (`workflow`, `terminal`, `desktop`, `server`, `code-tree`, or `ar-marker`) for the fidzpolio-style web preview on `/` (interactive) and `/work/` (hover-reactive). Set `media.image` to the local screenshot or poster shown on `/work/<slug>/`. Include alt text, a caption, and `media.captions` for speech. Keep `placeholder: true` on mockups. Supply at least one note with a title and body. Omit `demoUrl` and `repo` unless there is a public HTTPS destination.
- **Experience** — Use a short description and an optional link. Choose a [published project slug](content/experience/client-work.yaml) or an [external HTTPS address](content/experience/recompia.yaml) and provide a label.
- **Playground** — Choose `profile`, `files`, `desktop` or `ar` for `art`. Both `/` and `/playground/` render interactive 100% web-component CRT previews. Pair `href` with `link` for a public destination, or give a short `status` such as “Team project.”

Run `npm run content:check` to validate published entries, local media, internal links, and AI chat facts, and see the homepage order. For AI-assisted editing, run the local stdio MCP server (`npm run content:mcp`) and follow [skills/fidzpolio-content/SKILL.md](skills/fidzpolio-content/SKILL.md). Published projects, experience entries, and playground channels sync to the AI chat automatically; optional Indonesian translations live in [src/data/knowledge.ts](src/data/knowledge.ts).

Drafts are excluded from the website. Keep sensitive information out of the repository. Every file under [public/](public/) ships with the site, even when an unpublished entry references it.

## Verify changes

Run these checks before opening a pull request.

```sh
npm run test:content
npm run test:mcp
npm --prefix backend test
npm run lint
npm run typecheck
npm run build
```

Run `node scripts/study-qa.mjs` after the build to check the archive, timeline, filters, return navigation, media and case study links with Playwright.

To preview the static export, run `npx serve out` and open the URL shown in the terminal. For layout or interaction changes, follow the [visual QA checklist](DESIGN.md#visual-qa).

## Deployment

**`main` is the production branch for [ramadhafidz.cv](https://ramadhafidz.cv).** Work on a separate branch and submit changes through a pull request. Cloudflare Pages skips builds when all changed files match the [documentation exclusions](AGENTS.md#deployment).

Cloudflare Pages runs `npm run build` with `NODE_VERSION=22` and `NEXT_PUBLIC_SITE_URL=https://ramadhafidz.cv`, then publishes `out/`.

Keep the [static export configuration](next.config.ts) intact. Every route must work without a Next.js server. Values prefixed with `NEXT_PUBLIC_` are visible in the browser, so keep secrets out of these variables.
