import { chromium } from "playwright"
import { spawn } from "node:child_process"
import { fileURLToPath } from "node:url"
import { setTimeout as sleep } from "node:timers/promises"

// Checks the 3D hero's star buttons and the "Real distances" switch. Run: node scripts/hero-check.mjs
// (build first: it serves `npm run preview`).
const PORT = 4173
const BASE = `http://localhost:${PORT}/`
const WIDTHS = [360, 390, 768, 1024, 1280, 1440]

const server = spawn("npm", ["run", "preview"], { stdio: "ignore", detached: true, shell: true, cwd: fileURLToPath(new URL("..", import.meta.url)) })

const checks = []
const check = (name, ok, detail = "") => {
  checks.push({ name, ok, detail })
  console.log(`${ok ? "ok  " : "FAIL"}  ${name}${detail ? `  ${detail}` : ""}`)
}

for (let i = 0; i < 50; i++) {
  try {
    if ((await fetch(BASE)).ok) break
  } catch {}
  await sleep(200)
}

const browser = await chromium.launch()

const rects = page =>
  page.evaluate(() =>
    [...document.querySelectorAll(".star-link")].map(b => {
      const r = b.getBoundingClientRect()
      return { x: r.x + r.width / 2, y: r.y + r.height / 2, w: r.width, h: r.height, label: b.getAttribute("aria-label") }
    }),
  )

const open = async (width, height, opts = {}, theme = "dark") => {
  const page = await browser.newPage({ viewport: { width, height }, ...opts })
  const errors = []
  page.on("console", m => m.type() === "error" && errors.push(m.text()))
  page.on("pageerror", e => errors.push(String(e)))
  await page.addInitScript(t => localStorage.setItem("kn-theme", t), theme)
  await page.goto(BASE, { waitUntil: "networkidle" })
  await page.waitForTimeout(2600)
  return { page, errors }
}

