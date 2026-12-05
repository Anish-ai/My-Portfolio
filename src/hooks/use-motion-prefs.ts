"use client"

import { useEffect, useState } from "react"

/**
 * Whether rich, cursor-driven motion should run.
 * - `reduced`: the visitor asked the OS for less motion.
 * - `finePointer`: a real mouse/trackpad is present (not touch-only).
 * Both start false on the server and on the first client render to avoid hydration mismatches.
 */
export function useMotionPrefs() {
  const [prefs, setPrefs] = useState({ reduced: false, finePointer: false, ready: false })

  useEffect(() => {
    const reducedQ = window.matchMedia("(prefers-reduced-motion: reduce)")
    const pointerQ = window.matchMedia("(hover: hover) and (pointer: fine)")
    const update = () =>
      setPrefs({ reduced: reducedQ.matches, finePointer: pointerQ.matches, ready: true })
    update()
    reducedQ.addEventListener("change", update)
    pointerQ.addEventListener("change", update)
    return () => {
      reducedQ.removeEventListener("change", update)
      pointerQ.removeEventListener("change", update)
    }
  }, [])

  return prefs
}
