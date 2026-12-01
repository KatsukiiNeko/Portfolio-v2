import { useCallback, useState } from "react"
import Reveal from "./Reveal"
import SectionHeading from "./SectionHeading"
import ProjectModal from "./ProjectModal"
import { designNote, designPieces, type DesignPiece } from "../data/projects"

interface PieceFigureProps {
  piece: DesignPiece
  className: string
  onOpen: (piece: DesignPiece) => void
}

function PieceFigure({ piece, className, onOpen }: PieceFigureProps) {
  return (
    <figure className={className}>
      <button
        type="button"
        aria-label={`Open details for ${piece.title}`}
        onClick={() => onOpen(piece)}
      >
        <img
          src={piece.src}
          width={piece.width}
          height={piece.height}
          loading="lazy"
          alt={piece.alt}
        />
      </button>
      <figcaption>
        {piece.title} <span className="meta">{piece.tools}</span>
      </figcaption>
    </figure>
  )
}

export default function Design() {
  const [selected, setSelected] = useState<DesignPiece | null>(null)
  const handleClose = useCallback(() => setSelected(null), [])

  const banners = designPieces.filter(piece => piece.layout === "banner")
  const posters = designPieces.filter(piece => piece.layout === "poster")

  return (
    <>
      <section id="design" className="ruled" aria-labelledby="design-title">
        <div className="wrap section stack design-stack">
          <Reveal>
            <SectionHeading
              id="design-title"
              title="Design"
              intro="Banners and posters, made in Photoshop and Illustrator."
            />
          </Reveal>

          <Reveal>
            <div className="design-grid">
              <div className="design-banners">
                {banners.map(piece => (
                  <PieceFigure
                    key={piece.id}
                    piece={piece}
                    className="piece"
                    onOpen={setSelected}
                  />
                ))}
              </div>
              {posters.map(piece => (
                <PieceFigure
                  key={piece.id}
                  piece={piece}
                  className="piece design-poster"
                  onOpen={setSelected}
                />
              ))}
            </div>
          </Reveal>

          <p className="small">{designNote}</p>
        </div>
      </section>

      <ProjectModal piece={selected} onClose={handleClose} />
    </>
  )
}
