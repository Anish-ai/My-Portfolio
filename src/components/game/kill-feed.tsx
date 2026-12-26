"use client"

import { useEffect, useRef, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { Crosshair, Target, Zap } from "lucide-react"
import { useGameMode } from "@/context/game-mode"
import { play } from "@/lib/sfx"
import { hushSignal } from "@/lib/hush/signals"

type Entry = { id: number; target: string; detail: string; icon: typeof Crosshair; headshot?: boolean }

/** What the feed announces when each section first comes into view. */
const FEED: Record<string, Omit<Entry, "id">[]> = {
  achievements: [
    { target: "CODEFORCES", detail: "CANDIDATE MASTER", icon: Crosshair, headshot: true },
    { target: "META HACKER CUP", detail: "#186 WORLDWIDE", icon: Target },
  ],
  experience: [{ target: "CAMPAIGN", detail: "MISSIONS LOADED", icon: Zap }],
  projects: [{ target: "FIRSTROW", detail: "0 DOUBLE BOOKINGS", icon: Crosshair, headshot: true }],
  skills: [{ target: "ARSENAL", detail: "FULLY LOADED", icon: Zap }],
  games: [{ target: "VALORANT", detail: "STILL NOT QUITTING", icon: Target }],
  footer: [{ target: "COMMS", detail: "LOOKING FOR A SQUAD", icon: Zap }],
}

const LIFETIME = 5000

/** Gaming mode: a corner feed of "eliminations" as you reach each section, once per visit. */
export default function KillFeed() {
  const { on, phase } = useGameMode()
  const [entries, setEntries] = useState<Entry[]>([])
  const seen = useRef(new Set<string>())
  const nextId = useRef(0)

  useEffect(() => {
    if (!on || phase) return
    const timers: number[] = []
    const push = (items: Omit<Entry, "id">[]) => {
      items.forEach((item, i) => {
        timers.push(
          window.setTimeout(() => {
            const id = nextId.current++
            setEntries((e) => [...e.slice(-3), { ...item, id }])
            play("feed")
            hushSignal("kill-feed")
            timers.push(window.setTimeout(() => setEntries((e) => e.filter((x) => x.id !== id)), LIFETIME))
          }, i * 450)
        )
      })
    }
    const io = new IntersectionObserver(
      (records) => {
        records.forEach((r) => {
          const key = r.target.id
          if (!r.isIntersecting || seen.current.has(key)) return
          seen.current.add(key)
          push(FEED[key] ?? [])
        })
      },
      // A band across the middle of the screen, so tall sections trigger as reliably as short ones
      { rootMargin: "-45% 0px -45% 0px" }
    )
    Object.keys(FEED).forEach((id) => {
      const el = document.getElementById(id)
      if (el) io.observe(el)
    })
    return () => {
      io.disconnect()
      timers.forEach(clearTimeout)
    }
  }, [on, phase])

  // Leaving gaming mode clears the feed; coming back replays it.
  useEffect(() => {
    if (!on) {
      setEntries([])
      seen.current.clear()
    }
  }, [on])

  if (!on) return null

  return (
    <div className="fixed right-4 top-24 z-[46] flex flex-col items-end gap-1.5 pointer-events-none" aria-live="polite">
      <AnimatePresence initial={false}>
        {entries.map((e) => {
          const Icon = e.icon
          return (
            <motion.div
              key={e.id}
              layout
              initial={{ opacity: 0, x: 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20, transition: { duration: 0.25 } }}
              transition={{ type: "spring", stiffness: 420, damping: 32 }}
              className="flex items-center gap-2 bg-[#0f1923]/85 backdrop-blur-sm border-r-2 border-[#ff4655] px-3 py-1.5 font-mono text-[11px] tracking-wider text-[#ece8e1] shadow-lg"
            >
              <span className="text-[#5be0c9] font-bold">ANISH</span>
              <Icon className="w-3.5 h-3.5 text-[#ece8e1]/80" />
              {e.headshot && <span className="text-[9px] text-[#ff4655] border border-[#ff4655]/60 px-1">HS</span>}
              <span className="text-[#ff4655] font-bold">{e.target}</span>
              <span className="hidden sm:inline text-[#ece8e1]/55">· {e.detail}</span>
            </motion.div>
          )
        })}
      </AnimatePresence>
    </div>
  )
}
