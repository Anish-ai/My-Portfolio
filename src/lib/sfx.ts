/*
 * Tiny synthesized sound effects for gaming mode. No audio files: every sound is a few
 * oscillators shaped by the Web Audio API. Off until the visitor turns it on.
 */

const STORAGE_KEY = "game-sfx"
export type Sfx = "hit" | "click" | "feed" | "whoosh" | "reload" | "shatter"

let ctx: AudioContext | null = null
const listeners = new Set<(on: boolean) => void>()

export function sfxEnabled() {
  try {
    return localStorage.getItem(STORAGE_KEY) === "1"
  } catch {
    return false
  }
}

export function setSfxEnabled(on: boolean) {
  try {
    if (on) localStorage.setItem(STORAGE_KEY, "1")
    else localStorage.removeItem(STORAGE_KEY)
  } catch {}
  listeners.forEach((l) => l(on))
  if (on) play("click")
}

export function onSfxChange(fn: (on: boolean) => void) {
  listeners.add(fn)
  return () => {
    listeners.delete(fn)
  }
}

function audio() {
  if (!ctx) {
    const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AC) return null
    ctx = new AC()
  }
  if (ctx.state === "suspended") void ctx.resume()
  return ctx
}

/** One enveloped oscillator note. */
function tone(a: AudioContext, type: OscillatorType, from: number, to: number, start: number, dur: number, vol: number) {
  const osc = a.createOscillator()
  const gain = a.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(from, start)
  osc.frequency.exponentialRampToValueAtTime(Math.max(to, 1), start + dur)
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(vol, start + 0.005)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur)
  osc.connect(gain).connect(a.destination)
  osc.start(start)
  osc.stop(start + dur + 0.02)
}

/** A short burst of filtered noise, for whooshes. */
function noise(a: AudioContext, start: number, dur: number, vol: number, fromHz: number, toHz: number) {
  const buffer = a.createBuffer(1, Math.ceil(a.sampleRate * dur), a.sampleRate)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
  const src = a.createBufferSource()
  src.buffer = buffer
  const filter = a.createBiquadFilter()
  filter.type = "bandpass"
  filter.frequency.setValueAtTime(fromHz, start)
  filter.frequency.exponentialRampToValueAtTime(toHz, start + dur)
  const gain = a.createGain()
  gain.gain.setValueAtTime(0.0001, start)
  gain.gain.exponentialRampToValueAtTime(vol, start + dur * 0.3)
  gain.gain.exponentialRampToValueAtTime(0.0001, start + dur)
  src.connect(filter).connect(gain).connect(a.destination)
  src.start(start)
}

export function play(kind: Sfx) {
  if (typeof window === "undefined" || !sfxEnabled()) return
  const a = audio()
  if (!a) return
  const t = a.currentTime
  switch (kind) {
    case "hit": // crisp hit-marker tick
      tone(a, "square", 2400, 1800, t, 0.05, 0.05)
      tone(a, "sine", 1200, 900, t, 0.07, 0.06)
      break
    case "click": // soft UI blip
      tone(a, "sine", 880, 660, t, 0.06, 0.05)
      break
    case "feed": // kill-feed ping
      tone(a, "triangle", 660, 660, t, 0.08, 0.05)
      tone(a, "triangle", 990, 990, t + 0.07, 0.1, 0.05)
      break
    case "whoosh": // transition sweep
      noise(a, t, 0.5, 0.12, 300, 3000)
      tone(a, "sawtooth", 90, 45, t + 0.35, 0.35, 0.04)
      break
    case "shatter": // a sharp crack, then a scatter of glassy tinkles
      noise(a, t, 0.35, 0.18, 6000, 2500)
      for (let i = 0; i < 7; i++) {
        const f = 2400 + Math.random() * 3200
        tone(a, "sine", f, f * 0.98, t + 0.05 + Math.random() * 0.45, 0.12 + Math.random() * 0.1, 0.02 + Math.random() * 0.02)
      }
      break
    case "reload": // two mechanical clicks
      tone(a, "square", 300, 200, t, 0.04, 0.06)
      tone(a, "square", 520, 380, t + 0.12, 0.05, 0.06)
      break
  }
}
