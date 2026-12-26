/**
 * A tiny event bus so the rest of the site can tell Hush what the visitor
 * just did, without knowing anything about Hush.
 */
export type HushSignal =
  | "game-on"
  | "game-off"
  | "konami"
  | "palette"
  | "theme-light"
  | "theme-dark"
  | "flashlight"
  | "gauge"
  | "sfx-on"
  | "contact-open"
  | "contact-sent"
  | "recommend"
  | "kill-feed"

export function hushSignal(name: HushSignal) {
  if (typeof window === "undefined") return
  window.dispatchEvent(new CustomEvent<HushSignal>("hush:signal", { detail: name }))
}

export function onHushSignal(fn: (name: HushSignal) => void) {
  const handler = (e: Event) => fn((e as CustomEvent<HushSignal>).detail)
  window.addEventListener("hush:signal", handler)
  return () => window.removeEventListener("hush:signal", handler)
}

/** Ask Hush to comment on something by its script key (see lines.ts). */
export function hushSay(key: string, name?: string) {
  if (typeof window === "undefined") return
  window.dispatchEvent(new CustomEvent("hush:say", { detail: { key, name } }))
}
