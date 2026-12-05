"use client"

import { useEffect, useState } from "react"
import { motion, AnimatePresence } from "framer-motion"

const GREETINGS = ["Hello", "नमस्ते", "Hola", "Bonjour", "Ciao", "こんにちは", "Olá", "Hallo", "नमस्ते"]
const SEEN_KEY = "intro-seen"

/** Marks the intro as finished so the hero can start its own entrance. */
export function markIntroDone() {
  document.documentElement.dataset.introDone = "1"
  window.dispatchEvent(new Event("intro:done"))
  window.dispatchEvent(new Event("lenis:start"))
}

export function isIntroDone() {
  return typeof document !== "undefined" && document.documentElement.dataset.introDone === "1"
}

export default function IntroGreeting() {
  const [visible, setVisible] = useState(true)
  const [index, setIndex] = useState(0)
  const [size, setSize] = useState({ w: 0, h: 0 })

  useEffect(() => {
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    let seen = false
    try {
      seen = sessionStorage.getItem(SEEN_KEY) === "1"
    } catch {}
    if (reduced || seen) {
      setVisible(false)
      markIntroDone()
      return
    }
    setSize({ w: window.innerWidth, h: window.innerHeight })
    window.scrollTo(0, 0)
    window.dispatchEvent(new Event("lenis:stop"))
  }, [])

  // Cycle the words: the first lingers, the rest flick past.
  useEffect(() => {
    if (!visible || size.w === 0) return
    if (index === GREETINGS.length - 1) {
      const t = setTimeout(() => {
        try {
          sessionStorage.setItem(SEEN_KEY, "1")
        } catch {}
        setVisible(false)
        // Start the hero entrance as the curtain begins to lift, not after.
        markIntroDone()
      }, 700)
      return () => clearTimeout(t)
    }
    const t = setTimeout(() => setIndex((i) => i + 1), index === 0 ? 900 : 170)
    return () => clearTimeout(t)
  }, [index, visible, size.w])

  // The curtain's bottom edge bulges while it lifts, then flattens.
  const curved = `M0 0 L${size.w} 0 L${size.w} 0 Q${size.w / 2} 260 0 0`
  const flat = `M0 0 L${size.w} 0 L${size.w} 0 Q${size.w / 2} 0 0 0`

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="intro"
          data-intro
          className="fixed inset-0 z-[9990] flex items-center justify-center bg-zinc-950 text-zinc-50"
          exit={{ y: "-100%", transition: { duration: 0.85, ease: [0.76, 0, 0.24, 1], delay: 0.1 } }}
          aria-hidden
        >
          {size.w > 0 && (
            <motion.p
              className="flex items-center gap-3 text-4xl md:text-6xl font-semibold tracking-tight"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <span className="h-2.5 w-2.5 rounded-full bg-primary" />
              <span key={index}>{GREETINGS[index]}</span>
            </motion.p>
          )}
          {size.w > 0 && (
            <svg className="absolute top-full left-0 w-full h-[300px] pointer-events-none" aria-hidden>
              <motion.path
                className="fill-zinc-950"
                initial={{ d: curved }}
                exit={{ d: flat, transition: { duration: 0.85, ease: [0.76, 0, 0.24, 1], delay: 0.2 } }}
              />
            </svg>
          )}
        </motion.div>
      )}
    </AnimatePresence>
  )
}
