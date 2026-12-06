import { MotionConfig } from "motion/react"
import Nav from "./components/Nav"
import Hero from "./components/Hero"
import TechStack from "./components/TechStack"
import NowLearning from "./components/NowLearning"
import Work from "./components/Work"
import Design from "./components/Design"
import About from "./components/About"
import Contact from "./components/Contact"
import Footer from "./components/Footer"
import ScrollProgress from "./components/ScrollProgress"

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <a className="skip-link" href="#top">
        Skip to content
      </a>

      <ScrollProgress />
      <Nav />

      <main id="top">
        <Hero />
        <TechStack />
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
