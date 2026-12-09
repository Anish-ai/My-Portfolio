"use client"

import { useEffect, useRef, useState } from "react"
import { AnimatePresence, motion, useMotionValue } from "framer-motion"
import { play } from "@/lib/sfx"

type Hit = { id: number; x: number; y: number; hot: boolean }

const INTERACTIVE = 'a, button, [role="button"], [data-cursor-text], input, textarea, select, label'

/** A tactical crosshair: tightens on anything clickable, and leaves a hit marker where you click. */
export default function GameCursor() {
  const x = useMotionValue(-100)
  const y = useMotionValue(-100)
  const [visible, setVisible] = useState(false)
  const [locked, setLocked] = useState(false)
  const [label, setLabel] = useState("")
  const [flip, setFlip] = useState(false)
  const [hits, setHits] = useState<Hit[]>([])
  const nextId = useRef(0)

  useEffect(() => {
    const move = (e: MouseEvent) => {
      x.set(e.clientX)
      y.set(e.clientY)
      setVisible(true)
      const target = (e.target as Element | null)?.closest?.(INTERACTIVE)
      setLocked(!!target)
      setLabel(target?.getAttribute("data-cursor-text") ?? "")
      setFlip(e.clientX > window.innerWidth - 140)
    }
    const down = (e: MouseEvent) => {
      if (e.button !== 0) return
      const hot = !!(e.target as Element | null)?.closest?.(INTERACTIVE)
      const id = nextId.current++
      setHits((h) => [...h.slice(-5), { id, x: e.clientX, y: e.clientY, hot }])
      window.setTimeout(() => setHits((h) => h.filter((m) => m.id !== id)), 450)
      play(hot ? "hit" : "click")
    }
    const leave = () => setVisible(false)
    window.addEventListener("mousemove", move, { passive: true })
    window.addEventListener("mousedown", down)
    document.addEventListener("mouseleave", leave)
    return () => {
      window.removeEventListener("mousemove", move)
      window.removeEventListener("mousedown", down)
      document.removeEventListener("mouseleave", leave)
    }
  }, [x, y])

  const gap = locked ? 3 : 6
  const len = locked ? 5 : 7
  const color = locked ? "#ff4655" : "#ece8e1"
  const arm = "absolute bg-current shadow-[0_0_0_1px_rgba(0,0,0,0.55)]"

  return (
    <div className="hidden md:block" aria-hidden>
      <motion.div
        className="fixed top-0 left-0 z-[10000] pointer-events-none"
        style={{ x, y, opacity: visible ? 1 : 0 }}
      >
        <motion.div
          className="relative"
          style={{ color }}
          animate={{ rotate: locked ? 45 : 0 }}
          transition={{ type: "spring", stiffness: 500, damping: 30 }}
        >
          {/* centre dot */}
          <span className={`${arm} w-[2px] h-[2px] -translate-x-1/2 -translate-y-1/2`} />
          {/* four arms */}
          <span className={arm} style={{ width: 2, height: len, left: -1, top: -gap - len, transition: "all .15s" }} />
          <span className={arm} style={{ width: 2, height: len, left: -1, top: gap, transition: "all .15s" }} />
          <span className={arm} style={{ width: len, height: 2, top: -1, left: -gap - len, transition: "all .15s" }} />
          <span className={arm} style={{ width: len, height: 2, top: -1, left: gap, transition: "all .15s" }} />
        </motion.div>
        {label && (
          <span className={`absolute top-3 ${flip ? "right-4" : "left-4"} whitespace-nowrap font-mono text-[10px] tracking-[0.2em] uppercase text-[#ff4655] [text-shadow:0_0_4px_rgba(0,0,0,0.9)]`}>
            {label}
          </span>
        )}
      </motion.div>

      {/* Hit markers: four diagonal ticks that snap out and fade */}
      <AnimatePresence>
        {hits.map((h) => (
          <motion.div
            key={h.id}
            className="fixed z-[10000] pointer-events-none"
            style={{ left: h.x, top: h.y, color: h.hot ? "#ff4655" : "#ece8e1" }}
            initial={{ opacity: 1, scale: 0.6 }}
            animate={{ opacity: 0, scale: 1.25 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.4, ease: "easeOut" }}
          >
            {[45, 135, 225, 315].map((deg) => (
              <span
                key={deg}
                className="absolute bg-current shadow-[0_0_0_1px_rgba(0,0,0,0.5)]"
                style={{ width: 2, height: 7, left: -1, top: -1, transformOrigin: "1px 1px", transform: `rotate(${deg}deg) translateY(5px)` }}
              />
            ))}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  )
}
