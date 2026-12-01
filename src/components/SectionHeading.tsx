interface SectionHeadingProps {
  id: string
  title: string
  intro?: string
}

export default function SectionHeading({ id, title, intro }: SectionHeadingProps) {
  return (
    <div className="section-head">
      <div className="beam" aria-hidden="true">
        <span />
        <span />
      </div>
      <h2 id={id}>{title}</h2>
      {intro && <p className="lead">{intro}</p>}
    </div>
  )
}
