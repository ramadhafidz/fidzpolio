# fidzpolio design system

**Swiss editorial typography and pixel art** give Hafidz Ramadhan’s portfolio its visual identity. Large headings, clear labels, and fine rules guide readers through the work. Screenshots and short videos introduce each project, and the mascot responds to visitors as they move between sections.

[Identity](#identity) · [Color](#color) · [Typography](#typography) · [Layout](#layout) · [Components](#components) · [Motion](#motion) · [Visual QA](#visual-qa)

![The Arcade palette, type specimens, button states, project index, and pixel illustrations for ApproveIt and nixos-pulse](docs/fidzpolio.png)

Use the [shared tokens](src/styles/tokens.css) for global values and the [portfolio stylesheet](src/app/portfolio.css) for responsive rules. When a shared pattern changes, update this guide and the affected examples alongside the implementation.

## Identity

### Wordmark

Write **fidzpolio** in lowercase, with no trailing dot. Use **Hafidz Ramadhan** for the owner’s name.

Keep the complete [BrandLockup](src/components/BrandLockup.tsx) fixed at the top left, aligned with the content edge. The final “o” is a face with a dotted antenna. Preserve its silhouette, eye positions, and overall width as the smooth vector shapes turn into stepped pixels.

The wordmark links to `/#main` and sits directly over the page without a navigation bar. Its `difference` blend mode keeps the letters visible across moving panel edges. The antenna tip appears violet on cream and lime on ink.

### Browser tabs

Use “Hafidz Ramadhan · Developer” for the home tab and “Hafidz Ramadhan · Software Developer” for its social preview. Lead other tab titles with the page or project name. Separate parts with a middle dot. Keep titles stable when visitors switch tabs.

The [16px favicon](src/components/piko-tab.svg) uses Piko’s round face, with an ink silhouette and violet antenna tip on light tabs and a cream silhouette and lime tip on dark tabs. The [live favicon](src/components/PikoFavicon.tsx) follows the existing idle and wake expressions, closes its eyes when the tab is hidden and looks puzzled on the 404 page. Reserve pixel Piko for the visible Channel 00 terminal and the PikoOS desktop. Use lime eyes in the terminal, a gold face in PikoOS and a suspicious glance for `sudo`. Change expressions in single steps without looping animation.

### Voice and content

- Write public copy in English, in Hafidz’s first-person voice. Use sentence case in source text and let CSS handle uppercase display type.
- Name the action in each link. Use “Explore my work,” “Download CV,” and “Back to top.”
- Distinguish deployed features from prototypes and proposed changes. For example, ApproveIt is live. Hafidz has prepared a PDF streaming patch but has yet to deploy it.
- Label placeholder media and publish only verified results. Keep client documents, private hosts, network layouts, and access details out of examples. See the [portfolio scope](scope-portfolio.md).

### Illustration

Choose one pixel size per illustration. Build curves from deliberate steps and check the silhouette at its final display size. Keep the accent color and recognizable features consistent across poses. Reserve the largest pixel effects for the hero and project artwork so readers can scan headings and body copy.

## Color

The **Arcade** palette uses warm cream and near-black ink. Playground and Contact reverse the foreground and background as part of the page sequence. The palette stays fixed across system themes.

| Color | CSS token | Value | Use |
| --- | --- | --- | --- |
| Warm cream | `--c-bg` | `#F4EFE6` | Page background, text on ink |
| Ink | `--c-fg` | `#101014` | Body text, headings, primary buttons |
| Violet | `--c-accent` | `#7C3AED` | Hero lettering, pixel field, links, focus on cream |
| Lime | `--c-lime` | `#A3E635` | Active hero button, links and focus on ink |
| Deep lime | `--lime-deep` | `#65A30D` | Decorative details on cream |
| Soft violet | `--c-accent-on-dark` | `#8B5CF6` | Graphic accents and borders on ink |

Use ink text on lime buttons and cream or lime for small text on ink. Soft violet on ink measures **4.48∶1**, just below the **4.5∶1** target for regular text. Reserve deep lime on cream for decoration.

On light surfaces, derive neutrals by mixing ink into cream in sRGB. Use `--c-paper` (4%) for Experience, `--c-line` (16%) for fine rules, `--c-line-strong` (45%) for separators, and `--c-muted` (70%) for secondary text. Text selection pairs `--c-accent-ink` with `--c-accent`.

## Typography

Load the [local fonts](src/app/fonts.ts) through `--f-display`, `--f-body`, and `--f-mono`. Tight tracking keeps display type compact. Wider spacing helps distinguish small labels and index numbers.

| Role | Family and weight | Font size | Line height | Tracking |
| --- | --- | --- | --- | --- |
| Hero | Archivo 900 | `clamp(3.4rem, 8.6vw, 8.125rem)` | 0.78 | −0.065em |
| Hero at 760px and below | Archivo 900 | `clamp(2.75rem, 16vw, 6rem)` | 0.88 | −0.065em |
| Section heading | Archivo 900 | `clamp(3.4rem, 7vw, 6.5rem)` | 0.87 | −0.055em |
| Project option | Archivo 850 | `clamp(1.85rem, 3.3vw, 3.25rem)` | 1 | −0.045em |
| Body | General Sans 400 | `1rem` | 1.55 | Normal |
| Label or index | Azeret Mono 500 | `0.68rem` | Inherited | +0.04em |

Aim for section headings up to `16ch` and supporting copy around `25rem` on desktop. In horizontal panels, Selected Work and Playground use `min(7vw, 10vh, 6.5rem)` for headings. Keep case study paragraphs within `58ch`.

### Hero lettering

In “Weird ideas that work.”, draw **ideas** in lowercase violet pixels on a 34 × 10 SVG grid. Keep the word in the accessible heading and hide the duplicate artwork from screen readers.

Scale the artwork to 134%, rotate it −14.5°, and skew it −18° along the x-axis. Layer it over the surrounding words with a thin cream stroke. Soften the pixel field directly behind the text to keep every letter legible as the pointer moves.

## Layout

Center the page with `.wrap`. Align the wordmark, headings, and rules to the same left edge. Start each homepage section with its heading. Use flat surfaces, square corners, 1px row dividers, and a single rule above the footer links. Group GitHub, LinkedIn and the CV between the mascot signature and an outlined “Back to top” button. At 900px and below, move the three links to a second row.

| Constraint | CSS token | Value |
| --- | --- | --- |
| Content width | `--max-width` | `1160px` |
| Minimum side margin | `--gutter` | `clamp(1.25rem, 5vw, 5rem)` |
| Vertical section padding | `--section-space` | `clamp(5rem, 10vw, 9rem)` |
| Space for the wordmark | `--brand-height` | `72px`, reduced to `66px` at 480px and below |

Use `.feature-grid` for two equal columns by default. Selected Work gives the preview 55% of the available space. The case study media expands to 60% on wide screens. In horizontal panels with a mascot, align both columns to the bottom and leave space for the entrance above the heading. In Experience records, start with an 8px row gap and a 16px column gap.

### Responsive behavior

| Condition | Layout |
| --- | --- |
| At least 960px wide and 680px tall, with motion enabled | Native scrolling moves the five homepage panels horizontally. Contact follows vertically. |
| Either dimension below that threshold, or reduced motion enabled | Keep the homepage sections in vertical document order. |
| Above 760px wide | Place the hero heading at bottom left and the introduction and actions at bottom right. Keep vertical grid lines in the hero only. |
| 760px wide or less | Stack the hero and feature columns, hide the hero grid, and leave room for the fixed controls between project previews. Align the introduction and primary action with the left edge of the headline. Pair the CV link with a violet pixel download icon. |
| 480px wide or less | Reduce the wordmark width from `9rem` to `7.25rem` and allow footer links to wrap. |

Treat scrolling direction and column count independently. At 768px wide, for example, sections scroll vertically while the project index and preview remain side by side.

## Components

### Homepage

| Section | Content and behavior |
| --- | --- |
| [Hero](src/app/page.tsx) | Introduce Hafidz and his work. Keep “Explore my work” and “View CV” on one row. Separate the direct PDF download with a fine rule and a 44px target. |
| [Selected Work](src/components/SelectedWork.tsx) | Align the index and preview directly below the wordmark. Show the project name, stack, summary and interactive preview. Link to the case study for screenshots or video. |
| Experience | Pair “View full timeline” and a CV download with up to three records. Introduce each category with a small violet square. Use a full-width link when a row has a public destination. |
| Playground | Use up to four channel buttons to switch the [CRT preview](src/components/CRT.tsx). Keep the screen action paired with its channel when reordering. Label illustrations without a recording as concept art. Keep private work and team credits visible in the selected description. |
| About | Introduce Hafidz through a short first-person story linked to a project. Group education with the contact and CV links. Update the semester, [CV source](docs/cv.html), and [downloadable PDF](public/Hafidz-Ramadhan-CV.pdf) together. |
| [Contact](src/components/Footer.tsx) | Echo the hero in the closing question. Show availability, local time in WIB, email, GitHub, LinkedIn, CV, and a return link. Use minutes only and keep the UTC offset visible without scripting. Make the address and pixel envelope one mail link. Confirm a successful copy on the button and envelope. If copying fails, select the address and explain how to copy it manually. |

### CV and project sharing

The [CV preview](src/app/cv/page.tsx) uses the same document as the PDF. Keep the role, availability and direct contact links near the name. Align section headings with the left column on desktop and stack them above their entries on phones. Keep the PDF available above the name.

Show “My contribution” and “Outcome” just below the case study introduction. Use only verified claims. Align “Share project” opposite the return link. Share the clean project URL, keep navigation context in the current tab, and offer a selectable URL if clipboard access fails.

### Chapter navigation

Center the six [section links](src/components/ChapterNav.tsx) between the wordmark and chat bubble in horizontal mode. Keep the header visible through Contact. Use title case and bold General Sans. A small pixel mascot moves beneath the current label over 240ms. The active label and mascot switch from violet on cream to lime on ink.

On vertically scrolling tablets and desktops, use a borderless Menu disclosure in the same space. Open a full-width ink panel with condensed Archivo labels, superscript numbers and a lime mascot beside the current section. Dim the page behind it and use two columns on short landscape screens. Close on selection, Escape, or outside interaction. Return focus to the trigger after Escape. Use native fragments in both layouts and mark the active link with `aria-current="location"`.

On phones, keep the wordmark on the left and a two-line menu button on the right across all pages. Turn the lines into a close icon and reveal a full-screen ink menu with a stepped edge. Center the numbered sections vertically, use two columns in short landscape layouts and keep the lime “Ask Piko” speech bubble above the bottom safe area. Section links on secondary pages lead back to the homepage.

Keep the [header](src/components/SiteHeader.tsx) transparent while Intro is active so the pixel field reaches the top of the hero. In vertical mode, give the other sections a solid background with a [stepped edge](src/styles/header-edge.svg) up to 8px deep. On phones, slide the wordmark, menu icon and background out together after 24px of downward travel, keeping them visible for the first 32px of the page. Bring them back after 10px of upward travel. Keep them visible while the menu or chat is open or a header control has keyboard focus. Skip the slide with reduced motion.

### Project selection

Use up to three published, featured [projects](content/projects/) sorted by `order`. The current sequence is ApproveIt, nixos-pulse, then luma-dots.

- **Above 760px with JavaScript enabled**, pair the index on the left with a preview on the right. Size the preview area to the tallest entry so switching projects keeps the layout stable. Set `aria-pressed="true"` on the active button and announce the selected title in a polite status region. Keep the selection stable while a demo control has keyboard focus. Mark the selection with a violet title and pixel arrow. Keep the category under the project title and list technologies below the preview with violet square separators. Select on click, tap, or after 85ms of mouse hover. Up, Down, Home and End change selection immediately.
- **At 760px and below, or with JavaScript disabled**, show all selected previews as separate entries with linked titles. Give each project a fragment so visitors can return to the same preview.

Keep [interactive previews](src/components/previews/) at least 16.5rem tall, with controls at least 44px in each direction. Adapt labels and decorative details to the preview width. Keep all actions available at 320px, mark simulated data, and keep keyboard focus visible. Announce changes to status, zoom and system readings separately. Escape closes the desktop launcher and restores focus to its toggle. With scripting disabled, the illustrations are inert and the case study links remain available.

### Playground channels

Keep the controls in a two-column grid with no outer border or background. Separate the outlined buttons with an 8px gap. Give the selected button a lime fill and ink text. Left and Right cycle through channels, Up and Down move between rows, and Home and End select the first and last channels. On short phones, keep the controls visible as the preview comes into view. Reserve space for the tallest description and expose all descriptions when scripting is off.

### Channel 00

Keep the first visit free of hints. After the first activation of the purple hero word, show four small squares below the chat launcher on desktop. On phones, place the squares and the unlocked terminal link beside the last line of the headline. Fill one square per step. Keep the word’s hit area stable during the wipe.

| Word | Reaction |
| --- | --- |
| bugs | The chat mascot looks puzzled and the Experience badge shows a question mark. |
| hacks | The Playground monitor picks up a terminal signal. |
| fixes | A pixel check appears in the launcher and on the monitor. |
| ideas | The Contact envelope carries a bulb. Successful email copying still takes priority. The four squares become a link to Channel 00. |

Keep the unlock in the current tab for the rest of the session. Never scroll or move focus just for unlocking. The link takes visitors to Playground, directly to the monitor on stacked layouts. They can leave the terminal with any channel button or Exit, and reopen it from “Terminal 00” beside “All channels”.

The [terminal](src/components/SecretChannel.tsx) presents public portfolio data locally. Keep `whoami`, `skills`, `projects`, and `neofetch` available as touch controls. Support `achievements`, `help`, `clear`, `exit`, and Up and Down for history. Discard the history when the terminal closes. Keep all interactions available with reduced motion.

Channel 00 and PikoOS share [terminal behavior](src/components/terminal/useTerminal.ts). Keep `help` short and leave the extra commands for visitors to discover. Keep the last 30 submitted commands in memory. Clearing the screen preserves history and the working directory. Tab completes commands and paths, then moves focus onward when suggestions are exhausted. Shift+Tab always moves focus back. Ctrl+C copies selected text or cancels an unselected draft.

Treat published projects as readable files under `~/projects`. Keep `~/docs` exclusive to PikoOS. While `cmatrix` covers the terminal, focus Stop and disable the covered controls. Stop, Escape, Q and Ctrl+C return focus to the input. Keep those shortcuts local to the focused control. Pause drawing offscreen and show a still frame with reduced motion.

Track hidden achievements quietly inside the terminal via the title-bar trophy counter and `achievements` command, with no extra navigation, pop-ups, or toasts elsewhere. Store each discovery independently in `localStorage` (`fidzpolio.achievements.*`) with an in-memory fallback when storage is unavailable, and keep badges separate from the per-tab Channel 00 unlock. Count `Curious Mind` when Channel 00 unlocks, `Heartbreaker` only on a manual activation of Piko in About (never from the automatic heart), `Night Owl` on any visible visit between midnight and 04:00 local time regardless of motion preference, `Lost Traveler` on the 404 TV page, and `Pixel Hunter` once all four secrets are found.

Once `Pixel Hunter` (5/5) is unlocked, expose `pikoos` and a gold `Boot` link on the `Pixel Hunter` row inside the terminal to launch the secret `/pikoos/` desktop. Keep `/pikoos/` out of navigation and `sitemap.xml`, mark it `noindex`, and gate direct visits behind the same 5/5 achievement state. Pair a slim pixel status bar (launcher, active path, WIB date/time, `LIVE`, `5/5`, wallpaper switch) with a floating bottom pixel app dock (full-width 5-app dock on mobile). Reuse the shared tokens, checked-in CV HTML, and published project data. Keep the boot splash skippable and respect reduced motion.

Only scroll the transcript when it has more lines in the wheel direction. When it fits or reaches either edge, the wheel continues the chapter glide with the same weight as elsewhere on the page.

Pair the channel indicator with a single lime [monitor button](src/components/ChannelFrame.tsx). Label it with the action for the current illustration and let the screen trigger the same action. “Tune in” returns to the monitor in stacked layouts and the Playground chapter in horizontal layouts. On a pointer selection, fade the new illustration in from 90% height over 220ms. Keyboard selection and reduced motion switch immediately.

### Wrong channel

On the [404 page](src/app/not-found.tsx), keep “Back to home” available beside the [pixel TV](src/components/ChannelTV.tsx). The mascot stands in for the zero in 404. CH − and CH + cycle through the six chapters in index order and the lost signal. The arrow keys work while either button has focus. Open the selected chapter only when the visitor activates the screen link. On each channel change, show 750ms of monochrome static and a rolling horizontal band while the new picture settles. Play a soft burst of static only when switching channels. The speaker button stops it immediately and remembers the mute setting in this browser. Keep the page silent on load. With reduced motion, change the picture immediately.

### Project archive

End Selected Work with “View all projects” and the total published count. Keep the [archive](src/components/ProjectArchive.tsx) vertical. Use a two-column grid of lightweight SVG illustrations, switching to one column at 700px. List view uses compact thumbnails and fine rules. Keep project numbers stable as filters change. Derive categories and years from published entries and omit the year control until a year is available.

Use the same [filter control](src/components/ArchiveFilter.tsx) for category and year. Pair the ink trigger with a pixel caret and a cream menu. Mark the applied option with a lime strip and pixel check. Keep each option at least 44px tall. Arrow keys and typing move the highlight. Enter or Space applies the filter. Escape dismisses it without changing the results.

Paginate after filtering, with 12 projects per page. Share the illustration transition with the case study. Preserve the page, layout, filters and originating project on return, including after “Next project.” Keep the grid and pagination links usable with scripting disabled.

### Experience timeline

Keep the [full timeline](src/app/experience/page.tsx) vertical. Show the newest years first and use index numbers for undated entries. When multiple groups exist, provide jump links above the list. Align the year or number with the category on phones. Keep the CV download and a route back to the Experience chapter above the heading.

Draw the violet line as each entry crosses 65% of the viewport height. Stamp the pixel check at the same point and reverse both effects on upward scroll. Keep the copy readable throughout. Show the complete line and all checks with reduced motion or scripting disabled. Return from a linked case study to the originating entry.

### Case studies

Keep [case study pages](src/app/work/%5Bslug%5D/page.tsx) vertical at every viewport size. Give the opening grid at least `80svh`. Pair the project summary, access status, and stack with a labeled screenshot or video. On phones place the media directly below the project title. Use the same 1200 × 760 frame as Selected Work and preserve the entire image.

Let visitors expand screenshots, zoom and pan, then close with Escape. Keep the image link usable without JavaScript. Use native video controls with a poster and wait for the visitor to start playback. Show “Live demo” only for a public demo URL. Keep repository links separate. Follow the preview with numbered technical notes and verifiable outcomes. Keep a link back to the relevant homepage section and a link to the next project.

### Controls

| Control | Default | Interaction |
| --- | --- | --- |
| Primary action | One per group, 48px minimum height, ink fill, 16px icon | Lift 2px over 180ms on hover. Use violet outside the hero. |
| Hero action | Cream text and lime arrow on ink | Switch to lime with ink text and arrow on hover, keyboard focus, or press. |
| Text link | 44px minimum height, accent icon | On hover, use the section accent for text and sweep in a 2px underline over 180ms. |
| Keyboard focus | 2px outline with a 4px offset | Show immediately. Use violet on cream and lime in the footer. |

Use the shared 16px [pixel icons](src/components/ActionIcon.tsx) for actions. Point along the scroll direction for section jumps, right for internal pages, and diagonally up for external links. Use the download tray for CV links.

Keep every action available by keyboard and touch. Hover can reinforce an action, but it must never be the only way to discover or trigger it.

On screens wider than 760px with a fine pointer and hover, use the [pixel cursors](public/cursors) through native CSS. The arrow changes to a hand on controls, a diagonal arrow on project artwork, a magnifier on expandable screenshots, and a spark on the hero word and playful mascots. Keep the pixel arrow over headings and body copy, including the footer. Preserve native cursors for editable text, video, and forced colors. Keep the click point on the icon without a trailing animation.

### Piko, the portfolio guide

Piko is Hafidz’s pixel friend who lives in the portfolio and guides visitors through his projects and CV. The pixel form is relaxed and playful. The rounded geometric form signals thought and focus. Both are Piko. **Nyanpiko** is the nickname for pixel Piko flying with a lime and violet trail in Playground. Hafidz is the developer and always a separate person.

The launcher, Experience, Nyanpiko, the portrait companion and the footer signature share [ambient reactions](src/components/pikoReactions.ts). After 16 seconds without input, lower the eyelids. At 24 seconds fold the antenna and show a drifting pixel Z. Wake with a 720ms antenna salute on input or return to the tab. From midnight until 04:00 in the visitor’s local time, allow a 1400ms yawn after eight quiet seconds, at most once per 90 seconds. Fast scrolling briefly widens the eyes. On a fine pointer, bend the antenna away from the cursor and hold its direction until the cursor leaves. Keep Nyanpiko flying throughout.

After a successful email copy, show smiling eyes without a mouth in the launcher and footer signature. Keep the smile still with reduced motion and skip all other ambient reactions. Pause the reactions in hidden tabs and while Ask Piko is open. The chat face keeps its own conversation moods.

Keep interface labels in English. Piko communicates only through text, with no speech input, speech output or sound cues. Reply in the visitor’s language, English or Indonesian. Use a few warm sentences, refer to Hafidz in the third person, and let the face carry the expression. A little humor is welcome. Keep claims factual and skip sales pitches and emoji strings. When the approved material runs out, say so and offer direct contact.

- “Hi! I’m Piko, Hafidz’s pixel pal. What would you like to know about his projects or CV?”
- “Hafidz membangun antarmuka dengan QML dan Quickshell.”
- “Aku belum tahu jawabannya. Kamu bisa tanya langsung ke Hafidz lewat email atau LinkedIn.”

### Ask Piko

Align the lime [speech bubble](src/components/chat/Chat.tsx) with the right content edge, opposite the wordmark. On desktop, keep the full “Ask Piko” label, 24px mascot and three dots within the width of the wordmark. On phones, the final mascot in the wordmark opens the same chat as “Ask Piko” in the menu. Give the mascot a 44 × 44px target beside the home link. Return focus to the mascot or the menu button on dismissal. The [chat panel](src/components/chat/Panel.tsx) pairs the mascot and a violet night skyline with numbered question rows and the pixel lettering used on the homepage. Tailor starter questions to the current case study when open, and keep the quota readable over the skyline. When offline or at the daily limit, expose saved portfolio answers as an accordion above the pinned direct contact links and, when recoverable, a reconnect action that preserves drafts. Let visitors stop a pending question to restore and edit it without sending it twice, and return focus to the composer on reconnect or the reconnect button if retrying fails.

On desktop, reveal the floating panel from the bubble in pixel steps over 690ms. A second layer follows 35ms later, leaving a lime edge. Reverse the steps on close over 425ms.

At widths up to 760px, fill the visible viewport. Include landscape phones with a coarse pointer up to 960px wide and 500px tall. Keep the input above the keyboard and compact the header when less than 540px of height remains. In short, wide layouts, place the introduction beside the suggested questions.

On phones, a wave of pixel columns reveals lime, violet and the conversation in succession, 41ms apart. The skyline rises as the mascot lands. Retract the wave toward the bubble over 530ms. Return focus to the bubble immediately on every device. Skip the transitions and mascot motion when visitors prefer reduced motion.

Use the [same SVG paths](src/components/Mascot.tsx) for the logo, chat and chapter mascots. On a fine pointer, the round face watches the cursor. Hover sends a pulse out from the antenna and turns the face into pixels. On activation, the mascot crouches for 110ms, jumps ahead of the panel and winks on landing. Closing the chat returns it to the button over 544ms.

Ease the Ledger field to 25% speed over 320ms when Ask Piko opens. Ignore pointer input and cap drawing at about 30 frames per second while the panel is open. Ease back to normal speed on dismissal without resetting the pattern. Keep the field still for reduced motion, hidden tabs, offscreen heroes and other modal dialogs.

In chat, use the pixel face at rest and the rounded face while listening or thinking. Lower the antenna when asleep. Hold a partial transformation when confused. Use the pixel face for answers, project celebrations and the envelope.

## Motion

Use [Motion](src/components/Motion.tsx) with the native document scrollbar. On fine pointers, Lenis eases vertical wheel and trackpad input with `wheelMultiplier: 0.55` and `lerp: 0.065`. Reverse direction immediately. Let keyboard navigation, history and clicks interrupt the glide. Leave touch, reduced motion and nested controls native. Avoid scroll locking, forced snapping, and parallax.

### Timing and transitions

| Element | Behavior |
| --- | --- |
| Wordmark | On hover, keyboard focus, or touch, the face looks left. A wave turns the letters and face into pixels. The mascot winks before the wave reverses. |
| Hero entrance | Play once per tab. Over 1200ms, open Piko’s lime eyes, blink the antenna twice and compress to 92% in the final 260ms. Use the same 300ms pixel flash as About and contract the face for 80ms. Each flying fragment splits 380–740ms after release into smaller pixels that inherit its motion. Assign exactly one pixel to every Ledger cell, including the outer rows and corners. Morph into the grid from the center outward, softening the color behind navigation and copy. Start the header at 1320ms and the headline at 1740ms with a 100ms stagger. Bring in the summary at 2380ms and actions at 2560ms. Ease in pointer response from 2000ms as the assembled field dims, finishing at 3200ms after release. Finish immediately on input or focus. Skip on deep links, late hydration, return visits and reduced motion. |
| Pixel field | Strengthen the color near the pointer and send a ripple from each click. Keep the effect inside the hero. Activating “ideas” cycles the pixel word between ideas, bugs, hacks and fixes with a stepped wipe, sends a ripple from the word, and briefly forms a matching symbol (lightbulb, bug, `>_`, checkmark) inside the existing dot grid before dissolving it with an echo ripple. |
| Project preview | Reveal the new preview over the previous one with a stepped edge over 240ms. Lift the supporting copy 8px over 220ms. Keep keyboard selection immediate. |
| Project navigation | Share the artwork between Selected Work or the archive and the case study for 600ms. Lift it by 12% on desktop and 6% on phones. Sweep a stepped pixel edge from right to left across the page, then across the artwork so text never crossfades. Use violet for workflow and desktop previews, ink for terminals and lime for servers. Reverse the sweep on “Back to work” and “Back to archive”. Move the “Next project” title into the new heading over 440ms, using lavender on dark projects for contrast. Browser history restores selection without a morph. Skip transitions with reduced motion. |
| Vertical sections | Reveal each group once as it enters view. Rise 12px over 420ms with `power3.out`. Keep the first project card still while its artwork wipes on. Keep the monitor level. |
| Reading progress | Scale a 2px line across the top edge as the visitor scrolls. |

### Panel sequence

Move from Hero to Selected Work, Experience, Playground, and About. Use `--chapter-step: clamp(180vh, 115vw, 220vh)` for scroll distance. With wheel smoothing, track the document position directly with `scrub: true`. Reserve 2.5% of a step on each side of interior anchors for a short reading pause. With native touch scrolling, use a `0.72` scrub and 6% pauses. Switch the active index at the midpoint of each transition. Reveal the heading letter by letter before the rows and artwork settle.

Use fractions of a scroll step from the start of panel travel. Let the last stretch settle into the reading pause. Keep the hero words, monitor and layout aligned with their panel so the artwork gets the viewer’s attention.

| Panel | Lead | Supporting content |
| --- | --- | --- |
| Work | Upright heading rises from 23% to 65% | Index settles from 40% to 80%. Reveal the first preview with a stepped edge from 52% to 86%. |
| Experience | Piko stamps the checkmark as the heading rises from 30% to 72% | Links and records follow from 40% to 80%. |
| Playground | Nyanpiko flies in first. The heading follows from 52% to 76%. | Show the channel controls together from 62% to 82%. |
| About | Let the portrait flash lead. Start the name 40% of a step before landing. | Start the bio 34% before landing and finish the actions with 4% to spare. |

Keep Work vertically centered below the navigation. Give the chapter headings and their controls separate space, with tighter gaps on short screens. On phones, separate the channel picker from the monitor and the portrait from the introduction.

The first interactive chapter mascot appears in Experience. The unused pixel chase remains available in [MascotFlight](src/components/MascotFlight.tsx) and as the `chase` action in [ChapterMascot](src/components/ChapterMascot.tsx).

### Mascot behavior

| Section | Scroll entrance | After entrance |
| --- | --- | --- |
| Experience | Turn into pixels as the green checkmark lands. | Spring the checkmark upward with pixel sparks. |
| Playground | Nyanpiko flies in from the right, dips, then eases up into a hover. Reveal the lime and violet trail one square pixel column at a time. | Fly in place automatically. Each trail column follows Nyanpiko’s bob by one 80ms frame in a 12-frame loop. Keep the wave moving until the last pixel leaves the viewport. No click target. |
| About | Piko’s antenna burns like a fuse. Piko squeezes his eyes shut and bursts into pixels that assemble Hafidz’s portrait. He returns over the shoulder. | Select Piko to send a pixel heart behind the portrait to the lime sparkle. Select Piko again to bring it back. Hover over Hafidz for color. Click, tap or use the keyboard to send a ripple through the bubble. |
| Contact | Turn into pixels before sending the envelope and disappearing. | Decorative only. |

Give the portrait its own violet pixel speech bubble on the left. On phones, center the bubble above the introduction. Clip the shirt to the bubble including its stepped tail and let the hair extend above it. Set the entire “Hi, I’m Hafidz.” heading in upright Archivo 900 with the name in violet. Size it to the bio column and reveal it letter by letter.

In the horizontal layout, let Piko’s flash lead. Start the upright letters rising when the bio column enters view, 62% of the way from Playground to About. Bring in the lead, supporting paragraph, education and actions in reading order. Finish as the panel settles and reverse with the scroll. In vertical layouts, reveal each group once as it enters the viewport.

Keep the [pixel burst](src/components/portraitBurst.ts) silent and tied to scroll progress. Squash Piko as the fuse burns down, then snap into one lime and gold flash. A violet shockwave expands past the flash as fragments fly outward at different speeds. Keep the page steady. As each piece lands it uncovers its own cell of the actual artwork. Assemble the eyes together, then the hair, shoulders and bubble. Reverse along the same paths when scrolling back. Show the finished portrait immediately with reduced motion.

Use only [The Creative Developer](public/portraits/hafidz.webp) for About. Unlocking Channel 00 changes the lime sparkle into a heart without changing the portrait. A manual selection takes priority. The SVG filter in [AboutPortrait](src/components/AboutPortrait.tsx) keys out the neutral studio backdrop.

**Secret Photobomb** plays once per tab after Channel 00 unlocks. Wait until the photo has loaded, its scroll reveal has finished and the portrait is in view. Piko peeks over the left shoulder, tilts and winks, ducks behind the shirt and reappears on the right over 720ms with `sine.inOut`. Keep the button stationary and give its heart action priority. Skip this entrance with reduced motion. Remember playback in session storage, falling back to memory when storage is blocked.

For [portrait interactions](src/components/portraitMotion.ts), reveal color in a 280ms wave of square cells only while the mouse hovers over the hair, face or shirt. Trace the hit area again if the photo or its framing changes. Keep the portrait monochrome on touch. Clicking or tapping the silhouette sends a 620ms ripple of pixel fragments from the point of contact through the violet bubble. Enter and Space start it from the center. Keep it behind Piko and the photo. With reduced motion, darken the bubble only during the press.

Time the 480ms heart delivery to Piko’s crouch and jump. Keep the heart inside the bubble SVG behind the cutout so the hair hides the middle of the arc. Scatter six pixels for 200ms on landing. Reverse in place on rapid input and apply the final heart state directly for keyboard activation or reduced motion.

When the mouse approaches Piko, tuck the artwork behind the shoulder over 240ms with `--ease-out`. Keep the button still. Let Piko spring out to throw the heart and peek again as the mouse moves away. On touch, fold the hiding gesture into the first tap so it still delivers the heart.

Keep the period in “Hafidz.” as real punctuation. Its 44px square hover and tap area reveals a pair of pixel eyes without shifting the heading. Open the eyes over 160ms with `--ease-out`, blink once and stay open until the mouse leaves. On touch, hide the eyes after 900ms. With reduced motion, keep the eyes still and skip the hiding gesture.

After landing, [Piko](src/components/ScrollMascot.tsx) blinks and follows a fine pointer with his eyes. Keep jump interactions in Experience and About. Center the entire flight silhouette above the Playground heading on phones. Stop idle motion offscreen and show a still Piko without a trail for reduced motion.

In vertical sections, reserve the mascot width plus `--brand-height` and `2.75rem` above the heading so the antenna can jump clear of the returning header. Start the entrance as the mascot’s origin enters the viewport. Finish when the section reaches 15% from the top or the page reaches its scroll limit. In Contact, reserve the mascot width plus `1.5rem` and finish when the footer reaches the top. Keep both entrances reversible.

### Reduced motion

With `prefers-reduced-motion: reduce`, show content immediately in vertical order. Keep the vector wordmark and static chapter illustrations. Disable page transitions, decorative motion and smooth scrolling, and hide the progress line and Contact mascot. Preserve project selection, links, and user-controlled media.

## Visual QA

- [ ] Check widths of 320, 390, 768, 1024, and 1440px. Compare the wordmark, heading edges, rules, and spacing. Test both sides of the 960 × 680px transition.
- [ ] Inspect the wordmark at rest, midway through the transition, and fully pixelated. Check its width and the face on both light and dark surfaces.
- [ ] Test long titles and enlarged text. Check for clipped words, icons, and focus outlines. Verify hero contrast with the pixel field still and moving.
- [ ] Use “Skip to content,” Tab, Shift+Tab, and direct section URLs. Confirm that each focused element is visible and that scrolling backward reverses panel transitions.
- [ ] Activate “ideas” with touch and keyboard. Follow the header links in both layouts and close the compact menu with Escape.
- [ ] Complete the four-word cycle, test the terminal commands and project links, then return to the profile channel. Reload and reopen Channel 00 in the same tab.
- [ ] Switch projects with the keyboard and touch. Open each case study and return to its section. Check the stacked project links with scripting disabled.
- [ ] Switch archive layouts, combine and clear filters, then return to the same item with browser Back and “Back to archive.” Check the scroll indicator and Contact after filtering.
- [ ] Test screenshot zoom, keyboard focus return, and video playback. Check that each placeholder is labeled and that private projects have no demo URL.
- [ ] Open the full timeline, jump between years when available, scroll in both directions, follow a project and return to the same entry. Check the CV download.
- [ ] Switch Playground channels with touch and arrow keys. Check the screen action and the monitor position after “Tune in,” reload and browser history navigation.
- [ ] Enter About after unlocking Channel 00. Check the wink, the return behind the shirt and the ordinary entrance on a second visit. Activate each interactive mascot and test the email controls.
- [ ] Test an unknown URL, tune the TV with touch and keyboard, open a chapter, and check the home link without scripting.
- [ ] Repeat navigation with reduced motion enabled. Verify that content is immediately readable and no decorative animation blocks an action.

## Design references

[MiMic Ledger](https://mimic.snurm.dev/?d=ledg) informed the typographic rhythm and newspaper grid. [Champions for Good Club](https://www.champions4good.club/) informed the use of whitespace and moving type. Keep the Arcade palette, local fonts, artwork, and copy specific to fidzpolio.
