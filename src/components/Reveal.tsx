import { motion, useReducedMotion } from "motion/react"
import type { ReactNode } from "react"
import { cascade, dur, ease, rise } from "../motion"

interface RevealProps {
  children: ReactNode
  delay?: number
  className?: string
}

/** One block that rises into place the first time it is mostly on screen. */
export default function Reveal({ children, delay = 0, className }: RevealProps) {
  const reduceMotion = useReducedMotion()

  if (reduceMotion) return <div className={className}>{children}</div>

  return (
    <motion.div
      className={className}
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.1 }}
      transition={{ duration: dur.reveal, delay, ease }}
    >
      {children}
    </motion.div>
  )
}

const groups = { div: motion.div, ul: motion.ul, ol: motion.ol } as const
const items = { div: motion.div, li: motion.li } as const

interface GroupProps {
  as?: keyof typeof groups
  className?: string
  children: ReactNode
}

/** A set of siblings that enter one after another. Pair with RevealItem. */
export function RevealGroup({ as = "div", className, children }: GroupProps) {
  const reduceMotion = useReducedMotion()
  const Tag = groups[as]

  return (
    <Tag
      className={className}
      variants={cascade}
      initial={reduceMotion ? false : "hidden"}
      whileInView="show"
      viewport={{ once: true, amount: 0.15 }}
    >
      {children}
    </Tag>
  )
}

interface ItemProps {
  as?: keyof typeof items
  className?: string
  children: ReactNode
  [data: `data-${string}`]: string | undefined
}

export function RevealItem({ as = "div", className, children, ...rest }: ItemProps) {
  const Tag = items[as]
  return (
    <Tag className={className} variants={rise} {...rest}>
      {children}
    </Tag>
  )
}
