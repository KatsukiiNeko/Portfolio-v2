# Hero upgrade: real depth, stars as project links, palette colours

Everything you need is in this folder. Do not search the web, and do not open files other than the ones named here.

## What it adds

1. **Real distances.** Drag the figure, or press the "Real distances" switch, and the five Libra stars slide to their real distances from Earth (light-years from the HYG catalog). The front view is unchanged.
2. **Stars as projects.** Each star is a real button. Pressing it scrolls to one project and moves focus there.
3. **Palette colours.** Star colours follow their real colour index, mapped into the sage and sand palette.

The only files that change are the two in `src/three/`, one new stylesheet, one new script, one import line and the `data-project` attributes in `Work.tsx`.

## Steps

1. Git: stay on the branch where Portfolio V2 was built. Run `git status` first and keep every change you did not make. Stage files by path. No merge, no pull request.
2. Copy these four files into the repo. Do not edit them; `heroScene.ts` is long on purpose and its star data is astronomical.

   ```
   cp docs/portfolio-v2/files/src/three/heroScene.ts   src/three/heroScene.ts
   cp docs/portfolio-v2/files/src/three/HeroScene.tsx  src/three/HeroScene.tsx
   cp docs/portfolio-v2/files/src/styles/hero-stars.css src/styles/hero-stars.css
   cp docs/portfolio-v2/files/scripts/hero-check.mjs   scripts/hero-check.mjs
   ```

3. `src/index.css`: add `@import "./styles/hero-stars.css";` on the line right after the `site.css` import.
4. `src/components/Work.tsx`: add a `data-project` attribute to each project's block, so the stars know where to jump.
   - Each feature's `<article>`: `data-project={feature.id}` (the ids are `basalt` and `monochrome`).
   - Each `<li>` in the "More on GitHub" list: `data-project={title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}` (gives `flowr-tui`, `rpg-remaster`, `json-updater`).
   - `docs/portfolio-v2/reference.html` shows all five.
5. Run, in this order:

   ```
   npm run build
   npm run check:ui
   node scripts/hero-check.mjs
   ```

   Expected: build exits 0, `45/45 checks passed`, `72/72 checks passed`.
6. Add one line to the Log in `docs/portfolio-v2/PLAN.md`, then commit the changed files by path. The docs files in this folder changed too (`BRIEF.md`, `reference.html`, this file); commit them with the rest.

## If something fails

- `hero-check` fails on a label overlap or a missing star in your own layout: report the width and the check name. Do not edit `heroScene.ts`.
- Playwright browser missing: run `npx playwright install chromium` once. If that fails, report both checks as **not run**.
- A project has no `data-project`: its star still works but scrolls to the Work section. Report it.

## Do not change

`package.json`, `package-lock.json`, `vite.config.ts`, `Hero.tsx`, `Contact.tsx` and its EmailJS values, and the deployment config. No new packages: `three` is already installed.

## Owner's choice, nothing for you to decide

Which star carries which project is one line each in `STAR_PROJECTS` at the top of `HeroScene.tsx`. Leave it as shipped.

## Final report

Branch and commit SHA, the three results, files changed, anything you could not verify.
