import { useEffect, useState } from "react"
import { AnimatePresence, motion } from "motion/react"
import { profile } from "../data/profile"
import { dur, ease } from "../motion"

const links = [
  { id: "hero", label: "Home" },
  { id: "work", label: "Work" },
  { id: "design", label: "Design" },
  { id: "about", label: "About" },
  { id: "contact", label: "Contact" },
]

export default function Nav() {
  const [theme, setTheme] = useState<"dark" | "light">(() =>
    document.documentElement.dataset.theme === "light" ? "light" : "dark",
  )
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState("")

  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try {
      localStorage.setItem("kn-theme", theme)
    } catch {
      // ignore storage access errors
    }
  }, [theme])

  useEffect(() => {
    const observer = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (entry.isIntersecting) setActive(entry.target.id)
        })
      },
      { rootMargin: "-72px 0px -60% 0px" },
    )
    links.forEach(({ id }) => {
      const el = document.getElementById(id)
      if (el) observer.observe(el)
    })
    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false)
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  const isDark = theme === "dark"

  return (
    <motion.header
      className="header"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: dur.reveal, ease }}
    >
      <nav className="wrap header-inner" aria-label="Main navigation">
        <a className="brand" href="#top">
          <svg
            viewBox="8 20 84 52"
            fill="none"
            strokeWidth="8"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M14 44 H32 A18 18 0 0 1 68 44 H86" stroke="var(--c-accent-text)" />
            <path d="M14 66 H86" stroke="var(--c-foreground)" />
          </svg>
          {profile.displayName}
        </a>

        <div className="header-actions">
          <ul className="nav">
            {links.map(link => (
              <li key={link.id}>
                <a
                  href={`#${link.id}`}
                  aria-current={active === link.id ? "true" : undefined}
                >
                  {active === link.id && (
                    <motion.span
                      layoutId="nav-pill"
                      className="nav-pill"
                      aria-hidden="true"
                      transition={{ duration: dur.base, ease }}
                    />
                  )}
                  {link.label}
                </a>
              </li>
            ))}
          </ul>

          <button
            type="button"
            className="icon-btn"
            id="theme-btn"
            onClick={() => setTheme(isDark ? "light" : "dark")}
            aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
          >
            {isDark ? (
              <svg
                id="icon-sun"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinecap="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="4" />
                <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M19.1 4.9l-1.4 1.4M6.3 17.7l-1.4 1.4" />
              </svg>
            ) : (
              <svg
                id="icon-moon"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.75"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z" />
              </svg>
            )}
          </button>

          <button
            type="button"
            className="icon-btn menu-btn"
            id="menu-btn"
            onClick={() => setOpen(prev => !prev)}
            aria-label="Toggle navigation menu"
            aria-expanded={open}
            aria-controls="mobile-menu"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <path
                id="menu-path"
                d={open ? "M6 6l12 12M18 6L6 18" : "M4 7h16M4 12h16M4 17h16"}
              />
            </svg>
          </button>
        </div>
      </nav>

      <AnimatePresence initial={false}>
        {open && (
          <motion.div
            className="mobile-menu"
            id="mobile-menu"
            key="mobile-menu"
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0, transition: { duration: dur.base, ease } }}
            exit={{ opacity: 0, y: -8, transition: { duration: dur.fast, ease } }}
          >
            <ul>
              {links.map(link => (
                <li key={link.id}>
                  <a
                    href={`#${link.id}`}
                    aria-current={active === link.id ? "true" : undefined}
                    onClick={() => setOpen(false)}
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.header>
  )
}
