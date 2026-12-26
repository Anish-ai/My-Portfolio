import type { HushSignal } from "./signals"

/**
 * Hush's script. Tips are checked top to bottom and the first one whose
 * `when` matches is shown. Nothing here is random: what Hush says depends
 * only on the mode, the device, the section on screen and what the visitor
 * has already done.
 */

export type HushContext = {
  game: boolean
  light: boolean
  touch: boolean
  /** id of the section in the middle of the screen */
  section: string
  /** signals the visitor has triggered, ever (kept between visits) */
  did: (s: HushSignal) => boolean
}

export type HushTip = {
  id: string
  when: (c: HushContext) => boolean
  text: string
  /** wording for phones, where there's no hovering or keyboard */
  touchText?: string
  /** data-hush value of the element "Show me" should spotlight */
  target?: string
  /** or something "Show me" should just do */
  action?: "flashlight"
  /** doing any of these retires the tip for good */
  doneOn?: HushSignal[]
}

export const TIPS: HushTip[] = [
  // ---- gaming mode -------------------------------------------------------
  {
    id: "game-welcome",
    when: (c) => c.game,
    text: "welcome to the lobby. i'm Hush. stick with me and you might not feed.",
  },
  {
    id: "game-flashlight",
    when: (c) => c.game && !c.touch,
    text: "press L. it's darker in here. unless you're scared.",
    action: "flashlight",
    doneOn: ["flashlight"],
  },
  {
    id: "game-sfx",
    when: (c) => c.game && !c.touch,
    text: "game's on mute?? SFX, bottom left. turn it up.",
    target: "sfx",
    doneOn: ["sfx-on"],
  },
  {
    id: "game-library",
    when: (c) => c.game && c.section === "games",
    text: "rate his library. then hit 'Recommend me a game'. he needs help.",
    target: "recommend",
    doneOn: ["recommend"],
  },
  {
    id: "game-ammo",
    when: (c) => c.game && !c.touch && c.section !== "hero",
    text: "that ammo mag on the right scrolls the page. grab it. spray.",
    target: "gauge",
    doneOn: ["gauge"],
  },

  // ---- normal mode -------------------------------------------------------
  {
    id: "try-gaming",
    when: (c) => !c.game,
    text: "psst. this site has a gamer mode. the controller up top. press it. now.",
    touchText: "psst. this site has a gamer mode. tap the controller up top. trust me.",
    target: "game-toggle",
    doneOn: ["game-on"],
  },
  {
    id: "konami",
    when: (c) => !c.game && !c.touch && c.did("game-on"),
    text: "real ones skip the button. ↑ ↑ ↓ ↓ ← → ← → B A.",
    doneOn: ["konami"],
  },
  {
    id: "palette",
    when: (c) => !c.game && !c.touch,
    text: "see those colour dots? new skin for the whole site. me included.",
    target: "palette",
    doneOn: ["palette"],
  },
  {
    id: "light-mode",
    when: (c) => !c.game && !c.light,
    text: "light mode exists. hold on, let me find my shades.",
    touchText: "light mode exists. tap the moon. i'll grab my shades.",
    target: "theme",
    doneOn: ["theme-light"],
  },
  {
    id: "flashlight",
    when: (c) => !c.game && !c.touch && c.section !== "hero",
    text: "press L for lights out. i dare you.",
    action: "flashlight",
    doneOn: ["flashlight"],
  },
  {
    id: "gauge",
    when: (c) => !c.game && !c.touch && c.section !== "hero",
    text: "that capsule on the right? drag it to scrub the whole page.",
    target: "gauge",
    doneOn: ["gauge"],
  },

  // ---- anywhere ----------------------------------------------------------
  {
    id: "contact",
    when: (c) => c.section === "footer",
    text: "say hi to him. the form does something cool when you hit send. no spoilers.",
    target: "contact",
    doneOn: ["contact-open", "contact-sent"],
  },
]

/** One-off reactions to what the visitor just did. */
export const REACTIONS: Partial<Record<HushSignal, string>> = {
  "game-on": "SUIT UP. let's go.",
  "game-off": "back to work? boring. fine.",
  konami: "a person of culture. respect.",
  "theme-light": "MY EYES. shades on. 😎",
  "theme-dark": "ahh. better.",
  flashlight: "who turned off the lights?? stay close.",
  gauge: "wheeee",
  "sfx-on": "now we're talking.",
  "contact-sent": "message sent. GG ez.",
  recommend: "if it's not Valorant, he might actually play it.",
}

/** Things Hush says when the cursor hovers something, once per visit each. */
export const HOVER_LINES: Record<string, { normal: string; game: string }> = {
  "game-toggle": { normal: "do it. press it.", game: "leaving already?" },
  contact: { normal: "slide into his inbox.", game: "open comms." },
  palette: { normal: "pick red. red is fast.", game: "" },
  gauge: { normal: "it's draggable btw.", game: "reload? drag it." },
  recommend: { normal: "", game: "no gacha games. please." },
}

/** Poke milestones, counted, never random. */
export const POKES: Record<number, string> = {
  1: "hey.",
  2: "again?",
  3: "stop poking me.",
  4: "i bite. i don't, but i could.",
  5: "that's five. i'm counting.",
  6: "i'm getting dizzy...",
  8: "seeing double. two of you. both annoying.",
  10: "ok you win. *dies*",
}
