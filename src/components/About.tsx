import Reveal from "./Reveal"
import { profile } from "../data/profile"
import { education, recognition, toolbox } from "../data/resume"

export default function About() {
  return (
    <section id="about" className="inverted" aria-labelledby="about-title">
      <Reveal className="wrap section split">
        <div className="split-main">
          <div className="beam" aria-hidden="true">
            <span />
            <span />
          </div>
          <h2 id="about-title">About</h2>
          <p className="greeting">{profile.greeting}</p>
          <p className="muted">{profile.about}</p>
          <p className="motto">{profile.motto}</p>
        </div>

        <div className="split-side">
          <div className="panel">
            <h3>Education</h3>
            <ol className="list">
              {education.map(item => (
                <li key={item.period} className="list-row">
                  <span className="list-key meta meta-accent">{item.period}</span>
                  <span className="list-value">
                    <strong>{item.title}</strong>
                    <span className="small">{item.place}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>

          <div className="panel">
            <h3>Recognition</h3>
            <div className="list">
              <div className="list-row">
                <span className="list-value">
                  {recognition.title}
                  <br />
                  <span className="small">{recognition.detail}</span>
                </span>
              </div>
            </div>
          </div>

          <div className="panel">
            <h3>Toolbox</h3>
            <dl className="list">
              {toolbox.map(row => (
                <div key={row.group} className="list-row">
                  <dt className="list-key meta meta-accent">{row.group}</dt>
                  <dd className="list-value">{row.items}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </Reveal>
    </section>
  )
}
