# Portfolio V2: plan and working notes

Your blueprint and notebook. Sections 1–6 must be filled in before you change any code.
Write short fragments, no pasted code, about 120 lines in total. Replace every `…`.

## Status

Keep this true: a new session reads it first.

- State: done
  <!-- one of: not started · planning · waiting for go · building · done -->
- Branch: redesign/portfolio-v2
- Last finished group: F Finish
- Next action: none
- Blocked by: nothing

## 1. What I understand

- The owner, in my own words (2 lines): Nguyen Phuong Minh Tan (Katsukii Neko / Neko), a Vietnamese front-end junior and AI engineering student at Can Tho University (2026–2032), building iOS/web apps and doing graphic design and video editing.
- Who visits, and what they should do: peers, recruiters, and collaborators from GitHub; inspect a project and send a message.
- The look, in one line: calm sage-on-dark and sand-on-light balance (`.inverted` on About), two-tone beam section headings, and one Libra constellation.
- The three rules I am most likely to break by accident: inventing copy/stats instead of copying `reference.html` and `src/data/*.ts`; putting `Reveal` between a flex row and its children or wrapping `Hero`; using Tailwind utility names (`container`, `block`, `invert`), hex values, or FontAwesome classes.

## 2. How it works

- Page order, and which component renders each part: `.skip-link` -> `Nav` -> `<main id="top">` (`Hero`, `NowLearning`, `Work`, `Design`, `About`, `Contact`) -> `Footer`; `ProjectModal` renders outside `<main>` when a design piece is selected.
- Data: `profile.ts` feeds `Hero`, `NowLearning`, `About`, `Contact`, `Footer`; `projects.ts` feeds `Work`, `Design`, `ProjectModal`; `resume.ts` feeds `About`.
- Theme: `index.html` reads `kn-theme` before paint into `html[data-theme]`; `Nav` syncs from `dataset.theme`, toggles dark/light with `try/catch` `localStorage`, shows sun (dark) or moon (light); `heroScene.ts` observes `data-theme`.
- Hero scene: `Hero.tsx` keeps `#hero`, lazy-loads `HeroScene` inside `figure.hero-figure` > `Suspense`; without WebGL `HeroScene.tsx` falls back to the static Libra `<svg className="constellation">`.
- Design dialog: `Design.tsx` buttons open `ProjectModal` with a `DesignPiece`; keeps scroll lock, Escape, scrim/Close button, Tab trap on `.dialog` (`aria-labelledby`), focus restore, and Motion fade.
- Contact form: `idle | sending | sent | error`; preserves EmailJS constants, `sendForm`, and field names (`name`, `email`, `title`, `message`, hidden `time`); `sent` replaces only `.split-side`; `error` renders `.form-error` inside `aria-live="polite"`.
- Styling: class names come verbatim from `reference.html` / `src/styles/site.css`, colors strictly from CSS tokens in `src/styles/tokens.css`.

## 3. What I will do

Work top to bottom. After each group: tick the rows, update Status, add a log line, commit.

