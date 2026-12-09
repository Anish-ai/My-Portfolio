"use client"

import { useEffect, useRef } from "react"
import Lenis from "lenis"
import { isIntroDone } from "./intro-greeting"

export default function SmoothScroll({ children }: { children: React.ReactNode }) {
  const lenisRef = useRef<Lenis | null>(null)

  useEffect(() => {
    const lenis = new Lenis({
      duration: 1.2,
      easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      touchMultiplier: 2,
      infinite: false,
    })

    lenisRef.current = lenis

    // The intro curtain pauses scrolling until it lifts.
    if (!isIntroDone()) lenis.stop()
    const stop = () => lenis.stop()
    const start = () => lenis.start()
    // detail: a position/selector/element, or { target, offset, immediate }
    const scrollTo = (e: Event) => {
      const d = (e as CustomEvent).detail
      if (d && typeof d === "object" && "target" in d)
        lenis.scrollTo(d.target, { offset: d.offset ?? 0, immediate: !!d.immediate })
      else lenis.scrollTo(d ?? 0)
    }
    window.addEventListener("lenis:scrollTo", scrollTo)
    window.addEventListener("lenis:stop", stop)
    window.addEventListener("lenis:start", start)

    let rafId = 0
    function raf(time: number) {
      lenis.raf(time)
      rafId = requestAnimationFrame(raf)
    }

    rafId = requestAnimationFrame(raf)

    return () => {
      cancelAnimationFrame(rafId)
      window.removeEventListener("lenis:scrollTo", scrollTo)
      window.removeEventListener("lenis:stop", stop)
      window.removeEventListener("lenis:start", start)
      lenis.destroy()
      lenisRef.current = null
    }
  }, [])

  return <>{children}</>
}
