import type { Link } from "./profile.ts"

export interface Feature {
  id: string
  title: string
  kicker: string
  description: string
  credit?: string
  tags: string[]
  /** Omit to render the typographic tile instead of a screenshot. */
  image?: { src: string; alt: string }
  links: Link[]
}

export const features: Feature[] = [
  {
    id: "basalt",
    title: "Basalt",
    kicker: "Web app · In progress",
    description:
      "An offline-first personal finance vault. Data is encrypted on your device with AES-GCM-256, with no network calls and no tracking.",
    tags: ["React", "Vite", "Web Crypto", "IndexedDB", "PWA"],
    image: {
      src: "/assets/images/basalt-card.webp",
      alt: "Basalt dashboard with balance, transaction form and monthly forecast",
    },
    links: [
      { label: "Live demo", href: "https://basalt-finance.vercel.app/" },
      { label: "Source", href: "https://github.com/KatsukiiNeko/Basalt" },
    ],
  },
  {
    id: "monochrome",
    title: "Monochrome for iOS",
    kicker: "iPhone app · In progress",
    description:
      "A local-first music player. It plays imported files and streams a lossless catalog, with a queue, favorites, an offline cache and Lock Screen controls.",
    credit:
      "A native rebuild derived from the open-source Monochrome music player (Apache-2.0).",
    tags: ["Swift", "SwiftUI", "AVFoundation"],
    links: [{ label: "Source", href: "https://github.com/KatsukiiNeko/monochrome-ios-native" }],
  },
]

export const moreProjects = [
  {
    title: "Flowr.TUI",
    description:
      "An animated ASCII flower bouquet for the terminal, with ten flower varieties and nine color themes. Derived from Alish Sharma's Ascii-Flower-Bouquet (MIT).",
    stack: "Python",
    href: "https://github.com/KatsukiiNeko/Flowr.TUI",
  },
  {
    title: "RPG Remaster",
    description:
      "An old Unity RPG being remastered. The original is preserved as a baseline before modernization.",
    stack: "C# · Unity",
    href: "https://github.com/KatsukiiNeko/RPG_game_remaster",
  },
  {
    title: "JSON Updater",
    description:
      "A command-line tool that converts portfolio images to WebP and updates the project data.",
    stack: "Python",
    href: "https://github.com/KatsukiiNeko/JSON-updater",
  },
]

export interface DesignPiece {
  id: string
  title: string
  tools: string
  description: string
  src: string
  width: number
  height: number
  alt: string
  layout: "banner" | "poster"
}

export const designPieces: DesignPiece[] = [
  {
    id: "shiina",
    title: "Shiina Mahiru banner",
    tools: "Illustrator",
    description: "Stylized banner design with editorial composition and bold type.",
    src: "/assets/images/shiina.webp",
    width: 1600,
    height: 596,
    alt: "Shiina Mahiru banner: character with headphones beside large pink lettering",
    layout: "banner",
  },
  {
    id: "kaoru",
    title: "Kaoru banner",
    tools: "Photoshop · Illustrator",
    description: "Custom anime banner with vibrant artwork and dynamic character illustrations.",
    src: "/assets/images/Kaoru.webp",
    width: 1600,
    height: 702,
    alt: "Kaoru banner: character holding a gift on a cream and rose layout",
    layout: "banner",
  },
  {
    id: "umi",
    title: "Umi Asanagi wallpaper",
    tools: "Photoshop · Illustrator",
    description:
      "Personal fan art exploring anime poster design: composition, color harmony and visual hierarchy with layered character renders, graphic elements and a sky theme.",
    src: "/assets/images/Umi_Asanagi.webp",
    width: 1600,
    height: 2845,
    alt: "Umi Asanagi wallpaper: winking character against a bright blue sky",
    layout: "poster",
  },
]

export const designNote = "Personal fan work. Characters belong to their creators."