| Done | Group | File | What changes | How I will know it works |
| --- | --- | --- | --- | --- |
| [x] | A Copy | `portfolio-v2/files/` into repo | Copy finished data, styles, `index.html`, `HeroScene`, icons, images, `ui-check.mjs` | Files present at root/src/public/scripts |
| [x] | B Frame | `App.tsx` | Skip link (`#top`), `Nav`, `<main>`, 6 sections, `Footer`, `MotionConfig` | Imports match new components |
| [x] | B Frame | `Nav.tsx` | Work/Design/About/Contact links, `IntersectionObserver` `aria-current`, `kn-theme`, SVG icons, mobile menu | Theme persists; Escape/click closes menu |
| [x] | B Frame | `Footer.tsx` | Current year, `profile.displayName`, `siteSource`, `#top` | Matches reference `.footer` markup |
| [x] | B Frame | `Reveal.tsx` | `y: 12`, `0.48s`, `[0.2, 0.7, 0.2, 1]`, reduced-motion static div | Sections reveal cleanly, static under reduced motion |
| [x] | C Top | `Hero.tsx` | Reference copy, primary/ghost actions, `hero-figure` + lazy `HeroScene` + Libra caption | `#hero` renders scene/fallback, no `Reveal` |
| [x] | C Top | `NowLearning.tsx` | New `.now` section mapping `learning` into `.now-grid` | Three learning items render under `#now-title` |
| [x] | D Work | `SectionHeading.tsx` | New `.section-head` with `.beam`, `h2`, optional `.lead` | Shared by Work and Design |
| [x] | D Work | `Work.tsx` | New `#work` with `features` (image or typographic tile, odd `.feature-reverse`) and `moreProjects` | Both features + 3 rows match reference |
| [x] | D Work | `Design.tsx` | New `#design.ruled` with `.design-banners`, `.design-poster`, `designNote`, modal trigger state | Clicking any piece opens `ProjectModal` |
| [x] | D Work | `ProjectModal.tsx` | Restyle to `.scrim` > `.dialog` for `DesignPiece`, uncropped image, remove live/code links | Focus trap, Escape, focus return work |
| [x] | E Bottom | `About.tsx` | `#about.inverted` `.split` with `profile`, `education`, `recognition`, `toolbox` | Panels match reference markup & order |
| [x] | E Bottom | `Contact.tsx` | `.split` with `socials`, keep EmailJS `sendForm`, `.panel` sent state inside `.split-side`, `.form-error` | Sending disables button; sent swaps form only |
| [x] | F Finish | delete unused components | Remove `Education`, `Expertise`, `Experience`, `EntryList`, `ProjectCard`, `Button`, `Section` | No unused imports remain |
| [x] | F Finish | build, `check:ui`, acceptance list | Run `npm run build`, `npm run check:ui`, greps, manual checks | Build 0, `45/45` checks, clean greps |

## 4. Decisions and doubts

| Question | I chose | Why | Sure? |
| --- | --- | --- | --- |
| Handoff folder is `portfolio-v2/` not `docs/portfolio-v2/` | Copy from `portfolio-v2/files/.` and store `PLAN.md` in `portfolio-v2/` | Matches actual directory layout in repo | yes |
| Untracked `.vite/` in repo root | Leave `.vite/` unstaged and stage committed files explicitly by path | Follows Git rule never to delete/stage unrelated cache | yes |
| `SectionHeading` vs inline `.beam`+`h2` in About/Contact | Use `SectionHeading` in Work & Design; check if About/Contact share it cleanly | About/Contact have `.split-main` without `.section-head` wrapper | yes |
| `ProjectModal` initial focus target | Focus `.dialog` (`tabIndex={-1}`) per brief and keep Tab trap + returnFocus | Matches brief ("Keep focus handling... `tabIndex={-1}`") | yes |

## 5. Risks

- `Reveal` placed inside a flex row or wrapping `Hero` could break layout or visibility: only wrap `SectionHeading` (Work/Design), each `article.feature`, `.design-grid`, and `.split` (About/Contact).
- `npm run check:ui` may need Playwright Chromium or headless WebGL fallback: verify Chromium availability if `check:ui` fails.

## 6. Questions for the owner

- Confirm whether `PLAN.md` looks good and reply to proceed with building (Groups A–F).

## 7. Log

Newest last. One line each: what happened → what I did.

- Branched `redesign/portfolio-v2` from `main`, read reference/data/components once, filled `PLAN.md` and set State to `waiting for go`.
- Group A: copied `portfolio-v2/files/.` into repo root and updated `PLAN.md`.
- Group B: updated `App.tsx`, `Nav.tsx`, `Footer.tsx`, `Reveal.tsx` and updated `PLAN.md`.
- Group C: updated `Hero.tsx`, added `NowLearning.tsx`, and updated `PLAN.md`.
- Group D: added `SectionHeading.tsx`, `Work.tsx`, `Design.tsx`, updated `ProjectModal.tsx`, and updated `PLAN.md`.
- Group E: updated `About.tsx`, `Contact.tsx`, and updated `PLAN.md`.
- Group F: deleted 7 unused components, ran `npm run build` (0 errors), `npm run check:ui` (`45/45` passed), acceptance greps/diff (clean), and set State to `done`.
