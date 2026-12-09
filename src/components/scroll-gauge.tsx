"use client"

import { useId, useRef, useState, type PointerEvent } from "react"
import {
  motion,
  useMotionValueEvent,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
  AnimatePresence,
} from "framer-motion"
import { useMotionPrefs } from "@/hooks/use-motion-prefs"

const H = 140 // tube height in SVG units
const W = 20

/**
 * A small glass tube that fills with liquid as you read down the page.
 * Scroll fast and the surface sloshes. Drag it to scrub through the page, or click it to pour yourself back to the top.
 */
export default function ScrollGauge() {
  const clipId = `gauge-${useId().replace(/:/g, "")}`
  const { reduced } = useMotionPrefs()
  const { scrollY, scrollYProgress } = useScroll()
  const [visible, setVisible] = useState(false)
  const [hover, setHover] = useState(false)
  const [percent, setPercent] = useState(0)
  const [dragging, setDragging] = useState(false)
  const tubeRef = useRef<HTMLSpanElement>(null)
  // Where the press started, and whether it has moved far enough to count as a drag rather than a click.
  const press = useRef<{ y: number; moved: boolean } | null>(null)
  const suppressClick = useRef(false)

  useMotionValueEvent(scrollYProgress, "change", (v) => {
    setVisible(v > 0.02)
    setPercent(Math.round(v * 100))
  })

  // Liquid level eases toward the scroll position; the surface tilts with scroll speed and wobbles back.
  const level = useSpring(scrollYProgress, { stiffness: 70, damping: 18 })
  const surfaceY = useTransform(level, [0, 1], [H - 6, 4])
  const velocity = useVelocity(scrollY)
  const tiltTarget = useTransform(velocity, [-2500, 0, 2500], [16, 0, -16], { clamp: true })
  const tilt = useSpring(tiltTarget, { stiffness: 140, damping: 6, mass: 0.6 })

  const scrubTo = (clientY: number) => {
    const rect = tubeRef.current?.getBoundingClientRect()
    if (!rect) return
    const p = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height))
    const max = document.documentElement.scrollHeight - window.innerHeight
    window.dispatchEvent(new CustomEvent("lenis:scrollTo", { detail: { target: p * max, immediate: true } }))
  }

  const onPointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return
    press.current = { y: e.clientY, moved: false }
    e.currentTarget.setPointerCapture(e.pointerId)
  }

  const onPointerMove = (e: PointerEvent<HTMLButtonElement>) => {
    const p = press.current
    if (!p) return
    if (!p.moved && Math.abs(e.clientY - p.y) < 4) return
    if (!p.moved) {
      p.moved = true
      setDragging(true)
    }
    scrubTo(e.clientY)
  }

  const endPress = () => {
    if (press.current?.moved) suppressClick.current = true
    press.current = null
    setDragging(false)
  }

  const onClick = () => {
    if (suppressClick.current) {
      suppressClick.current = false
      return
    }
    window.dispatchEvent(new CustomEvent("lenis:scrollTo", { detail: 0 }))
  }

  return (
    <AnimatePresence>
      {(visible || dragging) && (
        <motion.button
          key="gauge"
          type="button"
          onClick={onClick}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={endPress}
          onPointerCancel={endPress}
          onMouseEnter={() => setHover(true)}
          onMouseLeave={() => setHover(false)}
          aria-label={`${percent}% of the page read. Back to top`}
          data-cursor-text={dragging ? undefined : "Drag"}
          className={`hidden sm:flex fixed right-4 top-1/2 z-40 items-center gap-2 touch-none select-none ${
            dragging ? "cursor-grabbing" : "cursor-grab"
          }`}
          style={{ y: "-50%" }}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: 20 }}
          transition={{ duration: 0.4 }}
        >
          <AnimatePresence>
            {(hover || dragging) && (
              <motion.span
                className="font-hand text-lg text-amber-600 dark:text-amber-300 whitespace-nowrap"
                initial={{ opacity: 0, x: 6 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: 6 }}
              >
                {dragging ? `${percent}%` : `${percent}% read · drag me, or click for top`}
              </motion.span>
            )}
          </AnimatePresence>

          <span ref={tubeRef} className="liquid-glass relative block rounded-full p-[3px]" style={{ borderRadius: 999 }}>
            <svg viewBox={`0 0 ${W} ${H}`} width={14} height={110} className="block overflow-visible" aria-hidden>
              <defs>
                <clipPath id={clipId}>
                  <rect x="0" y="0" width={W} height={H} rx={W / 2} />
                </clipPath>
              </defs>
              <g clipPath={`url(#${clipId})`}>
                <rect x="0" y="0" width={W} height={H} className="fill-foreground/5" />
                <motion.g style={{ y: surfaceY }}>
                  <motion.g style={{ rotate: reduced ? 0 : tilt, originX: 0.5, originY: 0 }}>
                    {/* back wave */}
                    <path
                      className={reduced ? "" : "gauge-wave-back"}
                      d="M -40 5 Q -35 1 -30 5 T -20 5 T -10 5 T 0 5 T 10 5 T 20 5 T 30 5 T 40 5 T 50 5 T 60 5 V 400 H -40 Z"
                      fill="hsl(var(--primary) / 0.35)"
                    />
                    {/* front wave */}
                    <path
                      className={reduced ? "" : "gauge-wave-front"}
                      d="M -40 7 Q -35 3 -30 7 T -20 7 T -10 7 T 0 7 T 10 7 T 20 7 T 30 7 T 40 7 T 50 7 T 60 7 V 400 H -40 Z"
                      fill="hsl(var(--primary) / 0.85)"
                    />
                  </motion.g>
                </motion.g>
                {/* glass shine */}
                <rect x="4" y="8" width="3" height={H - 16} rx="1.5" fill="white" opacity="0.18" />
              </g>
            </svg>
          </span>
        </motion.button>
      )}
    </AnimatePresence>
  )
}
