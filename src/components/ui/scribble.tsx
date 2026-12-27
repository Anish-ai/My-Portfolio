"use client"

import { motion, useReducedMotion } from "framer-motion"
import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

/** The "pen" colour for hand-drawn marks: warm against the neon UI, readable in both themes. */
export const PEN = "text-amber-600 dark:text-amber-300"

// The server can't know about reduced motion, so the first render always starts
// hidden (same markup on both sides, no hydration mismatch); reduced motion
// just makes the reveal instant.
function useDraw(delay = 0) {
  const reduced = useReducedMotion()
  return {
    initial: { pathLength: 0, opacity: 0 },
    whileInView: { pathLength: 1, opacity: 1 },
    viewport: { once: true, margin: "-40px" },
    transition: reduced
      ? { duration: 0 }
      : { pathLength: { duration: 0.9, ease: "easeInOut", delay }, opacity: { duration: 0.01, delay } },
  } as const
}

/** A loose, overshooting pen loop drawn around whatever it's placed over. */
export function ScribbleCircle({ className, delay = 0 }: { className?: string; delay?: number }) {
  const draw = useDraw(delay)
  return (
    <svg
      viewBox="0 0 100 100"
      preserveAspectRatio="none"
      className={cn("absolute pointer-events-none overflow-visible", PEN, className)}
      aria-hidden
    >
      <motion.path
        d="M 14 28 C 32 3, 86 1, 96 42 C 103 76, 62 99, 30 93 C 5 87, -3 50, 16 22 C 25 11, 41 6, 58 8"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.2}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        {...draw}
      />
    </svg>
  )
}

/** A wobbly pen underline. */
export function ScribbleUnderline({ className, delay = 0 }: { className?: string; delay?: number }) {
  const draw = useDraw(delay)
  return (
    <svg
      viewBox="0 0 200 14"
      preserveAspectRatio="none"
      className={cn("absolute left-0 w-full h-3 pointer-events-none overflow-visible", PEN, className)}
      aria-hidden
    >
      <motion.path
        d="M 2 9 C 40 4, 80 12, 120 7 S 180 4, 198 8"
        fill="none"
        stroke="currentColor"
        strokeWidth={2.2}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        {...draw}
      />
    </svg>
  )
}

type ArrowDir = "left" | "right" | "down-left" | "down-right"

/** A curved hand-drawn arrow. Its natural direction is down-left; the others are mirrors of it. */
function PenArrow({ dir, delay }: { dir: ArrowDir; delay: number }) {
  const draw = useDraw(delay)
  const head = useDraw(delay + 0.6)
  const flip = dir === "right" || dir === "down-right" ? "-scale-x-100" : ""
  const flat = dir === "left" || dir === "right" ? "rotate-[-28deg]" : ""
  return (
    <svg viewBox="0 0 60 44" className={cn("w-12 h-9 shrink-0 overflow-visible", flip, flat)} aria-hidden>
      <motion.path
        d="M 56 5 C 42 2, 20 8, 9 35"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        {...draw}
      />
      <motion.path
        d="M 4 22 L 9 36 L 20 28"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
        {...head}
      />
    </svg>
  )
}

type MarginNoteProps = {
  children: ReactNode
  className?: string
  arrow?: ArrowDir
  /** Put the arrow before the text instead of after it. */
  arrowFirst?: boolean
  rotate?: number
  delay?: number
  /** Let long notes wrap onto several lines. */
  wrap?: boolean
}

/** A handwritten aside, like a note scribbled in the margin, with an optional arrow. */
export function MarginNote({ children, className, arrow, arrowFirst, rotate = -4, delay = 0, wrap = false }: MarginNoteProps) {
  const reduced = useReducedMotion()
  const text = (
    <motion.span
      className={cn("font-hand text-lg md:text-xl", wrap ? "leading-tight" : "leading-none whitespace-nowrap")}
      initial={{ opacity: 0, y: 4 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-40px" }}
      transition={reduced ? { duration: 0 } : { duration: 0.5, delay: delay + 0.5 }}
    >
      {children}
    </motion.span>
  )
  return (
    <span
      className={cn("pointer-events-none select-none inline-flex items-end gap-1", PEN, className)}
      style={{ transform: `rotate(${rotate}deg)` }}
    >
      {arrow && arrowFirst && <PenArrow dir={arrow} delay={delay} />}
      {text}
      {arrow && !arrowFirst && <PenArrow dir={arrow} delay={delay} />}
    </span>
  )
}
