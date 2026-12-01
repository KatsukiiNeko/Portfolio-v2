import { lazy, Suspense } from "react"
import { profile } from "../data/profile"

const HeroScene = lazy(() => import("../three/HeroScene.tsx"))

export default function Hero() {
  return (
    <section id="hero" aria-labelledby="hero-name">
      <div className="wrap hero-inner">
        <div className="hero-copy">
          <p className="meta">{profile.location}</p>
          <h1 id="hero-name">{profile.displayName}</h1>
          <p className="hero-lead">{profile.lead}</p>
          <p className="tagline">{profile.tagline}</p>
          <div className="actions">
            <a className="btn btn-primary" href="#work">
              See my work
            </a>
            <a className="btn btn-ghost" href="#contact">
              Say hello
            </a>
          </div>
        </div>

        <figure className="hero-figure">
          <Suspense fallback={<div className="hero-scene" />}>
            <HeroScene />
          </Suspense>
          <figcaption className="meta">Libra</figcaption>
        </figure>
      </div>
    </section>
  )
}
