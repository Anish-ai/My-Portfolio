"use client"

import { useEffect, useRef } from "react"
import { cn } from "@/lib/utils"
import { useMotionPrefs } from "@/hooks/use-motion-prefs"

type FollowTextProps = {
  text: string
  /** Classes for each letter, e.g. the gradient text classes of the heading. */
  letterClassName?: string
  className?: string
  /** Maximum lean in degrees. */
  maxLean?: number
}

/**
 * A headline whose letters lean toward the cursor, like sunflowers tracking the sun.
 * Letters nearest the cursor lean most and lift slightly; far away, they settle back.
 */
export default function FollowText({ text, letterClassName, className, maxLean = 32 }: FollowTextProps) {
  const containerRef = useRef<HTMLSpanElement>(null)
  const lettersRef = useRef<HTMLSpanElement[]>([])
  const { reduced, finePointer } = useMotionPrefs()

  // Give every letter its own slice of one shared gradient so the colour sweep stays continuous.
  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const layout = () => {
      const width = container.offsetWidth
      lettersRef.current.forEach((el) => {
        if (!el) return
        el.style.backgroundSize = `${width}px 100%`
        el.style.backgroundPosition = `${-el.offsetLeft}px 0`
      })
    }
    layout()
    const ro = new ResizeObserver(layout)
    ro.observe(container)
    return () => ro.disconnect()
  }, [text])

  useEffect(() => {
    const container = containerRef.current
    if (!container || reduced || !finePointer) return

    const letters = lettersRef.current.filter(Boolean)
    const state = letters.map(() => ({ rot: 0, lift: 0 }))
    const mouse = { x: -9999, y: -9999, active: false }
    let inView = false
    let raf = 0

    const onMove = (e: MouseEvent) => {
      mouse.x = e.clientX
      mouse.y = e.clientY
      mouse.active = true
    }
    const onLeave = () => (mouse.active = false)

    const tick = () => {
      const box = container.getBoundingClientRect()
      let moving = false
      letters.forEach((el, i) => {
        const cx = box.left + el.offsetLeft + el.offsetWidth / 2
        const cy = box.top + el.offsetTop + el.offsetHeight * 0.6
        let targetRot = 0
        let targetLift = 0
        if (mouse.active) {
          const dx = mouse.x - cx
          const dy = mouse.y - cy
          const dist = Math.hypot(dx, dy)
          const reach = Math.exp(-dist / 650)
          const lean = (Math.atan2(dx, Math.abs(dy) + 80) * 180) / Math.PI
          targetRot = Math.max(-maxLean, Math.min(maxLean, lean)) * (0.35 + 0.65 * reach)
          targetLift = -10 * Math.exp(-dist / 110)
        }
        const s = state[i]
        s.rot += (targetRot - s.rot) * 0.12
        s.lift += (targetLift - s.lift) * 0.15
        if (Math.abs(targetRot - s.rot) > 0.05 || Math.abs(targetLift - s.lift) > 0.05) moving = true
        el.style.transform = `translateY(${s.lift.toFixed(2)}px) rotate(${s.rot.toFixed(2)}deg)`
      })
      raf = inView || moving ? requestAnimationFrame(tick) : 0
    }

    const io = new IntersectionObserver(([entry]) => {
      inView = entry.isIntersecting
      if (inView && !raf) raf = requestAnimationFrame(tick)
    })
    io.observe(container)
    window.addEventListener("mousemove", onMove, { passive: true })
    document.addEventListener("mouseleave", onLeave)

    return () => {
      io.disconnect()
      cancelAnimationFrame(raf)
      window.removeEventListener("mousemove", onMove)
      document.removeEventListener("mouseleave", onLeave)
      letters.forEach((el) => (el.style.transform = ""))
    }
  }, [reduced, finePointer, maxLean, text])

  return (
    <span ref={containerRef} className={cn("relative inline-block", className)} aria-label={text} role="text">
      {Array.from(text).map((char, i) => (
        <span
          key={i}
          ref={(el) => {
            if (el) lettersRef.current[i] = el
          }}
          aria-hidden
          className={cn("inline-block will-change-transform", letterClassName)}
          style={{ transformOrigin: "50% 85%" }}
        >
          {char === " " ? " " : char}
        </span>
      ))}
    </span>
  )
}
