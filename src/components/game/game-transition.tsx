"use client"

import { useRef } from "react"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import type { GamePhase } from "@/context/game-mode"

const EASE = [0.76, 0, 0.24, 1] as const

const COPY = {
  entering: { title: "MATCH FOUND", sub: "MODE · PORTFOLIO   MAP · ANISH.DEV", status: "LOADING INTO MATCH" },
  leaving: { title: "GG", sub: "WELL PLAYED", status: "RETURNING TO DESK" },
}

/** The full-screen "match found" / "GG" wipe that covers the page while the theme flips underneath. */
export default function GameTransition({ phase }: { phase: GamePhase }) {
  const reduced = useReducedMotion()
  // Keep the last copy while the wipe slides away, after phase has gone back to null.
  const last = useRef<Exclude<GamePhase, null>>("entering")
  if (phase) last.current = phase
  const copy = COPY[last.current]

  return (
    <AnimatePresence>
      {phase && (
        <motion.div
          key="game-transition"
          className="fixed inset-0 z-[9995] overflow-hidden pointer-events-auto"
          role="status"
          aria-live="polite"
          aria-label={phase === "entering" ? "Entering gaming mode" : "Leaving gaming mode"}
          initial={reduced ? { opacity: 0 } : false}
          animate={reduced ? { opacity: 1 } : undefined}
          exit={reduced ? { opacity: 0 } : undefined}
          transition={{ duration: 0.15 }}
        >
          {/* Red leading stripe, then the dark panel, both slanted like a blade */}
          {!reduced && (
            <motion.div
              className="absolute inset-y-0 -left-[20%] w-[140%] -skew-x-12 bg-[#ff4655]"
              initial={{ x: "100%" }}
              animate={{ x: "0%" }}
              exit={{ x: "-100%" }}
              transition={{ duration: 0.55, ease: EASE }}
            />
          )}
          <motion.div
            className="absolute inset-y-0 -left-[20%] w-[140%] -skew-x-12 bg-[#0f1923]"
            initial={reduced ? false : { x: "100%" }}
            animate={{ x: "0%" }}
            exit={reduced ? undefined : { x: "-100%" }}
            transition={{ duration: 0.55, ease: EASE, delay: reduced ? 0 : 0.07 }}
          />

          {/* Faint diagonal hatching on the panel */}
          <motion.div
            className="absolute inset-0 opacity-[0.06]"
            style={{ backgroundImage: "repeating-linear-gradient(135deg, #ece8e1 0 1px, transparent 1px 12px)" }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 0.06 }}
            exit={{ opacity: 0, transition: { duration: 0.15 } }}
            transition={{ delay: reduced ? 0 : 0.4 }}
          />

          <motion.div
            className="absolute inset-0 flex flex-col items-center justify-center px-6 text-center text-[#ece8e1]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.15 } }}
            transition={{ delay: reduced ? 0 : 0.45, duration: 0.2 }}
          >
            <motion.p
              className="font-mono text-[10px] md:text-xs tracking-[0.5em] text-[#ff4655] whitespace-pre"
              initial={reduced ? false : { opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: reduced ? 0 : 0.55 }}
            >
              {copy.sub}
            </motion.p>

            <motion.h2
              className="font-game uppercase leading-[0.85] text-[22vw] md:text-[10rem] tracking-wide"
              initial={reduced ? false : { opacity: 0, scale: 1.25, letterSpacing: "0.3em" }}
              animate={{ opacity: 1, scale: 1, letterSpacing: "0.04em" }}
              transition={{ delay: reduced ? 0 : 0.5, duration: 0.5, ease: [0.16, 1, 0.3, 1] }}
            >
              {copy.title}
            </motion.h2>

            <div className="mt-6 w-64 max-w-[70vw]">
              <div className="flex justify-between font-mono text-[10px] tracking-[0.3em] text-[#ece8e1]/60">
                <span>{copy.status}</span>
                <span className="text-[#ff4655]">▮▮▮</span>
              </div>
              <div className="mt-2 h-[3px] w-full bg-[#ece8e1]/10 overflow-hidden">
                <motion.div
                  className="h-full bg-[#ff4655] origin-left"
                  initial={{ scaleX: reduced ? 1 : 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ delay: 0.6, duration: 0.9, ease: [0.65, 0, 0.35, 1] }}
                />
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
