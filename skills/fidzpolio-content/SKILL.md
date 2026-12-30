---
name: fidzpolio-content
description: Add, edit, validate, or delete portfolio entries in fidzpolio (projects, experience, playground) safely using the local YAML collections and Content MCP server.
---

# Managing fidzpolio Content

Use the local stdio MCP server (`npm run --silent content:mcp`) whenever available. Always call `content_schema` before creating or modifying an entry so you never guess required fields or presets.

## Collections

| Collection | Directory | Homepage limit | Purpose |
| --- | --- | ---: | --- |
| `projects` | `content/projects/<slug>.yaml` | 3 featured | Selected Work (`/`), Project Archive (`/work/`), Case Studies (`/work/<slug>/`) |
| `experience` | `content/experience/<slug>.yaml` | 3 featured | Experience (`/`) and Full Timeline (`/experience/`) |
| `playground` | `content/playground/<slug>.yaml` | 4 featured | CRT Channel Picker (`/`) and All Channels (`/playground/`) |

## Required & Optional Fields

- **Common (`projects`, `experience`, `playground`)**:
  - `published` (boolean, required): Start new unreviewed items as `false`.
  - `featured` (boolean, optional, default `false`): Controls homepage curation (`order` ascending, then slug).
  - `order` (non-negative int, required when published).
  - `category` (string, required when published).
  - `year` (int 1900–9999, optional): Automatically enables year filters on `/work/` and year navigation on `/experience/`.
- **`projects`**:
  - Required: `title`, `status`, `stack`, `summary`, `media.{image, alt, caption}`, `notes[{title, body}]` (min 1).
  - `preview` (optional, default `code-tree`): One of `workflow`, `terminal`, `desktop`, `server`, `code-tree`, `ar-marker`. Renders the fidzpolio-style interactive web preview on `/` and `/work/`; real `media.image`/`media.video` only appear on `/work/<slug>/`.
  - Optional: `repo` (HTTPS), `demoUrl` (HTTPS), `media.video`, `media.captions`, `media.placeholder`.
- **`experience`**:
  - Required: `title`, `description`.
  - Optional: `link` (`{ project, label }` pointing to a published project slug, or `{ href, label }` with HTTPS).
- **`playground`**:
  - Required: `name`, `description`.
  - `art` (optional, default `desktop`): One of `profile`, `files`, `desktop`, `ar`. Renders a 100% web-component interactive CRT preview on `/` and `/playground/`.
  - Optional: `status`, or both `href` (HTTPS) and `link`.

## Safety & Privacy Rules

1. Never commit secrets, API keys, private IPs, internal hostnames, credentials, or unverified metrics/client names.
2. Never put URLs or `< > [ ]` characters in prose fields read by the AI chat (`title`, `summary`, `stack`, `status`, `description`, `notes[].body`).
3. Limit slugs to 80 characters and use lowercase kebab-case (`^[a-z0-9]+(?:-[a-z0-9]+)*$`).
4. Preview edits and deletions with `dryRun: true`. Reuse the returned revision as `ifRevision` on the write. Use null for create-only. Resolve references and keep at least one published featured item per collection.
5. Keep private material outside the repository. Only stage approved files under `public/projects/`. Before unpublishing, move unshared assets out of `public/` without deleting the originals.
6. Work on a feature branch—never push directly to `main`.

## Validation Workflow

After any content change, run:

```bash
npm run content:check
npm run test:content
npm run test:mcp
npm --prefix backend test
```

Keep translations in each YAML entry. Projects use `chat.summaryId`, `chat.statusId`, `chat.noteTitle` and `chat.detailId` with an optional English `chat.statusNote`. For experience and playground use `descriptionId`. Remove outdated translations for English fallback. Regenerate the validated backend snapshot with `npm run chat:catalog` when packaging a release.
