"use client"

import { useEffect, useId, useRef, useState, type ReactNode } from "react"
import { cn } from "@/lib/utils"

/**
 * Build a displacement map for a rounded rectangle: neutral (no shift) in the middle,
 * bending inward along a bezel at the edges, like the rim of a glass lens.
 * Red encodes the x shift, green the y shift; 128 means "no shift".
 */
function buildDisplacementMap(w: number, h: number, radius: number, bezel: number) {
  const canvas = document.createElement("canvas")
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext("2d")
  if (!ctx) return ""
  const img = ctx.createImageData(w, h)
  const hw = w / 2
  const hh = h / 2
  const r = Math.min(radius, hw, hh)

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const px = x + 0.5 - hw
      const py = y + 0.5 - hh
      // Signed distance to the rounded rectangle (negative inside).
      const qx = Math.abs(px) - (hw - r)
      const qy = Math.abs(py) - (hh - r)
      const ox = Math.max(qx, 0)
      const oy = Math.max(qy, 0)
      const dist = -(Math.hypot(ox, oy) + Math.min(Math.max(qx, qy), 0) - r)

      // Outward normal of the nearest edge.
      let nx = 0
      let ny = 0
      if (qx > 0 && qy > 0) {
        const len = Math.hypot(qx, qy) || 1
        nx = (qx / len) * Math.sign(px)
        ny = (qy / len) * Math.sign(py)
      } else if (qx > qy) {
        nx = Math.sign(px)
      } else {
        ny = Math.sign(py)
      }

      // Strong at the rim, fading to nothing a bezel-width inside.
      const t = Math.max(0, 1 - Math.max(dist, 0) / bezel)
      const m = t * t * (3 - 2 * t)
      const i = (y * w + x) * 4
      img.data[i] = 128 - nx * m * 127
      img.data[i + 1] = 128 - ny * m * 127
      img.data[i + 2] = 128
      img.data[i + 3] = 255
    }
  }
  ctx.putImageData(img, 0, 0)
  return canvas.toDataURL()
}

/** Only Chromium renders SVG filters inside backdrop-filter; everyone else gets frosted glass. */
function supportsRefraction() {
  if (typeof window === "undefined" || typeof CSS === "undefined") return false
  const brands = (navigator as Navigator & { userAgentData?: { brands: { brand: string }[] } }).userAgentData?.brands
  const isChromium = brands?.some((b) => /Chromium/i.test(b.brand)) ?? false
  return isChromium && CSS.supports("backdrop-filter", "url(#x) blur(1px)")
}

type LiquidGlassProps = {
  children: ReactNode
  className?: string
  /** Corner radius in px; use a large value for a pill. */
  radius?: number
  /** Width of the refracting rim in px. */
  bezel?: number
  /** How far (px) the rim bends what's behind it. */
  strength?: number
}

export default function LiquidGlass({ children, className, radius = 999, bezel = 22, strength = 70 }: LiquidGlassProps) {
  const ref = useRef<HTMLDivElement>(null)
  const filterId = `liquid-glass-${useId().replace(/:/g, "")}`
  const [map, setMap] = useState<{ url: string; w: number; h: number } | null>(null)
  const [refract, setRefract] = useState(false)

  useEffect(() => {
    if (!supportsRefraction()) return
    setRefract(true)
    const el = ref.current
    if (!el) return

    let timer: ReturnType<typeof setTimeout>
    const rebuild = () => {
      const w = Math.round(el.offsetWidth)
      const h = Math.round(el.offsetHeight)
      if (w < 2 || h < 2) return
      setMap({ url: buildDisplacementMap(w, h, radius, bezel), w, h })
    }
    const ro = new ResizeObserver(() => {
      clearTimeout(timer)
      timer = setTimeout(rebuild, 120)
    })
    ro.observe(el)
    rebuild()
    return () => {
      ro.disconnect()
      clearTimeout(timer)
    }
  }, [radius, bezel])

  // A soft highlight that follows the cursor across the glass.
  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = e.currentTarget.getBoundingClientRect()
    e.currentTarget.style.setProperty("--glass-x", `${e.clientX - rect.left}px`)
    e.currentTarget.style.setProperty("--glass-y", `${e.clientY - rect.top}px`)
  }

  const backdrop =
    refract && map ? `url(#${filterId}) blur(2px) saturate(1.7) brightness(1.05)` : "blur(14px) saturate(1.6)"

  return (
    <div
      ref={ref}
      onMouseMove={onMove}
      className={cn("liquid-glass relative isolate", className)}
      style={{
        borderRadius: radius,
        backdropFilter: backdrop,
        WebkitBackdropFilter: backdrop,
      }}
    >
      {refract && map && (
        <svg width="0" height="0" className="absolute" aria-hidden>
          <filter
            id={filterId}
            x="0"
            y="0"
            width={map.w}
            height={map.h}
            filterUnits="userSpaceOnUse"
            colorInterpolationFilters="sRGB"
          >
            <feImage href={map.url} x="0" y="0" width={map.w} height={map.h} result="map" preserveAspectRatio="none" />
            <feDisplacementMap in="SourceGraphic" in2="map" scale={strength} xChannelSelector="R" yChannelSelector="G" />
          </filter>
        </svg>
      )}
      {children}
    </div>
  )
}
