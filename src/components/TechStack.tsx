import { techStack } from "../data/resume"
import Reveal from "./Reveal"

export default function TechStack() {
  return (
    <section className="wrap tech-stack" aria-labelledby="tech-stack-title">
      <Reveal className="tech-stack-card">
        <h2 id="tech-stack-title">Tech stack</h2>
        <dl className="tech-stack-list">
          {techStack.map(item => (
            <div className="tech-stack-row" key={item.group}>
              <dt>
                <span className="tech-stack-icons" aria-hidden="true">
                  {item.icons.map(icon => (
                    <img
                      key={icon}
                      src={`/assets/icons/tech/${icon}.svg`}
                      width="20"
                      height="20"
                      alt=""
                    />
                  ))}
                </span>
                <span>{item.group}</span>
              </dt>
              <dd>{item.items}</dd>
            </div>
          ))}
        </dl>
      </Reveal>
    </section>
  )
}
