# Portfolio V2: build brief

You are the builder. The design, copy, data, colors, styles, images and 3D scene are finished. Your job is to turn `reference.html` into React components in this repo and prove it works.

**Order of work: plan, then build.** Your first deliverable is a filled-in `PLAN.md`, not code.

## Save quota

- Everything you need is in this folder. Do not browse the web, search for assets or references, or redesign anything.
- Read this file, `PLAN.md`, `reference.html`, the files in the plan reading list and the files you edit. Nothing else unless a check fails.
- Do not open `heroScene.ts` (about 1,500 lines, finished) or `package-lock.json`. You do not need to read `site.css`: use the class names in `reference.html`.
- Write all components first, then build once.
- If the same problem survives two fix attempts, log it in `PLAN.md`, then stop and report it.

## Plan first

`PLAN.md`, next to this file, is your blueprint and your notebook. It shows the owner what you are going to do and what you are thinking, and it lets a new session continue if your quota runs out.

**Before the first code change:**

1. Do the Git checks and create the branch (see Git). Set State to `planning`.
2. Read, once each: `reference.html`, `files/src/data/*.ts` and `files/src/three/HeroScene.tsx` (all in this folder), then the repo's `src/App.tsx` and the existing components you will change. Note what you need so you do not reread them.
3. Fill in sections 1–6 of `PLAN.md` in your own words. Do not copy this brief into it.
4. Set State to `waiting for go` and commit.
5. Tell the owner in five lines or fewer what you will do and what you need from them. Then **stop and wait**. If the owner's message already said "don't wait", set State to `building` and continue.

**While building:**

- Set State to `building` when you start. Follow the checklist order. After each group: tick the rows, update Status, add a log line, commit.
- Write a decision or doubt in section 4 when it happens, not at the end.
- If the code does not match the plan, update the plan first, then the code.
- If the plan and this brief disagree, this brief wins.

**Starting a new session:** read Status in `PLAN.md` before anything else.

| State | Do this |
| --- | --- |
| `not started` | Begin at step 1 above. |
| `planning` | Finish the plan. |
| `waiting for go` | Build only if the owner's message says go (or "don't wait"). Otherwise summarise the plan and wait. |
| `building` | Continue from "Next action". Do not replan or reread finished files. |
| `done` | Report. Change nothing unless asked. |

## Who this site belongs to

- **Katsukii Neko** (call them Neko), real name **Nguyen Phuong Minh Tan**. Vietnamese. GitHub: `KatsukiiNeko`.
- In their words: "just a small front-end junior and maybe AI engineering student".
- Studied at An Khanh High School (2023–2026). Studies at Can Tho University, College of Information and Communication Technology (2026–2032).
- Learning native iOS (by building Monochrome), AI engineering, and software engineering (through Basalt, an offline-first finance vault). Also does graphic design, video editing and color grading.
- Their lines: "adapt fast, ship readable" · "still learning, still building, still figuring things out." · "i'm a bit shy, but I do reply."
- Voice: first person, plain, modest, short. No hype words (passionate, expert, cutting-edge). Libra is their identity mark.

**Audience [ASSUMPTION]:** peers, recruiters and collaborators arriving from GitHub. **Goal:** they open a project, then say hello.

## Design in six lines

1. Two colors: sage green `#8CA986` and sand beige `#EADFCF`. Libra means balance: **sage acts** (buttons, accents), **sand speaks** (text on dark, ground in light mode).
2. Never sage text on sand or sand text on sage: the contrast is 1.96:1.
3. Dark first, with a matching light theme. About flips to the opposite theme (`.inverted`).
4. A two-tone "beam" rule sits above section headings.
5. Fonts: Bricolage Grotesque (display), Be Vietnam Pro (body), JetBrains Mono (meta). All support Vietnamese.
6. Calm: one hero constellation, short reveals, nothing else moving.

## Hard rules

- Never invent facts: stars, counts, experience, achievements, statistics, testimonials, project capabilities or URLs. If something is missing, write `[OWNER INPUT REQUIRED]` in your report, not on the page.
- Take copy from `src/data/*.ts` and `reference.html` as written.
- No new dependencies. Do not touch deployment config, credentials, API keys, `.env` files or the EmailJS constants.
- Colors come from tokens only. No hex values in components.
- No parallax, particles, decorative animation, 3D, gradients or glows beyond what the pack already ships.
- Do not rename CSS classes to Tailwind utility names such as `container`, `block` or `invert`. They collide and break the layout.

