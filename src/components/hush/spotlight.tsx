"use client"

import { useEffect, useRef } from "react"
import { AnimatePresence, motion } from "framer-motion"

const SHOW_MS = 3600
const PAD = 10

/** Dims the page and rings the thing Hush is pointing at. */
export default function Spotlight({ target, onDone, game }: { target: HTMLElement | null; onDone: () => void; game: boolean }) {
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!target) return
    let raf = 0
    // Follow the element while the page scrolls to it.
    const track = () => {
      const el = ref.current
      if (el) {
        const r = target.getBoundingClientRect()
        el.style.left = `${r.left - PAD}px`
        el.style.top = `${r.top - PAD}px`
        el.style.width = `${r.width + PAD * 2}px`
        el.style.height = `${r.height + PAD * 2}px`
      }
      raf = requestAnimationFrame(track)
    }
    raf = requestAnimationFrame(track)
    const done = window.setTimeout(onDone, SHOW_MS)
    const end = () => onDone()
    window.addEventListener("pointerdown", end, { once: true })
    return () => {
      cancelAnimationFrame(raf)
      window.clearTimeout(done)
      window.removeEventListener("pointerdown", end)
    }
  }, [target, onDone])

  return (
    <AnimatePresence>
      {target && (
        <motion.div
          ref={ref}
          aria-hidden
          className="fixed z-[9974] pointer-events-none"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          style={{
            borderRadius: game ? 2 : 14,
            boxShadow: "0 0 0 9999px rgba(5, 8, 15, 0.62)",
          }}
        >
          <motion.span
            className="absolute inset-0 border-2 border-primary"
            style={{ borderRadius: game ? 2 : 14 }}
            animate={{ scale: [1, 1.12, 1], opacity: [1, 0.4, 1] }}
            transition={{ duration: 1.1, repeat: Infinity, ease: "easeInOut" }}
          />
        </motion.div>
      )}
    </AnimatePresence>
  )
}
