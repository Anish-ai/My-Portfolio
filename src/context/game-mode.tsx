"use client"

import { hushSignal } from "@/lib/hush/signals"
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react"
import { useTheme } from "next-themes"
import GameTransition from "@/components/game/game-transition"
import { play } from "@/lib/sfx"

const STORAGE_KEY = "game-mode"
const PREV_THEME_KEY = "game-prev-theme"
const KONAMI = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight", "ArrowLeft", "ArrowRight", "b", "a"]

/** How long the transition screen takes to cover the page, and how long it stays up in total. */
const COVER_MS = 520
const TOTAL_MS = 1900
const REDUCED_COVER_MS = 150
const REDUCED_TOTAL_MS = 650

export type GamePhase = "entering" | "leaving" | null

type GameModeContext = {
  /** Gaming mode is on. */
  on: boolean
  /** The transition screen is showing, and which way it is going. */
  phase: GamePhase
  toggle: () => void
}

const Ctx = createContext<GameModeContext>({ on: false, phase: null, toggle: () => {} })

/** Sets the attribute before first paint so a returning gamer never sees the normal theme flash. */
export const gameModeBootScript = `try{if(localStorage.getItem("${STORAGE_KEY}")==="1")document.documentElement.setAttribute("data-game","on")}catch(e){}`

export function GameModeProvider({ children }: { children: ReactNode }) {
  const [on, setOn] = useState(false)
  const [phase, setPhase] = useState<GamePhase>(null)
  const { resolvedTheme, setTheme } = useTheme()
  const timers = useRef<number[]>([])
  const busy = useRef(false)

  useEffect(() => {
    try {
      setOn(localStorage.getItem(STORAGE_KEY) === "1")
    } catch {}
  }, [])

  const apply = useCallback(
    (next: boolean) => {
      setOn(next)
      hushSignal(next ? "game-on" : "game-off")
      const root = document.documentElement
      try {
        if (next) {
          root.setAttribute("data-game", "on")
          localStorage.setItem(STORAGE_KEY, "1")
          // Gaming mode is a dark theme; remember the visitor's choice so leaving restores it.
          localStorage.setItem(PREV_THEME_KEY, resolvedTheme ?? "dark")
          setTheme("dark")
        } else {
          root.removeAttribute("data-game")
          localStorage.removeItem(STORAGE_KEY)
          const prev = localStorage.getItem(PREV_THEME_KEY)
          if (prev) setTheme(prev)
          localStorage.removeItem(PREV_THEME_KEY)
        }
      } catch {}
    },
    [resolvedTheme, setTheme]
  )

  const toggle = useCallback(() => {
    if (busy.current) return
    busy.current = true
    const next = !on
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    setPhase(next ? "entering" : "leaving")
    play("whoosh")
    window.dispatchEvent(new Event("lenis:stop"))
    timers.current.push(
      window.setTimeout(() => apply(next), reduced ? REDUCED_COVER_MS : COVER_MS),
      window.setTimeout(() => {
        setPhase(null)
        busy.current = false
        window.dispatchEvent(new Event("lenis:start"))
      }, reduced ? REDUCED_TOTAL_MS : TOTAL_MS)
    )
  }, [on, apply])

  // ↑ ↑ ↓ ↓ ← → ← → B A. Progress lives outside the effect so a re-render mid-sequence doesn't reset it.
  const toggleRef = useRef(toggle)
  toggleRef.current = toggle
  useEffect(() => {
    let pos = 0
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return
      const key = e.key.length === 1 ? e.key.toLowerCase() : e.key
      pos = key === KONAMI[pos] ? pos + 1 : key === KONAMI[0] ? 1 : 0
      if (pos === KONAMI.length) {
        hushSignal("konami")
        pos = 0
        toggleRef.current()
      }
    }
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [])

  useEffect(() => () => timers.current.forEach(clearTimeout), [])

  return (
    <Ctx.Provider value={{ on, phase, toggle }}>
      {children}
      <GameTransition phase={phase} />
    </Ctx.Provider>
  )
}

export const useGameMode = () => useContext(Ctx)
