"use client"

import { useEffect, useRef, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { useMotionPrefs } from "@/hooks/use-motion-prefs"
import { hushSignal } from "@/lib/hush/signals"

/** Ask the flashlight to switch on or off from anywhere (e.g. a hint button). */
export function toggleFlashlight() {
  window.dispatchEvent(new Event("flashlight:toggle"))
}

function isTyping(target: EventTarget | null) {
  const el = target as HTMLElement | null
  return !!el && (el.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName))
}

/**
 * Easter egg: press L and the lights go out. The cursor becomes a torch.
 * Mouse/trackpad only; press L or Esc to switch the lights back on.
 */
export default function Flashlight() {
  const [on, setOn] = useState(false)
  const overlayRef = useRef<HTMLDivElement>(null)
  const pos = useRef({ x: -500, y: -500 })
  const { finePointer } = useMotionPrefs()

  useEffect(() => {
    if (on) hushSignal("flashlight")
    window.dispatchEvent(new CustomEvent("flashlight:state", { detail: on }))
  }, [on])

  useEffect(() => {
    if (!finePointer) return
    const onKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || isTyping(e.target)) return
      if (e.key === "l" || e.key === "L") setOn((v) => !v)
      if (e.key === "Escape") setOn(false)
    }
    const onToggle = () => setOn((v) => !v)
    const onMove = (e: MouseEvent) => {
      pos.current = { x: e.clientX, y: e.clientY }
      const el = overlayRef.current
      if (el) {
        el.style.setProperty("--fx", `${e.clientX}px`)
        el.style.setProperty("--fy", `${e.clientY}px`)
      }
    }
    window.addEventListener("keydown", onKey)
    window.addEventListener("flashlight:toggle", onToggle)
    window.addEventListener("mousemove", onMove, { passive: true })
    return () => {
      window.removeEventListener("keydown", onKey)
      window.removeEventListener("flashlight:toggle", onToggle)
      window.removeEventListener("mousemove", onMove)
    }
  }, [finePointer])

  return (
    <AnimatePresence>
      {on && (
        <motion.div
          key="flashlight"
          ref={overlayRef}
          className="fixed inset-0 z-[9980] pointer-events-none"
          style={
            {
              "--fx": `${pos.current.x}px`,
              "--fy": `${pos.current.y}px`,
              background:
                "radial-gradient(circle at var(--fx) var(--fy), rgb(255 244 214 / 0.06) 0px, transparent 90px, rgb(0 0 0 / 0.86) 175px, rgb(0 0 0 / 0.97) 280px)",
            } as React.CSSProperties
          }
          // A little flicker as the torch comes on, like a real one.
          initial={{ opacity: 0 }}
          animate={{ opacity: [0, 1, 0.55, 1, 0.85, 1], transition: { duration: 0.6, times: [0, 0.15, 0.3, 0.45, 0.6, 1] } }}
          exit={{ opacity: 0, transition: { duration: 0.35 } }}
          aria-hidden
        >
          <div className="absolute bottom-6 inset-x-0 text-center font-hand text-xl text-amber-200/80">
            lights out! press L to switch them back on
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
