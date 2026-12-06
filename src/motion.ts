/* The JS half of the motion system. The CSS half is --dur-* and --ease-out in styles/tokens.css:
   keep the two in step. Durations are in seconds because motion/react expects seconds. */

import type { Variants } from "motion/react"

/** Fast out, long settle. Used by every transition so the page moves as one piece. */
export const ease = [0.22, 1, 0.36, 1] as const

export const dur = {
  fast: 0.18, //   hover, press
  base: 0.36, //   panels, menus, dialog
  reveal: 0.56, // text and block entrances
  slow: 0.65, //   shared-element flights, image settles
} as const

/** Gap between siblings in a staggered entrance. */
export const stagger = 0.07

/** Block entrance: a short rise and a fade. */
export const rise: Variants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { duration: dur.reveal, ease } },
}

/** Container that releases its children one after another. */
export const cascade: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: stagger } },
}

/** Shared-element id for a design piece: its gallery image and its dialog image carry the same one. */
export const pieceLayoutId = (id: string) => `piece-${id}`
