import { useEffect, useRef, useState } from "react"
import { initHeroThree, type HeroStarLink, type HeroThree } from "./heroScene"

// One Libra star per project, in page order. β is the brightest star, so it carries the flagship;
// γ is the hub where three lines meet, so it carries the tool that feeds every project's data.
// `id` must match the data-project attribute on that project's block in Work.tsx.
const STAR_PROJECTS: HeroStarLink[] = [
  { star: "beta", id: "basalt", label: "Basalt" },
  { star: "alpha2", id: "monochrome", label: "Monochrome" },
  { star: "sigma", id: "flowr-tui", label: "Flowr.TUI" },
  { star: "theta", id: "rpg-remaster", label: "RPG Remaster" },
  { star: "gamma", id: "json-updater", label: "JSON Updater" },
]

function goToProject(id: string) {
  const el = document.querySelector<HTMLElement>(`[data-project="${id}"]`) ?? document.getElementById("work")
  if (!el) return
  // Follows the page's scroll-behavior, which is "auto" when motion is reduced.
  el.scrollIntoView({ block: "center" })
  if (!el.hasAttribute("tabindex")) el.setAttribute("tabindex", "-1")
  el.focus({ preventScroll: true })
  el.setAttribute("data-flash", "")
  window.setTimeout(() => el.removeAttribute("data-flash"), 1600)
}

export default function HeroScene() {
  const host = useRef<HTMLDivElement>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const el = host.current
    if (!el) return

    let instance: HeroThree | null = null
    try {
      instance = initHeroThree(el, { links: STAR_PROJECTS, onSelect: goToProject })
    } catch {
      instance = null
    }

    if (!instance) {
      setFailed(true)
      return
    }

    return () => {
      instance?.destroy()
      instance = null
    }
  }, [])

  if (failed) return <Constellation />

  return <div ref={host} aria-hidden="true" className="hero-scene" />
}

/** Static Libra constellation fallback, shown when WebGL is unavailable or fails to initialize. */
function Constellation() {
  return (
    <div className="hero-scene">
      <svg className="constellation" viewBox="690 130 430 490" role="img" aria-label="Libra constellation">
        <g fill="none" stroke="var(--c-accent-text)" opacity="0.24">
          <circle cx="905" cy="340" r="175" strokeDasharray="3 5" strokeWidth="1" />
          <circle cx="926" cy="180" r="34" strokeWidth="0.9" />
          <circle cx="1054" cy="318" r="30" strokeWidth="0.9" />
          <circle cx="835" cy="291" r="24" strokeWidth="0.9" />
        </g>
        <path
          d="M746 333 L835 291 L926 180 L1054 318 L985 505 L835 291"
          fill="none"
          stroke="var(--c-accent-text)"
          strokeWidth="1.5"
        />
        <g fill="var(--c-foreground)">
          <circle cx="746" cy="333" r="3.5" />
          <circle cx="835" cy="291" r="4" />
          <circle cx="926" cy="180" r="7" />
          <circle cx="1054" cy="318" r="6.5" />
          <circle cx="985" cy="505" r="5" />
        </g>
        <g fill="none" stroke="var(--c-accent-text)">
          <circle cx="926" cy="180" r="16" />
          <circle cx="1054" cy="318" r="14" />
        </g>
        <g fill="var(--c-foreground-muted)" opacity="0.7">
          <circle cx="834" cy="565" r="3" />
          <circle cx="827" cy="600" r="3" />
          <circle cx="718" cy="198" r="1.8" />
          <circle cx="1085" cy="190" r="1.5" />
          <circle cx="1075" cy="590" r="2" />
          <circle cx="725" cy="475" r="1.5" />
        </g>
        <text x="926" y="150" textAnchor="middle">Zubeneschamali</text>
        <text x="1030" y="323" textAnchor="end">Zubenelgenubi</text>
        <text x="1002" y="522">Brachium</text>
      </svg>
    </div>
  )
}
