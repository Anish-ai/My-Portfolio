"use client"

import { useEffect, useState } from "react"
import { motion, AnimatePresence } from "framer-motion"
import { personalInfo } from "@/data/personal-info"

type CfStats = { rating: number; maxRating: number; rank: string }

const CF_CACHE_KEY = "cf-stats"
const CF_CACHE_MS = 60 * 60 * 1000

/** A light-hearted read of what the hour probably means for me. */
function vibeFor(hour: number) {
  if (hour >= 5 && hour < 9) return "early start ☕"
  if (hour >= 9 && hour < 13) return "deep work"
  if (hour >= 13 && hour < 17) return "shipping things"
  if (hour >= 17 && hour < 22) return "probably coding"
  if (hour >= 22 || hour < 2) return "night owl mode"
  return "should be asleep"
}

export function useLocalTime(timeZone: string) {
  const [now, setNow] = useState<Date | null>(null)
  useEffect(() => {
    setNow(new Date())
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])
  if (!now) return null
  const time = new Intl.DateTimeFormat("en-IN", { timeZone, hour: "numeric", minute: "2-digit", hour12: true }).format(now)
  const hour = Number(new Intl.DateTimeFormat("en-GB", { timeZone, hour: "numeric", hour12: false }).format(now))
  return { time, hour }
}

function useCodeforces(handle: string) {
  const [stats, setStats] = useState<CfStats | null>(null)
  useEffect(() => {
    try {
      const cached = JSON.parse(sessionStorage.getItem(CF_CACHE_KEY) || "null")
      if (cached && Date.now() - cached.at < CF_CACHE_MS) {
        setStats(cached.stats)
        return
      }
    } catch {}
    const ctrl = new AbortController()
    fetch(`https://codeforces.com/api/user.info?handles=${handle}`, { signal: ctrl.signal })
      .then((r) => r.json())
      .then((data) => {
        const u = data?.result?.[0]
        if (data?.status !== "OK" || !u) return
        const next = { rating: u.rating, maxRating: u.maxRating, rank: u.rank }
        setStats(next)
        try {
          sessionStorage.setItem(CF_CACHE_KEY, JSON.stringify({ at: Date.now(), stats: next }))
        } catch {}
      })
      .catch(() => {})
    return () => ctrl.abort()
  }, [handle])
  return stats
}

export default function LiveStatus({ expanded, onToggle }: { expanded: boolean; onToggle: () => void }) {
  const local = useLocalTime(personalInfo.timeZone)
  const cf = useCodeforces(personalInfo.codeforcesHandle)

  return (
    <div className="flex flex-col gap-1 tracking-wider">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full rounded-full bg-green-400 opacity-60 animate-ping" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-green-500" />
          </span>
          <span className="font-bold text-green-700 dark:text-green-400">
            {personalInfo.city.toUpperCase()} · <span className="tabular-nums">{local?.time ?? "--:--"}</span>
          </span>
        </div>
        <button
          onClick={onToggle}
          aria-expanded={expanded}
          aria-label={expanded ? "Hide live status" : "Show live status"}
          className="text-[10px] text-primary/70 dark:text-primary/80 hover:text-black dark:hover:text-white cursor-pointer hover:bg-primary/20 px-1 rounded transition-colors"
        >
          [{expanded ? "-" : "+"}]
        </button>
      </div>

      <AnimatePresence>
        {expanded && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.3 }}
            className="overflow-hidden mt-2"
          >
            <div className="grid grid-cols-[72px_1fr] gap-x-2 gap-y-1.5 text-[10px]">
              <span className="text-primary/70">RIGHT NOW</span>
              <span className="text-primary">{local ? vibeFor(local.hour) : "…"}</span>

              <span className="text-primary/70">CODEFORCES</span>
              <a
                href={`https://codeforces.com/profile/${personalInfo.codeforcesHandle}`}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline"
              >
                {cf ? (
                  <>
                    {cf.rating} <span className="text-primary/60">· max {cf.maxRating}</span>
                  </>
                ) : (
                  "fetching…"
                )}
              </a>

              <span className="text-primary/70">BUILDING</span>
              <span className="text-primary">{personalInfo.currentlyBuilding}</span>

              <span className="text-primary/70">STUDYING</span>
              <span className="text-primary">{personalInfo.currentlyStudying}</span>

              <span className="text-primary/70">PLAYING</span>
              <span className="text-primary">{personalInfo.currentlyPlaying} 🎮</span>
            </div>
            <div className="mt-2 pt-2 border-t border-primary/20 text-[9px] text-primary/60 normal-case tracking-normal">
              live data · rating refreshes hourly
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