## Git

**First session** (State is `not started`):

1. Before changing anything, run `git status` and `git branch -a`, and identify the default branch (expected: `main`).
2. The only expected change is the untracked `docs/portfolio-v2/` folder (Git may show it as `docs/`), plus possibly the handoff zip, which you must not commit. If anything else is modified, staged or untracked: do not stash, delete, overwrite or stage it. Stop and report.
3. From the default branch: `git switch -c redesign/portfolio-v2`. If that branch already exists, stop and report.

**Later sessions** (any other State): work on `redesign/portfolio-v2` (switch to it if the tree is clean). Uncommitted changes are expected only in `PLAN.md`, in files of the checklist group in progress, and the untracked handoff zip. Anything else: do not touch it, stop and report.

**Always:** commit this folder and your work on that branch. Stage files by path, never `git add -A`. A commit in the middle of the work may not build yet: that is fine. Do not merge into `main`. Do not push or open a pull request unless the owner asks.

## Steps

0. Plan (see Plan first). Everything below starts only after that.
1. Install existing packages if `node_modules` is missing (`npm ci`).
2. Group A. Copy the finished files: `cp -R docs/portfolio-v2/files/. .`
   Replaces `index.html`, `src/index.css`, `src/data/*.ts`, `src/three/HeroScene.tsx`, `src/three/heroScene.ts`, `scripts/ui-check.mjs`, the icons and the Libra images. Adds `src/styles/` (including `hero-stars.css`), `scripts/hero-check.mjs` and new images. The build fails until the components are updated: that is expected.
3. Groups B to E. Update the components (table below). Group F: delete the unused ones.
4. `npm run build`, then `npm run check:ui` and `node scripts/hero-check.mjs`.
5. Walk through the acceptance list, set State to `done`, commit, report.

## Components (paths relative to `src/`)

`reference.html` is the source for markup, class names and order. Convert it to JSX (`className`, `strokeWidth`, self-closing tags). Image paths become `/assets/...`. External links get `target="_blank" rel="noopener noreferrer"`. This brief decides behaviour; the reference decides markup and look.

| File | Action | Notes |
| --- | --- | --- |
| `App.tsx` | update | Skip link (`.skip-link`, `href="#top"`, "Skip to content"), `Nav`, `<main id="top">` with Hero, NowLearning, Work, Design, About, Contact, then `Footer`. Keep `MotionConfig reducedMotion="user"`. |
| `components/Nav.tsx` | update | Links Work, Design, About, Contact in `<ul className="nav">`. Mark the section in view with `aria-current="true"` (IntersectionObserver). Theme: start from `document.documentElement.dataset.theme`, save to `localStorage` key `kn-theme` inside try/catch; button label "Switch to light theme" / "Switch to dark theme"; sun icon in dark, moon in light. Menu button: label "Toggle navigation menu", `aria-expanded`, `aria-controls="mobile-menu"`; menu closes on link click and Escape. Drop the old scrolled/backdrop state. |
| `components/Hero.tsx` | update | Section keeps `id="hero"` (the 3D scene needs it). Keep `HeroScene` lazy. Figure code below. The scene needs no other wiring: it draws into `#hero`, sizes itself to `.hero-scene`, follows `data-theme` on `<html>` and respects reduced motion. |
| `components/NowLearning.tsx` | new | The `.now` band, from `learning`. |
| `components/SectionHeading.tsx` | new | Beam, `h2`, optional intro line. |
| `components/Work.tsx` | new | `features`, then `moreProjects`. A feature with `image` gets an `<img width="800" height="450" loading="lazy">`; without it, copy the typographic tile (its strings are only in the reference). Odd indexes add `feature-reverse`. Put `data-project` on each project's block: the feature `id` (`basalt`, `monochrome`) on its `<article>`, and on each `<li>` of `moreProjects` the title in lower case with every run of other characters turned into `-` (`flowr-tui`, `rpg-remaster`, `json-updater`). The Libra stars in the hero jump to these. |
| `components/Design.tsx` | new | `designPieces`, `designNote`. `layout: "banner"` pieces go in `.design-banners`; the poster is `.design-poster`. Each image sits in a button labelled `` `Open details for ${title}` `` that opens the modal. |
| `components/ProjectModal.tsx` | update | Takes a `DesignPiece`. Keep focus handling, Escape, scroll lock and the fade. Use `.scrim` > `.dialog` (`role="dialog"`, `aria-modal`, `aria-labelledby`, `tabIndex={-1}`). Uncropped image, `h3`, description, tools, Close (`btn btn-ghost`). Remove live/code links. |
| `components/About.tsx` | update | `<section id="about" className="inverted">`. Data: `profile`, `education`, `recognition`, `toolbox`. |
| `components/Contact.tsx` | update | Restyle only: keep `SERVICE`, `TEMPLATE`, `PUBLIC_KEY`, the `sendForm` logic and field names `name`, `email`, `title`, `message`, hidden `time`. Left column: heading, intro, `socials`. "Sent" replaces only the form column (markup in a reference comment). Error: "Failed to send. Please try again later." in `.form-error` inside `aria-live="polite"`. While sending, disable the button and show "Sending…"; otherwise "Send message". |
| `components/Footer.tsx` | update | Current year, `profile.displayName`, links "Site source" (`profile.siteSource`) and "Back to top". |
| `components/Reveal.tsx` | update | `y: 12`, duration `0.48`, ease `[0.2, 0.7, 0.2, 1]`. Wrap the Work and Design headings, each feature, the design grid, and the `.split` block in About and Contact. Never wrap the hero, and never put a wrapper between a flex row and its children. |
| `Education`, `Expertise`, `Experience`, `EntryList`, `ProjectCard`, `Button`, `Section` (`.tsx`) | delete | After nothing imports them. |

