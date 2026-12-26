"use client"

import { useEffect, useState } from "react"
import { motion } from "framer-motion"
import { Gamepad2 } from "lucide-react"
import { useGameMode } from "@/context/game-mode"
import { cn } from "@/lib/utils"

/** The controller button that flips the whole site into gaming mode and back. */
export default function GameToggle() {
  const { on, toggle } = useGameMode()
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  if (!mounted) return <div className="w-10 h-10" />

  return (
    <motion.button
      type="button"
      onClick={toggle}
      data-hush="game-toggle"
      aria-pressed={on}
      aria-label={on ? "Leave gaming mode" : "Enter gaming mode"}
      title={on ? "Back to work" : "Gaming mode"}
      data-cursor-text={on ? "GG" : "Play"}
      whileHover={{ scale: 1.05 }}
      whileTap={{ scale: 0.92 }}
      className={cn(
        "group relative w-10 h-10 flex items-center justify-center overflow-hidden border transition-colors duration-300",
        on
          ? "bg-primary/15 border-primary text-primary"
          : "rounded-xl bg-background/30 backdrop-blur-md border-border/50 text-muted-foreground hover:text-foreground hover:border-primary/60"
      )}
    >
      <motion.span
        className="relative z-10"
        animate={on ? { rotate: [0, -12, 12, -6, 0] } : { rotate: 0 }}
        transition={{ duration: 0.6 }}
        whileHover={{ rotate: [0, -10, 10, -5, 0], transition: { duration: 0.5 } }}
      >
        <Gamepad2 size={20} />
      </motion.span>

      {/* "Press start" blink until it's been tried */}
      {!on && (
        <span className="absolute top-1 right-1 flex h-1.5 w-1.5">
          <span className="absolute inline-flex h-full w-full rounded-full bg-primary opacity-70 animate-ping" />
          <span className="relative inline-flex h-1.5 w-1.5 rounded-full bg-primary" />
        </span>
      )}

      {/* Sharp HUD corners in gaming mode */}
      {on && (
        <>
          <span className="absolute top-0 left-0 w-2 h-2 border-t-2 border-l-2 border-primary" />
          <span className="absolute bottom-0 right-0 w-2 h-2 border-b-2 border-r-2 border-primary" />
        </>
      )}
    </motion.button>
  )
}
