import { useEffect, useRef, type Ref } from "react"
import { AnimatePresence, motion, useIsPresent } from "motion/react"
import type { DesignPiece } from "../data/projects"
import { dur, ease, pieceLayoutId } from "../motion"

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
      {piece && <ModalBody key={piece.id} piece={piece} panel={panel} onClose={onClose} />}
    </AnimatePresence>
  )
}

interface ModalBodyProps {
  piece: DesignPiece
  panel: Ref<HTMLDivElement>
  onClose: () => void
}

/** The dialog itself. While it plays its exit (the image flying back to the gallery) it is already
    inert and hidden from assistive tech, so it can never take a click or a keystroke twice. */
function ModalBody({ piece, panel, onClose }: ModalBodyProps) {
  const isPresent = useIsPresent()

  return (
    <motion.div
      className="scrim"
      id="scrim"
      inert={!isPresent}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: dur.base, ease }}
      onClick={onClose}
    >
      {/* The panel only fades. The image inside it is the shared element and carries all the movement. */}
      <motion.div
        ref={panel}
        className="dialog"
        role="dialog"
        aria-modal="true"
        aria-hidden={isPresent ? undefined : true}
        aria-labelledby="dialog-title"
        tabIndex={-1}
        onClick={e => e.stopPropagation()}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: dur.fast, ease }}
      >
        <motion.img
          id="dialog-img"
          layoutId={pieceLayoutId(piece.id)}
          transition={{ layout: { duration: dur.slow, ease } }}
          style={{ borderRadius: 12 }}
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
        <button type="button" className="btn btn-ghost" id="dialog-close" onClick={onClose}>
          Close
        </button>
      </motion.div>
    </motion.div>
  )
}
