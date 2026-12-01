export interface Link {
  label: string
  href: string
}

export const profile = {
  displayName: "Katsukii Neko",
  fullName: "Nguyen Phuong Minh Tan",
  location: "Can Tho, Vietnam",
  lead: "AI engineering student and front-end junior. Learning iOS, and designing on the side.",
  tagline: "adapt fast, ship readable",
  greeting: "I'm Nguyen Phuong Minh Tan. Online, I'm Katsukii Neko.",
  about:
    "I study at the College of Information and Communication Technology, Can Tho University. I'm a front-end junior and an AI engineering student, learning iOS by building an app. I also do graphic design, video editing and color grading.",
  motto: "Still learning, still building, still figuring things out.",
  contactHeading: "I'm a bit shy, but I do reply.",
  contactIntro:
    "Have a project in mind or just want to chat? Send me a message and I'll get back to you.",
  siteSource: "https://github.com/KatsukiiNeko/Portfolio-v2",
}

export const learning = [
  {
    title: "Native iOS",
    detail:
      "Swift and SwiftUI through Monochrome: Now Playing, Lock Screen controls, background audio.",
  },
  {
    title: "AI engineering",
    detail: "Machine learning, algorithms, and how modern AI systems work.",
  },
  {
    title: "Software engineering",
    detail: "Architecture and maintainability, mostly through Basalt.",
  },
]

export const socials: Link[] = [
  { label: "GitHub", href: "https://github.com/KatsukiiNeko" },
  { label: "LinkedIn", href: "https://www.linkedin.com/in/katsukii-neko-undefined-7a38a040b/" },
  { label: "X", href: "https://x.com/tatsuya_ng" },
]
