import Reveal, { RevealGroup, RevealItem } from "./Reveal"
import SectionHeading from "./SectionHeading"
import { features, moreProjects } from "../data/projects"

export default function Work() {
  return (
    <section id="work" aria-labelledby="work-title">
      <div className="wrap section stack">
        <Reveal>
          <SectionHeading
            id="work-title"
            title="Work"
            intro="Things I'm building and rebuilding."
          />
        </Reveal>

        {features.map((feature, index) => (
          <Reveal key={feature.id}>
            <article data-project={feature.id} className={index % 2 === 1 ? "feature feature-reverse" : "feature"}>
              {feature.image ? (
                <div className="feature-media">
                  <img
                    src={feature.image.src}
                    width={800}
                    height={450}
                    loading="lazy"
                    alt={feature.image.alt}
                  />
                </div>
              ) : (
                <div className="feature-media feature-type" aria-hidden="true">
                  <span className="meta">SwiftUI + AVFoundation</span>
                  <span className="wordmark">
                    Mono<em>chrome</em>
                  </span>
                  <span className="meta">iOS 17+ · no third-party packages</span>
                </div>
              )}

              <div className="feature-body">
                <p className="meta meta-accent">{feature.kicker}</p>
                <h3>{feature.title}</h3>
                <p className="muted">{feature.description}</p>
                {feature.credit && <p className="small">{feature.credit}</p>}
                <ul className="tags meta">
                  {feature.tags.map(tag => (
                    <li key={tag}>{tag}</li>
                  ))}
                </ul>
                <div className="links">
                  {feature.links.map((link, linkIdx) => (
                    <a
                      key={link.label}
                      className={linkIdx === 0 ? "link link-accent" : "link"}
                      href={link.href}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      {link.label}
                    </a>
                  ))}
                </div>
              </div>
            </article>
          </Reveal>
        ))}

        <div className="more">
          <h3>More on GitHub</h3>
          <RevealGroup as="ul" className="rows">
            {moreProjects.map(project => (
              <RevealItem as="li" key={project.title} data-project={project.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}>
                <a
                  className="row"
                  href={project.href}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <span className="row-title">{project.title}</span>
                  <span className="row-desc">{project.description}</span>
                  <span className="row-stack meta meta-accent">{project.stack}</span>
                  <svg className="row-arrow" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                    <path d="M5 15 15 5M7 5h8v8" />
                  </svg>
                </a>
              </RevealItem>
            ))}
          </RevealGroup>
        </div>
      </div>
    </section>
  )
}