try {
  for (const width of WIDTHS) {
    const { page, errors } = await open(width, 900)
    const tag = `@${width}`

    const stars = await rects(page)
    check(`${tag} five star buttons, each at least 44px`, stars.length === 5 && stars.every(s => s.w >= 43.9 && s.h >= 43.9), JSON.stringify(stars.map(s => [Math.round(s.w), Math.round(s.h)])))
    check(`${tag} every star button has a name`, stars.every(s => /^Go to .+\. Star .+ light-years from Earth\.$/.test(s.label || "")))

    const m = await page.evaluate(() => {
      const host = document.querySelector(".hero-scene").getBoundingClientRect()
      const hit = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
      const text = [...document.querySelectorAll("#hero-name, .hero-lead, .tagline, .actions .btn")].map(e => e.getBoundingClientRect())
      const mine = [...document.querySelectorAll(".star-link-text, .star-depth")]
        .filter(e => getComputedStyle(e).display !== "none")
        .map(e => e.getBoundingClientRect())
      return {
        overflow: document.documentElement.scrollWidth - innerWidth,
        outside: [...document.querySelectorAll(".star-link")].filter(b => { const r = b.getBoundingClientRect(); const cx = r.x + r.width / 2, cy = r.y + r.height / 2; return cx < host.left - 8 || cx > host.right + 8 || cy < host.top - 8 || cy > host.bottom + 8 }).length,
        collisions: mine.filter(a => text.some(t => hit(a, t))).length,
      }
    })
    check(`${tag} no horizontal overflow`, m.overflow <= 0, `${m.overflow}px`)
    check(`${tag} stars sit inside the figure box`, m.outside === 0)
    check(`${tag} labels and switch stay clear of the hero text`, m.collisions === 0, `${m.collisions} overlaps`)

    const sw = page.locator(".star-depth")
    const before = await rects(page)
    check(`${tag} switch starts off`, (await sw.getAttribute("aria-pressed")) === "false")
    await sw.click()
    await page.waitForTimeout(3200)
    const apart = await rects(page)
    const moved = apart.filter((a, i) => Math.hypot(a.x - before[i].x, a.y - before[i].y) > 15).length
    check(`${tag} switch spreads the stars to their real distances`, (await sw.getAttribute("aria-pressed")) === "true" && (await page.locator(".star-links").getAttribute("data-apart")) === "true" && moved >= 3, `${moved} stars moved`)
    const ov = await page.evaluate(() => {
      const hit = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top
      // only the part that is showing: the name or the distance, not the hidden twin in the same cell
      const els = [...document.querySelectorAll(".star-link-name, .star-link-dist, .star-depth")].filter(e => getComputedStyle(e).display !== "none" && +getComputedStyle(e).opacity > 0.5)
      const r = els.map(e => e.getBoundingClientRect())
      let n = 0
      for (let i = 0; i < r.length; i++) for (let j = i + 1; j < r.length; j++) if (hit(r[i], r[j])) n++
      return n
    })
    check(`${tag} no labels overlap each other in the side view`, ov === 0, `${ov} overlaps`)
    await sw.click()
    await page.waitForTimeout(6500)
    check(`${tag} switch returns to the sky view`, (await page.locator(".star-links").getAttribute("data-apart")) === "false")
    check(`${tag} no console errors`, errors.length === 0, errors.slice(0, 2).join(" | "))
    await page.close()
  }

  {
    const { page } = await open(1440, 900)
    const ids = ["basalt", "monochrome", "flowr-tui", "rpg-remaster", "json-updater"]
    const stars = await rects(page)
    for (let i = 0; i < ids.length; i++) {
      await page.evaluate(() => scrollTo(0, 0))
      await page.waitForTimeout(900)
      await page.locator(".star-link").nth(i).click()
      await page.waitForTimeout(1500)
      const r = await page.evaluate(id => {
        const el = document.querySelector(`[data-project="${id}"]`)
        const b = el?.getBoundingClientRect()
        return { found: !!el, focused: document.activeElement === el, inView: !!b && b.top < innerHeight && b.bottom > 0 }
      }, ids[i])
      check(`click ${stars[i].label.split(".")[0]} goes to its project`, r.found && r.focused && r.inView, JSON.stringify(r))
    }
    await page.evaluate(() => scrollTo(0, 0))
    await page.waitForTimeout(900)
    const s0 = (await rects(page))[0]
    await page.mouse.move(s0.x, s0.y)
    await page.mouse.down()
    await page.mouse.move(s0.x + 130, s0.y + 10, { steps: 10 })
    await page.waitForTimeout(1500)
    const dragged = await page.evaluate(() => ({ apart: document.querySelector(".star-links").dataset.apart, y: scrollY, active: document.activeElement?.closest("[data-project]")?.dataset.project || null }))
    await page.mouse.up()
    check("dragging from a star turns the figure and does not follow the link", dragged.apart === "true" && dragged.y < 50 && !dragged.active, JSON.stringify(dragged))
    await page.close()
  }

  {
    const { page } = await open(1440, 900)
    await page.keyboard.press("Tab")
    let reached = 0
    for (let i = 0; i < 20 && reached < 6; i++) {
      const info = await page.evaluate(() => {
        const a = document.activeElement
        return { star: a?.classList.contains("star-link") || a?.classList.contains("star-depth"), outline: a ? getComputedStyle(a).outlineStyle : "none" }
      })
      if (info.star) { reached++; if (info.outline === "none") { reached = -99; break } }
      await page.keyboard.press("Tab")
    }
    check("keyboard reaches the five stars and the switch, each with a focus ring", reached === 6, `reached ${reached}`)
    await page.keyboard.press("Space")
    await page.close()
  }

  for (const theme of ["dark", "light"]) {
    const { page } = await open(1440, 900, {}, theme)
    const c = await page.evaluate(() => {
      const lum = ([r, g, b]) => { const f = v => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4) }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b) }
      const rgb = s => s.match(/[\d.]+/g).slice(0, 3).map(Number)
      const fg = rgb(getComputedStyle(document.querySelector(".star-link")).color)
      const bg = rgb(getComputedStyle(document.body).backgroundColor)
      const [a, b] = [lum(fg), lum(bg)].sort((x, y) => y - x)
      return (a + 0.05) / (b + 0.05)
    })
    check(`${theme} theme: label contrast is at least 4.5`, c >= 4.5, c.toFixed(2))
    await page.close()
  }

  {
    const { page, errors } = await open(1440, 900, { reducedMotion: "reduce" })
    const stars = await rects(page)
    check("reduced motion: star buttons still work, switch hidden", stars.length === 5 && (await page.locator(".star-depth").isHidden()), `${stars.length} stars`)
    await page.locator(".star-link").nth(1).hover()
    check("reduced motion: no console errors", errors.length === 0)
    await page.close()
  }

  {
    const { page } = await open(667, 375)
    const labels = await page.evaluate(() => [...document.querySelectorAll(".star-link-text")].filter(e => getComputedStyle(e).display !== "none").length)
    const stars = await rects(page)
    check("short landscape: buttons stay, labels and switch drop away", stars.length === 5 && labels === 0, `${labels} labels`)
    await page.close()
  }
} finally {
  await browser.close()
  try { process.kill(-server.pid, "SIGTERM") } catch {}
}

const failed = checks.filter(c => !c.ok)
console.log(`\n${checks.length - failed.length}/${checks.length} checks passed`)
process.exit(failed.length ? 1 : 0)
