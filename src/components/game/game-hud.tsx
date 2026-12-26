"use client"

import { useEffect, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { Volume2, VolumeX } from "lucide-react"
import { useGameMode } from "@/context/game-mode"
import { onSfxChange, setSfxEnabled, sfxEnabled } from "@/lib/sfx"
import { hushSignal } from "@/lib/hush/signals"

/** Measures the real frame rate, sampled twice a second. */
function useFps(active: boolean) {
  const [fps, setFps] = useState<number | null>(null)
  useEffect(() => {
    if (!active) return
    let frames = 0
    let last = performance.now()
    let raf = 0
    const tick = (t: number) => {
      frames++
      if (t - last >= 500) {
        setFps(Math.round((frames * 1000) / (t - last)))
        frames = 0
        last = t
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [active])
  return fps
}

function useSfx() {
  const [on, setOn] = useState(false)
  useEffect(() => {
    setOn(sfxEnabled())
    return onSfxChange(setOn)
  }, [])
  return on
}

const corner = "absolute w-6 h-6 border-primary/70"

/** Screen-edge HUD for gaming mode: corner brackets and a little performance readout. */
export default function GameHud() {
  const { on } = useGameMode()
  const fps = useFps(on)
  const sound = useSfx()

  return (
    <AnimatePresence>
      {on && (
        <motion.div
          key="hud"
          className="fixed inset-0 z-[45] pointer-events-none hidden sm:block"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          aria-hidden
        >
          {/* Faint diagonal hatching across the screen */}
          <div
            className="absolute inset-0 opacity-[0.025]"
            style={{ backgroundImage: "repeating-linear-gradient(135deg, hsl(var(--primary)) 0 1px, transparent 1px 14px)" }}
          />
          <div className="absolute inset-0 shadow-[inset_0_0_120px_hsl(var(--primary)/0.08)]" />

          <span className={`${corner} left-3 top-3 border-t-2 border-l-2`} />
          <span className={`${corner} right-3 top-3 border-t-2 border-r-2`} />
          <span className={`${corner} left-3 bottom-3 border-b-2 border-l-2`} />
          <span className={`${corner} right-3 bottom-3 border-b-2 border-r-2`} />

          <div className="absolute left-14 bottom-4 font-mono text-[10px] tracking-[0.25em] text-foreground/60 flex gap-4 bg-[#0f1923]/80 backdrop-blur-sm px-3 py-1.5">
            <span>
              FPS <span className="text-primary tabular-nums">{fps ?? "--"}</span>
            </span>
            <span>
              PING <span className="text-primary tabular-nums">12ms</span>
            </span>
            <span className="hidden md:inline">
              REGION <span className="text-primary">AP-SOUTH</span>
            </span>
            <button
              type="button"
              onClick={() => { setSfxEnabled(!sound); if (!sound) hushSignal("sfx-on") }}
              data-hush="sfx"
              aria-pressed={sound}
              aria-label={sound ? "Turn sound effects off" : "Turn sound effects on"}
              data-cursor-text={sound ? "Mute" : "Sound"}
              className="pointer-events-auto inline-flex items-center gap-1.5 hover:text-foreground transition-colors"
            >
              {sound ? <Volume2 className="w-3 h-3 text-primary" /> : <VolumeX className="w-3 h-3" />}
              SFX <span className={sound ? "text-primary" : ""}>{sound ? "ON" : "OFF"}</span>
            </button>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
