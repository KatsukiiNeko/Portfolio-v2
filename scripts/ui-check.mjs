import { chromium } from "playwright"
import { spawn } from "node:child_process"
import { readFileSync } from "node:fs"
import { fileURLToPath } from "node:url"
import { setTimeout as sleep } from "node:timers/promises"

const PORT = 4173
const BASE = `http://localhost:${PORT}/`
const WIDTHS = [360, 375, 390, 768, 1024, 1280, 1440]

const server = spawn("npm", ["run", "preview"], {
  stdio: "ignore",
  detached: true,
  shell: true, 
  cwd: fileURLToPath(new URL("..", import.meta.url)), 
})

const checks = []
const check = (name, ok, detail = "") => {
  checks.push({ name, ok, detail })
  console.log(`${ok ? "ok  " : "FAIL"}  ${name}${detail ? `  ${detail}` : ""}`)
}

for (let i = 0; i < 50; i++) {
  try {
    if ((await fetch(BASE)).ok) break
  } catch {
  }
  await sleep(200)
}

const browser = await chromium.launch()

try {
  for (const width of WIDTHS) {
    const page = await browser.newPage({ viewport: { width, height: 900 }, deviceScaleFactor: 2 })
    const errors = []
    page.on("console", m => m.type() === "error" && errors.push(m.text()))
    page.on("pageerror", e => errors.push(String(e)))
    await page.goto(BASE, { waitUntil: "networkidle" })
    await page.waitForTimeout(400)

    const m = await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - innerWidth,
      h2: document.querySelectorAll("h2").length,
      header: Math.round(document.querySelector("header").getBoundingClientRect().height),
    }))

    check(
      `@${width} no horizontal overflow`,
      m.overflow <= 1,
      `overflow=${m.overflow}`,
    )
    check(`@${width} 6 section headings`, m.h2 === 6, `h2=${m.h2}`)
    check(`@${width} nav stays one line`, m.header <= 80, `h=${m.header}px`)
    check(`@${width} console clean`, errors.length === 0, errors.join(" | "))

    // header, hero, section headings and footer all start on the same content edge
    const edges = await page.evaluate(() => {
      const left = s => document.querySelector(s)?.getBoundingClientRect().left ?? NaN
      return [".brand", ".hero-copy", "#work-title", ".footer-inner"].map(left)
    })
    const drift = Math.max(...edges) - Math.min(...edges)
    check(`@${width} one content edge (header, hero, work, footer)`, drift <= 1, `drift=${drift.toFixed(2)}px`)
    await page.close()
  }

  {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    const bad = []
    page.on("response", r => r.status() >= 400 && bad.push(`${r.status()} ${r.url()}`))
    await page.goto(BASE, { waitUntil: "networkidle" })
    await page.evaluate(() =>
      Promise.all(
        [...document.images].map(i => {
          i.loading = "eager"
          return i.decode().catch(() => {})
        }),
      ),
    )

    const imgs = await page.evaluate(() =>
      [...document.images].map(i => ({ ok: i.complete && i.naturalWidth > 0, src: i.currentSrc })),
    )
    check("all images decode", imgs.every(i => i.ok), JSON.stringify(imgs.filter(i => !i.ok)))
    check("no 4xx/5xx responses", bad.length === 0, bad.join(", "))

    await page.click('button[aria-label="Switch to light theme"]')
    await page.waitForTimeout(300)
    const theme = await page.evaluate(() => ({
      attr: document.documentElement.dataset.theme,
      stored: localStorage.getItem("kn-theme"),
      bg: getComputedStyle(document.body).backgroundColor,
    }))
    check(
      "theme toggle persists",
      theme.attr === "light" && theme.stored === "light" && theme.bg === "rgb(234, 223, 207)",
      JSON.stringify(theme),
    )
    await page.close()
  }

  {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    await page.goto(BASE, { waitUntil: "networkidle" })

    const firstCard = page.locator('button[aria-label^="Open details"]').first()
    await firstCard.click()
    await page.waitForTimeout(400)
    const opened = await page.isVisible('[role="dialog"]')
    const focused = await page.evaluate(() => !!document.activeElement?.closest('[role="dialog"]'))
    await page.keyboard.press("Escape")
    // the dialog leaves with a short fade while its image flies back to the gallery
    const closed = await page
      .waitForSelector('[role="dialog"]', { state: "detached", timeout: 1500 })
      .then(() => true, () => false)
    check("modal opens", opened)
    check("modal traps focus", focused)
    check("modal closes on Escape", closed)

    await page.close()
  }

  for (const [width, expectMenu] of [
    [390, false],
    [768, true],
  ]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } })
    await page.goto(BASE, { waitUntil: "networkidle" })
    const menu = await page.locator("header ul").first().isVisible()
    const burger = await page
      .locator('button[aria-label="Toggle navigation menu"]')
      .isVisible()
    check(`@${width} nav collapses correctly`, menu === expectMenu && burger !== expectMenu)
    await page.close()
  }

  {
    const page = await browser.newPage({ viewport: { width: 390, height: 844 } })
    await page.goto(BASE, { waitUntil: "networkidle" })
    const small = await page.evaluate(() =>
      [...document.querySelectorAll("button, a[href]")]
        .filter(e => e.offsetParent !== null && !e.classList.contains("sr-only"))
        .map(e => {
          const r = e.getBoundingClientRect()
          return {
            t: (e.textContent || e.ariaLabel || "").trim().slice(0, 20),
            w: Math.round(r.width),
            h: Math.round(r.height),
          }
        })
        .filter(x => x.w < 44 || x.h < 44),
    )
    check("mobile targets >= 44px", small.length === 0, JSON.stringify(small))
    await page.close()
  }

  {
    const page = await browser.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 3,
    })
    await page.goto(BASE, { waitUntil: "networkidle" })
    await page.waitForTimeout(500)

    const layout = await page.evaluate(() => {
      const canvas = document.querySelector("canvas")
      const tiny = [...document.querySelectorAll("p, li, span, a, dd, dt, h3, label")]
        .filter(e => e.offsetParent !== null && e.textContent.trim())
        .map(e => ({ t: e.textContent.trim().slice(0, 20), s: parseFloat(getComputedStyle(e).fontSize) }))
        .filter(x => x.s < 12)
      return {
        overflow: document.documentElement.scrollWidth - innerWidth,
        layoutW: innerWidth,
        tiny,
        touchAction: canvas ? getComputedStyle(canvas).touchAction : "none",
      }
    })
    check(
      "phone @dpr3 no horizontal overflow",
      layout.overflow <= 1,
      `overflow=${layout.overflow}, layoutWidth=${layout.layoutW}`,
    )
    check("phone: no text under 12px", layout.tiny.length === 0, JSON.stringify(layout.tiny.slice(0, 5)))
    check("phone: canvas allows vertical pan", layout.touchAction === "pan-y", layout.touchAction)

    const cdp = await page.context().newCDPSession(page)
    const swipe = async el => {
      await page.evaluate(() => scrollTo({ top: 0, behavior: "instant" }))
      await page.waitForTimeout(300)
      const start = await page.evaluate(() => scrollY)
      const x = el.x + el.width / 2
      const y = Math.min(el.y + el.height / 2, 800)
      await cdp.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] })
      for (let i = 1; i <= 8; i++) {
        await cdp.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: y - i * 25 }] })
        await new Promise(r => setTimeout(r, 25))
      }
      await cdp.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] })
      await page.waitForTimeout(600)
      return Math.abs((await page.evaluate(() => scrollY)) - start)
    }
    const control = await swipe(await page.locator("#hero h1").boundingBox())
    const overCanvas = await swipe(await page.locator(".hero-scene").boundingBox())
    check(
      "phone: swipe over canvas scrolls the page",
      control >= 40 && overCanvas >= control * 0.6,
      `canvas=${overCanvas}px vs control=${control}px`,
    )
    await page.close()
  }

  {
    const page = await browser.newPage({
      viewport: { width: 667, height: 375 },
      isMobile: true,
      hasTouch: true,
      deviceScaleFactor: 3,
    })
    await page.goto(BASE, { waitUntil: "networkidle" })
    await page.waitForTimeout(500)

    const geo = await page.evaluate(() => ({
      vh: innerHeight,
      overflow: document.documentElement.scrollWidth - innerWidth,
      hero: Math.round(document.getElementById("hero").getBoundingClientRect().height),
    }))
    check("landscape: no horizontal overflow", geo.overflow <= 1, `overflow=${geo.overflow}`)
    check("landscape: hero within 1.75 screens", geo.hero <= geo.vh * 1.75, `${geo.hero}/${geo.vh}px`)

    await page.click('button[aria-label="Toggle navigation menu"]')
    await page.waitForTimeout(500)
    const menu = await page.evaluate(() => {
      const el = document.getElementById("mobile-menu")
      const r = el.getBoundingClientRect()
      return { open: !el.hidden && r.height > 0, bottom: Math.round(r.bottom), vh: innerHeight }
    })
    check(
      "landscape: every menu link reachable",
      menu.open && menu.bottom <= menu.vh + 1,
      `bottom=${menu.bottom} vh=${menu.vh}`,
    )
    await page.close()
  }

  {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    await page.goto(BASE, { waitUntil: "networkidle" })
    await page.keyboard.press("Tab")
    const first = await page.evaluate(() => ({
      text: document.activeElement?.textContent?.trim(),
      visible: document.activeElement?.getBoundingClientRect().top >= 0,
    }))
    check(
      "skip link is the first tab stop",
      first.text === "Skip to content" && first.visible,
      JSON.stringify(first),
    )
    await page.close()
  }

  // hero geometry: the text block and the constellation share one centre line, and the hero
  // fills the first screen below the header
  for (const [width, height] of [
    [1024, 768],
    [1280, 900],
    [1440, 900],
    [1920, 1080],
  ]) {
    const page = await browser.newPage({ viewport: { width, height } })
    await page.goto(BASE, { waitUntil: "networkidle" })
    await page.waitForTimeout(1800)
    const g = await page.evaluate(() => {
      const r = s => document.querySelector(s).getBoundingClientRect()
      const copy = r(".hero-copy")
      const scene = r(".hero-scene")
      const hero = r("#hero")
      return {
        dy: copy.top + copy.height / 2 - (scene.top + scene.height / 2),
        heroH: hero.height,
        want: Math.min(innerHeight - r(".header").height, 896),
        heroMid: hero.top + hero.height / 2,
        copyMid: copy.top + copy.height / 2,
      }
    })
    check(`@${width} hero text and constellation share one centre line`, Math.abs(g.dy) <= 2, `dy=${g.dy.toFixed(1)}px`)
    check(`@${width} hero fills the first screen`, g.heroH >= g.want - 1, `${Math.round(g.heroH)}px vs ${Math.round(g.want)}px`)
    check(`@${width} hero content is centred in the hero`, Math.abs(g.copyMid - g.heroMid) <= 2, `off=${(g.copyMid - g.heroMid).toFixed(1)}px`)
    await page.close()
  }

  // line length: no paragraph runs past 80 characters per line
  for (const width of [390, 1440]) {
    const page = await browser.newPage({ viewport: { width, height: 900 } })
    await page.goto(BASE, { waitUntil: "networkidle" })
    await page.waitForTimeout(1500)
    const widest = await page.evaluate(() => {
      let worst = { cpl: 0, text: "" }
      const nodes = document.querySelectorAll(".hero-lead, .lead, .greeting, .feature-body .muted, .split-main .muted, .row-desc")
      for (const el of nodes) {
        const t = [...el.childNodes].find(n => n.nodeType === 3 && n.textContent.trim().length > 40)
        if (!t) continue
        const text = t.textContent
        const lines = new Map()
        const range = document.createRange()
        for (let i = 0; i < text.length; i++) {
          range.setStart(t, i)
          range.setEnd(t, i + 1)
          const rect = range.getClientRects()[0]
          if (!rect) continue
          const key = Math.round(rect.top)
          lines.set(key, (lines.get(key) ?? 0) + 1)
        }
        const cpl = Math.max(...lines.values())
        if (cpl > worst.cpl) worst = { cpl, text: text.trim().slice(0, 30) }
      }
      return worst
    })
    check(`@${width} paragraphs stay under 80 characters per line`, widest.cpl <= 80, `${widest.cpl} ("${widest.text}")`)
    await page.close()
  }

  // scroll progress follows the page from 0 to 1
  {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    await page.goto(BASE, { waitUntil: "networkidle" })
    const scale = () =>
      page.evaluate(() => new DOMMatrix(getComputedStyle(document.querySelector(".progress")).transform).a)
    const top = await scale()
    await page.evaluate(() => scrollTo({ top: document.body.scrollHeight, behavior: "instant" }))
    await page.waitForTimeout(300)
    const bottom = await scale()
    check("scroll progress runs from 0 to 1", top < 0.02 && bottom > 0.98, `top=${top.toFixed(3)} bottom=${bottom.toFixed(3)}`)
    await page.close()
  }

  // reduced motion: content is there at once, scroll is not smoothed, the 3D frame stands still
  {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, reducedMotion: "reduce" })
    const page = await context.newPage()
    const errors = []
    page.on("console", m => m.type() === "error" && errors.push(m.text()))
    await page.goto(BASE, { waitUntil: "networkidle" })
    await page.waitForTimeout(150)
    const state = await page.evaluate(() => ({
      word: getComputedStyle(document.querySelector("#hero h1 .word > span")).opacity,
      transform: getComputedStyle(document.querySelector("#hero h1 .word > span")).transform,
      smooth: getComputedStyle(document.documentElement).scrollBehavior,
      overflow: document.documentElement.scrollWidth - innerWidth,
    }))
    check("reduced motion: hero text visible at once, no offset", state.word === "1" && (state.transform === "none" || state.transform === "matrix(1, 0, 0, 1, 0, 0)"), JSON.stringify(state))
    check("reduced motion: smooth scrolling off", state.smooth === "auto", state.smooth)
    await page.waitForTimeout(1500)
    const box = await page.locator(".hero-scene").boundingBox()
    const a = await page.screenshot({ clip: box })
    await page.waitForTimeout(1200)
    const b = await page.screenshot({ clip: box })
    check("reduced motion: the 3D frame does not move", a.equals(b))
    check("reduced motion: console clean", errors.length === 0, errors.join(" | "))
    await context.close()
  }

  // dialog: scroll lock while open, focus back on the opener when it closes
  {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    const errors = []
    page.on("console", m => m.type() === "error" && errors.push(m.text()))
    page.on("pageerror", e => errors.push(String(e)))
    await page.goto(BASE, { waitUntil: "networkidle" })
    const opener = page.locator('button[aria-label^="Open details"]').nth(1)
    await opener.scrollIntoViewIfNeeded()
    const label = await opener.getAttribute("aria-label")
    await opener.focus()
    await opener.press("Enter")
    await page.waitForTimeout(900)
    const open = await page.evaluate(() => ({
      locked: document.body.style.overflow === "hidden",
      imgVisible: !!document.querySelector("#dialog-img") && document.querySelector("#dialog-img").getBoundingClientRect().height > 100,
    }))
    await page.click("#dialog-close")
    await page.waitForTimeout(900)
    const after = await page.evaluate(() => ({
      gone: !document.querySelector('[role="dialog"]'),
      unlocked: document.body.style.overflow === "",
      focus: document.activeElement?.getAttribute("aria-label"),
    }))
    check("dialog: image shown, page scroll locked", open.locked && open.imgVisible, JSON.stringify(open))
    check("dialog: closes, unlocks scroll, focus returns to the opener", after.gone && after.unlocked && after.focus === label, JSON.stringify(after))
    check("dialog: console clean through open and close", errors.length === 0, errors.join(" | "))
    await page.close()
  }

  // dot grid: a decorative layer that never takes a click and sits behind the content
  {
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
    await page.goto(BASE, { waitUntil: "networkidle" })
    const dots = await page.evaluate(() => {
      const cs = getComputedStyle(document.body, "::before")
      return { image: cs.backgroundImage, events: cs.pointerEvents, z: cs.zIndex, h: parseFloat(cs.height) }
    })
    check(
      "dot grid: drawn, inert, behind the content",
      dots.image.includes("radial-gradient") && dots.events === "none" && dots.z === "-1" && dots.h >= 720,
      JSON.stringify(dots),
    )
    await page.close()
  }

  // spacing lint: padding, margin and gap literals in site.css sit on the 4px grid
  {
    const css = readFileSync(new URL("../src/styles/site.css", import.meta.url), "utf8")
    const off = []
    for (const m of css.matchAll(/(?:^|[\s{;])((?:padding|margin|gap|row-gap|column-gap)[a-z-]*)\s*:\s*([^;}]+)/g)) {
      for (const px of m[2].matchAll(/(-?\d*\.?\d+)px/g)) {
        const n = Math.abs(parseFloat(px[1]))
        if (n > 2 && n % 4 !== 0) off.push(`${m[1]}: ${px[0]}`)
      }
    }
    check("spacing literals sit on the 4px grid", off.length === 0, off.join(", "))
  }
} finally {
  await browser.close()
  try {
    process.kill(-server.pid, "SIGTERM")
  } catch {
  }
}

const failed = checks.filter(c => !c.ok)
console.log(`\n${checks.length - failed.length}/${checks.length} checks passed`)
process.exit(failed.length ? 1 : 0)
