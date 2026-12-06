import { learning } from "../data/profile"
import { RevealGroup, RevealItem } from "./Reveal"

export default function NowLearning() {
  return (
    <section className="now" aria-labelledby="now-title">
      <div className="wrap now-inner">
        <h2 id="now-title">Now learning</h2>
        <RevealGroup as="ul" className="now-grid">
          {learning.map(item => (
            <RevealItem as="li" key={item.title}>
              <h3>{item.title}</h3>
              <p>{item.detail}</p>
            </RevealItem>
          ))}
        </RevealGroup>
      </div>
    </section>
  )
}
