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
| Availability in Contact, the CV and Piko’s answers | [Site configuration](src/data/site.ts) |
| Site title, description, and base URL | [Site configuration](src/data/site.ts) |
| Colors, typography, and layout | [Design tokens](src/styles/tokens.css) and [page styles](src/app/portfolio.css) |
| Scroll transitions and mascot interactions | [Motion](src/components/Motion.tsx) and [ScrollMascot](src/components/ScrollMascot.tsx) |
| CV and social preview | [Public assets](public/) · [Original profile animation](docs/crt-profile.gif) |

### Add or edit content

The responsive preview at `/cv/` reads the body of [the print document](docs/cv.html) during the build. Keep it limited to reviewed, public HTML. Update [the PDF](public/Hafidz-Ramadhan-CV.pdf) in the same change. Cloudflare skips documentation-only changes. To change availability, edit `availability.label`, `en` and `id` together, then refresh the [backend chat catalog](backend/README.md).

Each entry is one YAML file. Edit it directly or use one of these commands to create a draft without overwriting an existing file. Use a current Node 22 release or Node 24 for the content commands.

```sh
npm run content:new -- projects my-project
npm run content:new -- experience my-role
npm run content:new -- playground my-experiment
```

Use at most 80 lowercase letters, numbers and hyphens before the file extension. Keep the name stable after publishing. For example, `content/projects/my-project.yaml` creates `/work/my-project/`.

| Field | Effect |
| --- | --- |
| `published` | Start with `false`. Set to `true` when the entry is complete and approved for public use. |
| `featured` | Set to `true` to include a published entry in the homepage selection. Defaults to `false`. |
| `order` | Lower numbers come first. Use 10, 20, 30 to leave room for additions. Ties sort by filename. This order also controls “Next project.” |
| `year` | Optional four-digit year. Leave unknown dates out. |

Keep at least one published, featured entry in each collection. The homepage shows up to three projects, three experience records and four channels. To replace a choice, clear its `featured` flag and feature the new entry. Additional experiments stay in the collection until featured.

Every published project appears in the [project archive](src/app/work/page.tsx) at `/work/`, with its own case study, sitemap entry and terminal link. The archive generates [12 projects per page](src/data/archive.ts), with subsequent pages at `/work/page/2/` and up. Category and year filters apply to the full collection before pagination. Set `featured: false` to add a project without changing Selected Work. The homepage count and filter options update on build. Reuse the same spelling and capitalization for each category. The year filter appears as soon as one published project has a year. Undated projects stay visible under “All years.”

Every published experience appears on the [full timeline](src/app/experience/page.tsx) at `/experience/`. Use `featured: false` for a timeline-only entry. The timeline shows the newest year first and places undated entries last. Within each group, `order` and filename determine the sequence. The homepage always follows the featured order independently of year. Link directly to an entry with `/experience/#entry-<filename-without-extension>`.

- **Projects** — Follow [ApproveIt](content/projects/approveit.yaml) for screenshots or [luma-dots](content/projects/luma-dots.yaml) for video. Set `preview` (`workflow`, `terminal`, `desktop`, `server`, `payment`, `code-tree`, or `ar-marker`) for an [interactive demo](src/components/previews/ProjectPreview.tsx) on `/` and a [lightweight illustration](src/components/previews/ArchiveThumbnail.tsx) on `/work/`. Set `media.image` to the local screenshot or poster shown on `/work/<slug>/`. Include alt text, a caption, and `media.captions` for speech. Keep `placeholder: true` on mockups. Supply at least one note with a title and body. Omit `demoUrl` and `repo` unless there is a public HTTPS destination.
- **Project highlights** — Add both `highlights.contribution` and `highlights.outcome` to show the work and verified result above the case notes. Omit the whole block when evidence is unavailable.
- **Experience** — Use the role as the title and the context as the category. Describe your responsibilities. For one destination, use `link` with a [project slug](content/experience/fidzhome.yaml) or an [external HTTPS address](content/experience/recompia.yaml) and a label. For several [projects under one role](content/experience/client-work.yaml), give each a published project slug, label and contribution in `projects`. The homepage shows the contributions and the timeline adds the role description.
- **Playground** — Choose `profile`, `files`, `desktop` or `ar` for `art`. Both `/` and `/playground/` render interactive 100% web-component CRT previews. Pair `href` with `link` for a public destination, or give a short `status` such as “Team project.”

### Publishing safely

Keep confidential material outside this repository. For local staging, `private/` is ignored by Git and Docker. A YAML draft can still be read by anyone with repository access and by the local content editor. Never put sensitive data in a draft.

- Stage only approved media in `public/projects/`. A published entry must reference each file. When retiring a project, move its unshared files out of `public/` before validating the removal. The editor never deletes media. Keep shared files while another published project references them.
- Use PNG, JPEG, WebP, AVIF or GIF images, MP4 or WebM video, and VTT captions. Review external HTTPS destinations manually. Domain syntax checks cannot determine whether the content is safe to share.
- `npm run content:check` verifies all published entries, links, assets and chat facts. Both `npm run build` and `npm run chat:catalog` run the same checks. Unexpected public files and symlinks stop publication. Review and add intentional site-wide files to [the asset list](src/data/publication.ts). Everything in `public/` can be served by the development server.
- Write Piko’s replies about Hafidz in the third person. For experiences and channels use `chatDescription` for English chat copy and `descriptionId` for Indonesian. In the project `chat` block, use `summaryEn` and `detailEn` when the public summary or note uses first person. See [ApproveIt](content/projects/approveit.yaml) for the Indonesian fields. Update translations along with the source text, or omit them for English fallback. Rebuild the [backend catalog and container](backend/README.md#install-one-container-on-fidzhome) for the same revision as the static site.

For AI-assisted editing, start stdio with `npm run --silent content:mcp`. Follow [the editing guide](skills/fidzpolio-content/SKILL.md). Both mutations support `dryRun: true`. Pass the returned `revision` as `ifRevision` to detect another editor’s changes. Use `null` for create-only. If a forced shutdown leaves `content/.mcp-write.lock`, verify that its recorded process is no longer running before removing that lock.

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

Run these checks after the build to exercise the archive, timeline, interactive demos, Channel 00, Playground, 404 TV, accessibility (`axe-core`), security headers, and no-JS routes with Playwright on Node 24:

```sh
npm run qa:study
npm run qa:site
```

See [local chat verification](backend/README.md#local-verification) for `npm run qa:chat`. Pull requests and pushes to `main` run the same build, unit, backend, and Playwright suites through [CI](.github/workflows/ci.yml).

To preview the static export, run `npx serve out` and open the URL shown in the terminal. For layout or interaction changes, follow the [visual QA checklist](DESIGN.md#visual-qa).

## Deployment

**`main` is the production branch for [ramadhafidz.cv](https://ramadhafidz.cv).** Work on a separate branch and submit changes through a pull request. Cloudflare Pages skips builds when all changed files match the [documentation exclusions](AGENTS.md#deployment).

Cloudflare Pages runs `npm run build` with `NODE_VERSION=22` and `NEXT_PUBLIC_SITE_URL=https://ramadhafidz.cv`, then publishes `out/`.

Keep the [static export configuration](next.config.ts) intact. Every route must work without a Next.js server. Values prefixed with `NEXT_PUBLIC_` are visible in the browser, so keep secrets out of these variables.
