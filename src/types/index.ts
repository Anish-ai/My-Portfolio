import type { LucideIcon } from "lucide-react"

export type ProjectType = {
  id: number
  title: string
  skills: string[]
  links: {
    live?: string
    github?: string
    playstore?: string
    appstore?: string
    docs?: string
  }
  description: string
  thumbnail: string
  date?: string
  status?: string
  /** A short handwritten aside shown next to the title. */
  note?: string
  /** One or two sentences for the showcase (the full description stays for the terminal). */
  summary: string
  /** The single number or phrase that sells the project. */
  headline: { value: string; label: string }
  /** Supporting facts shown as small stat pills. */
  stats?: string[]
  /** "browser" wraps real screenshots in a browser window; "art" suits designed promo images. */
  frame: "browser" | "art"
  /** Glow colour behind the showcase image, picked from the project's artwork. */
  accent: string
}

export type SkillType = {
  name: string
  icon: string
  proficiency: "Beginner" | "Intermediate" | "Advanced"
  percentage: number
  description?: string
  /** The icon is drawn in white, so flip it to black on light backgrounds. */
  invertInLight?: boolean
}

export type SocialLinkType = {
  name: string
  url: string
  icon: LucideIcon
}

export type ExperienceType = {
  id: number
  company: string
  role: string
  location: string
  period: string
  current?: boolean
  techStack: string[]
  highlights: string[]
}

