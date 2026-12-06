import { Fragment, lazy, Suspense, useRef } from "react"
import { motion, useReducedMotion, useScroll, useTransform, type Variants } from "motion/react"
import { profile } from "../data/profile"
import { dur, ease, rise, stagger } from "../motion"

const HeroScene = lazy(() => import("../three/HeroScene.tsx"))

// The entrance, in order: location, name (word by word), description, tagline, buttons, then the
// constellation fades in last. About a second end to end, and nothing waits on it to be usable.
const sequence: Variants = {
  hidden: {},
  show: { transition: { delayChildren: 0.1, staggerChildren: stagger } },
}

const lift: Variants = {
  hidden: { opacity: 0, y: "100%" },
  show: { opacity: 1, y: 0, transition: { duration: 0.72, ease } },
}

const arrive: Variants = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { duration: 1.1, delay: 0.4, ease } },
}

export default function Hero() {
  const reduceMotion = useReducedMotion()
  const section = useRef<HTMLElement>(null)

  // Leaving the hero, the text quietly steps back. The constellation has its own scroll response
  // inside heroScene.ts, so this is opacity only: no second parallax to compete with it.
  const { scrollYProgress } = useScroll({ target: section, offset: ["start start", "end start"] })
  const copyOpacity = useTransform(scrollYProgress, [0, 0.8], [1, 0.25])

  const words = profile.displayName.split(" ")

  return (
    <section ref={section} id="hero" aria-labelledby="hero-name">
      <div className="wrap hero-wrap">
        <motion.div
          className="hero-inner"
          variants={sequence}
          initial={reduceMotion ? false : "hidden"}
          animate="show"
        >
          <motion.div className="hero-copy" style={{ opacity: copyOpacity }}>
            <motion.p className="meta" variants={rise}>
              {profile.location}
            </motion.p>
            <h1 id="hero-name">
              {words.map((word, i) => (
                <Fragment key={word}>
                  {i > 0 && " "}
                  <span className="word">
                    <motion.span variants={lift}>{word}</motion.span>
                  </span>
                </Fragment>
              ))}
            </h1>
            <motion.p className="hero-lead" variants={rise}>
              {profile.lead}
            </motion.p>
            <motion.p className="tagline" variants={rise}>
              {profile.tagline}
            </motion.p>
            <motion.div className="actions" variants={rise}>
              <a className="btn btn-primary" href="#work">
                See my work
              </a>
              <a className="btn btn-ghost" href="#contact">
                Say hello
              </a>
            </motion.div>
          </motion.div>

          <figure className="hero-figure">
            <motion.div variants={arrive}>
              <Suspense fallback={<div className="hero-scene" />}>
                <HeroScene />
              </Suspense>
            </motion.div>
            <motion.figcaption className="meta" variants={{ hidden: { opacity: 0 }, show: { opacity: 1, transition: { duration: dur.reveal, delay: 1.2, ease } } }}>
              Libra
            </motion.figcaption>
          </figure>
        </motion.div>
      </div>
    </section>
  )
}
