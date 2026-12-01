import { useEffect, useRef } from "react"
import { AnimatePresence, motion } from "motion/react"
import type { DesignPiece } from "../data/projects"

interface ProjectModalProps {
  piece: DesignPiece | null
  onClose: () => void
}

export default function ProjectModal({ piece, onClose }: ProjectModalProps) {
  const panel = useRef<HTMLDivElement>(null)
  const returnFocus = useRef<HTMLElement | null>(null)

  useEffect(() => {
    if (!piece) return

    returnFocus.current = document.activeElement as HTMLElement | null
    document.body.style.overflow = "hidden"
    panel.current?.focus()

    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose()
      if (e.key !== "Tab" || !panel.current) return

      const focusable = panel.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
      )
      if (!focusable.length) return
      const first = focusable[0]
      const last = focusable[focusable.length - 1]

      if (
        e.shiftKey &&
        (document.activeElement === first || document.activeElement === panel.current)
      ) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }

    window.addEventListener("keydown", onKey)
    return () => {
      window.removeEventListener("keydown", onKey)
      document.body.style.overflow = ""
      returnFocus.current?.focus()
    }
  }, [piece, onClose])

  return (
    <AnimatePresence>
      {piece && (
        <motion.div
          className="scrim"
          id="scrim"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.2 }}
          onClick={onClose}
        >
          <motion.div
            ref={panel}
            className="dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby="dialog-title"
            tabIndex={-1}
            onClick={e => e.stopPropagation()}
            initial={{ opacity: 0, y: 12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.2, 0.7, 0.2, 1] }}
          >
            <img
              id="dialog-img"
              src={piece.src}
              alt={piece.alt}
              width={piece.width}
              height={piece.height}
            />
            <h3 id="dialog-title">{piece.title}</h3>
            <p className="muted" id="dialog-desc">
              {piece.description}
            </p>
            <p className="meta" id="dialog-tools">
              {piece.tools}
            </p>
            <button
              type="button"
              className="btn btn-ghost"
              id="dialog-close"
              onClick={onClose}
            >
              Close
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
