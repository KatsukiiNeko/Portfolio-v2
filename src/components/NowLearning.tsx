import { learning } from "../data/profile"

export default function NowLearning() {
  return (
    <section className="now" aria-labelledby="now-title">
      <div className="wrap now-inner">
        <h2 id="now-title">Now learning</h2>
        <ul className="now-grid">
          {learning.map(item => (
            <li key={item.title}>
              <h3>{item.title}</h3>
              <p>{item.detail}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
