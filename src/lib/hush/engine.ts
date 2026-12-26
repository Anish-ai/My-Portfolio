import type { HushSignal } from "./signals"
import { TIPS, type HushContext, type HushTip } from "./tips"

const DONE_KEY = "hush-done"
const RETIRED_KEY = "hush-retired"
const MUTED_KEY = "hush-muted"
const CORNER_KEY = "hush-corner"

export const FIRST_TIP_MS = 6000
export const TIP_GAP_MS = 25000
export const MAX_TIPS_PER_VISIT = 6
export const TIP_SHOW_MS = 10000
export const REACTION_SHOW_MS = 3200

function readSet(key: string) {
  try {
    return new Set<string>(JSON.parse(localStorage.getItem(key) || "[]"))
  } catch {
    return new Set<string>()
  }
}

function writeSet(key: string, set: Set<string>) {
  try {
    localStorage.setItem(key, JSON.stringify([...set]))
  } catch {}
}

/** What the visitor has done and which tips are finished, kept between visits. */
export class HushMemory {
  done = readSet(DONE_KEY)
  retired = readSet(RETIRED_KEY)
  /** shown this visit, so an ignored tip doesn't nag again until next time */
  shown = new Set<string>()

  did = (s: HushSignal) => this.done.has(s)

  record(s: HushSignal) {
    if (this.done.has(s)) return
    this.done.add(s)
    writeSet(DONE_KEY, this.done)
    // Doing what a tip suggests retires that tip.
    let changed = false
    for (const t of TIPS) {
      if (t.doneOn?.includes(s) && !this.retired.has(t.id)) {
        this.retired.add(t.id)
        changed = true
      }
    }
    if (changed) writeSet(RETIRED_KEY, this.retired)
  }

  retire(id: string) {
    this.retired.add(id)
    writeSet(RETIRED_KEY, this.retired)
  }

  /** First tip in script order that fits right now. */
  next(ctx: Omit<HushContext, "did">): HushTip | null {
    const c: HushContext = { ...ctx, did: this.did }
    for (const t of TIPS) {
      if (this.retired.has(t.id) || this.shown.has(t.id)) continue
      if (t.doneOn?.some((s) => this.done.has(s))) continue
      if (!t.when(c)) continue
      if (t.target && !targetVisible(t.target)) continue
      return t
    }
    return null
  }
}

function shown(el: HTMLElement) {
  const r = el.getBoundingClientRect()
  if (r.width === 0 || r.height === 0) return false
  const style = getComputedStyle(el)
  return style.visibility !== "hidden" && style.display !== "none"
}

/** Some controls exist twice (desktop and mobile navbars); use the one on screen. */
export function findTarget(name: string) {
  const all = document.querySelectorAll<HTMLElement>(`[data-hush="${name}"]`)
  for (const el of all) if (shown(el)) return el
  return null
}

/** A tip that points at something only makes sense if that thing is on the page. */
export function targetVisible(name: string) {
  return findTarget(name) !== null
}

export function isMuted() {
  try {
    return localStorage.getItem(MUTED_KEY) === "1"
  } catch {
    return false
  }
}

export function setMuted(on: boolean) {
  try {
    localStorage.setItem(MUTED_KEY, on ? "1" : "0")
  } catch {}
}

export type Corner = "br" | "bl" | "tr" | "tl"

export function savedCorner(): Corner {
  try {
    const c = localStorage.getItem(CORNER_KEY)
    if (c === "br" || c === "bl" || c === "tr" || c === "tl") return c
  } catch {}
  return "br"
}

export function saveCorner(c: Corner) {
  try {
    localStorage.setItem(CORNER_KEY, c)
  } catch {}
}
