import { MotionConfig } from "motion/react"
import Nav from "./components/Nav"
import Hero from "./components/Hero"
import NowLearning from "./components/NowLearning"
import Work from "./components/Work"
import Design from "./components/Design"
import About from "./components/About"
import Contact from "./components/Contact"
import Footer from "./components/Footer"

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <a className="skip-link" href="#top">
        Skip to content
      </a>

      <Nav />

      <main id="top">
        <Hero />
        <NowLearning />
        <Work />
        <Design />
        <About />
        <Contact />
      </main>

      <Footer />
    </MotionConfig>
  )
}
