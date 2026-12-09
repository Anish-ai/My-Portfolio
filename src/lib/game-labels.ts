/** Section titles in normal mode and in gaming mode. */
export const SECTION_LABELS = {
  achievements: { title: "ACHIEVEMENT_REGISTRY", sub: "COMPETITIVE ACCOLADES", gameTitle: "MATCH_HISTORY", gameSub: "CAREER STATS" },
  experience: { title: "MISSION_LOG", sub: "FIELD OPERATIONS", gameTitle: "CAMPAIGN", gameSub: "STORY MODE" },
  projects: { title: "PROJECT_FILES", sub: "SELECTED WORK", gameTitle: "LOADOUT", gameSub: "EQUIPPED" },
  skills: { title: "SYSTEM_MODULES", sub: "TECH ARSENAL", gameTitle: "ARSENAL", gameSub: "ABILITIES & UTILITY" },
} as const

export type SectionKey = keyof typeof SECTION_LABELS

export function sectionLabel(key: SectionKey, game: boolean) {
  const l = SECTION_LABELS[key]
  return game ? { title: l.gameTitle, sub: l.gameSub } : { title: l.title, sub: l.sub }
}

/** Navbar entries; gaming mode renames them and adds the game library. */
export function navItemsFor(game: boolean) {
  return [
    { name: game ? "Lobby" : "Home", to: "hero" },
    { name: game ? "Stats" : "Achievements", to: "achievements" },
    { name: game ? "Campaign" : "Experience", to: "experience" },
    { name: game ? "Loadout" : "Projects", to: "projects" },
    { name: game ? "Arsenal" : "Skills", to: "skills" },
    ...(game ? [{ name: "Library", to: "games" }] : []),
    { name: game ? "Comms" : "Contact", to: "footer" },
  ]
}