Hero figure:

```tsx
<figure className="hero-figure">
  <Suspense fallback={<div className="hero-scene" />}>
    <HeroScene />
  </Suspense>
  <figcaption className="meta">Libra</figcaption>
</figure>
```

## Layout (already in the CSS: add no breakpoints)

| Viewport | Expected |
| --- | --- |
| under 768px wide | Menu button. Hero, features and design stack. About and Contact become two columns near 730px. |
| 768px to about 835px | Inline nav. Hero, features and design still stacked. |
| from about 840px | Two-column hero, features and design. |
| short landscape (e.g. 667×375) | Hero text and figure side by side. |

## Acceptance

- [ ] `npm run build` exits 0.
- [ ] `npm run check:ui` ends with `45/45 checks passed` (the script passed against a test build of this pack).
- [ ] `node scripts/hero-check.mjs` ends with `72/72 checks passed` (five Libra star buttons, the "Real distances" switch, a jump to each project).
- [ ] `grep -rniIE '814de5|a47ef0|6a3bd4|6e30e3|33245c' src public index.html` prints nothing (old purple).
- [ ] `grep -rnE 'fa-|font-awesome' src index.html` prints nothing.
- [ ] `grep -rnE '#[0-9a-fA-F]{3,8}\b' src/components src/App.tsx` prints nothing.
- [ ] The theme button switches between both themes, and the choice survives a reload.
- [ ] Keyboard only: the first Tab shows the skip link; every control is reachable; Escape closes the menu and the dialog; focus returns after the dialog.
- [ ] With reduced motion on, sections appear without moving.
- [ ] The page shows no link that is missing from the data files or the reference.
- [ ] `git diff main -- package.json package-lock.json vite.config.ts` is empty.
- [ ] `PLAN.md` matches what you built: every row ticked or explained, no `…` left.

## If a check cannot run

- Playwright browser missing: run `npx playwright install chromium` once. If that fails, report `check:ui` and `hero-check` as **not run**.
- "console clean" fails only because fonts are blocked or the machine cannot create a WebGL context: report it. The scene already falls back to a static constellation.
- Never edit `ui-check.mjs` to make a check pass.

## Open items for the owner (list in your report, do not act)

1. The hero line and About paragraph were drafted from the GitHub README: please confirm.
2. The Kaoru banner artwork reads "Kaoru Watari", but the old data called it "Kaoruko Waguri". It is now titled "Kaoru banner".
3. Check the LinkedIn address (it contains "undefined") and the X account.
4. Location "Can Tho, Vietnam" came from the old live site.
5. Should the name be shown with Vietnamese diacritics? `[OWNER INPUT REQUIRED]`
6. No longer shown: date of birth, the project category filter, Interests, Expertise, and the old "Portfolio Website" project.
7. The 3D constellation was kept and recolored. For a calmer page, it can be replaced by the static version in `HeroScene.tsx`.

## Final report

Branch and commit SHA · build, `check:ui` and `hero-check` results · files added, changed and deleted · any deviation and why · what you could not verify · rows in `PLAN.md` marked "Sure? no" · the open items above.
