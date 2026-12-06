import { motion, useScroll } from "motion/react"

/** A 2px reading-progress line along the top edge. It follows scroll one to one; nothing eases or loops. */
export default function ScrollProgress() {
  const { scrollYProgress } = useScroll()
  return <motion.div className="progress" aria-hidden="true" style={{ scaleX: scrollYProgress }} />
}
