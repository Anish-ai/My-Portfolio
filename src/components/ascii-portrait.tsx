"use client"

import { useEffect, useRef } from "react"

/**
 * The hero portrait, drawn as text on a canvas.
 *
 * The cut-out photo is sampled once into a grid of cells (brightness, colour,
 * coverage). Every frame each cell is drawn as one glyph. Near the cursor the
 * cells heat up: they get pushed away, scramble into random code glyphs and
 * glow, then spring back and cool down to their real character.
 *
 * Dark page: glyphs are light that glows (bright pixels get dense glyphs).
 * Light page: glyphs are ink on paper (dark pixels get dense glyphs), drawn
 * in deepened colours so they hold up against the pale background.
 */

export type AsciiVariant = "mono" | "color"

const SRC = "/me-cutout.webp"
// Light to dense. Index 0 is never drawn (empty cell).
const RAMP = " .,:;-~=+*o%#&@"
const NOISE = "01<>/\\{}[]#$%&*+=?!;:"
const CELL_W = 4.1 // css px per column
const ASPECT = 1.72 // cell height / width, matches a monospace glyph
const RADIUS = 78 // cursor influence, css px
const PUSH = 26

type Cell = {
  x: number
  y: number
  v: number // 0..1 density
  r: number
  g: number
  b: number
  ink: [number, number, number] // light-mode colour: same hue, richer and darker so it shows on white
  a: number // coverage of the cut-out, 0..1
  ox: number
  oy: number
  vx: number
  vy: number
  heat: number
  noise: number // index into NOISE
  reveal: number // frame index this cell resolves at during the intro
}

function readPrimary(): [number, number, number] {
  const raw = getComputedStyle(document.documentElement).getPropertyValue("--primary").trim()
  const m = raw.match(/([\d.]+)\s+([\d.]+)%\s+([\d.]+)%/)
  if (!m) return [6, 182, 212]
  const h = +m[1] / 360, s = +m[2] / 100, l = +m[3] / 100
  const q = l < 0.5 ? l * (1 + s) : l + s - l * s
  const p = 2 * l - q
  const f = (t: number) => {
    t = (t + 1) % 1
    if (t < 1 / 6) return p + (q - p) * 6 * t
    if (t < 1 / 2) return q
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6
    return p
  }
  return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255]
}

// Small deterministic hash so the intro and the noise look the same every visit.
// Photo colour -> ink for a pale page. Plain darkening turns skin and the jacket
// into the same grey-brown, so keep the hue, push saturation up and pin the
// lightness to a band that is dark enough to read but still clearly coloured.
function inkFor(r: number, g: number, b: number): [number, number, number] {
  r /= 255; g /= 255; b /= 255
  const max = Math.max(r, g, b), min = Math.min(r, g, b)
  const l = (max + min) / 2
  const d = max - min
  let h = 0
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1))
  if (d) {
    if (max === r) h = ((g - b) / d + 6) % 6
    else if (max === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
    h /= 6
  }
  // Only pixels that really have colour get boosted; near-greys (black hair,
  // the white tee) would otherwise pick up random rainbow tints from noise.
  const chroma = Math.min(1, Math.max(0, (d - 0.05) / 0.14))
  const S = Math.min(1, s * 1.8 + 0.1) * chroma
  const L = 0.1 + l * 0.27
  const q = L < 0.5 ? L * (1 + S) : L + S - L * S
  const p = 2 * L - q
  const f = (t: number) => {
    t = (t + 1) % 1
    if (t < 1 / 6) return p + (q - p) * 6 * t
    if (t < 1 / 2) return q
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6
    return p
  }
  return [f(h + 1 / 3) * 255, f(h) * 255, f(h - 1 / 3) * 255]
}

const isLight = () => !document.documentElement.classList.contains("dark")

const hash = (i: number) => {
  let x = (i ^ 0x9e3779b9) >>> 0
  x = Math.imul(x ^ (x >>> 16), 0x85ebca6b) >>> 0
  x = Math.imul(x ^ (x >>> 13), 0xc2b2ae35) >>> 0
  return ((x ^ (x >>> 16)) >>> 0) / 4294967296
}

export default function AsciiPortrait({ variant }: { variant: AsciiVariant }) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const variantRef = useRef(variant)
  variantRef.current = variant

  useEffect(() => {
    const wrap = wrapRef.current!
    const canvas = canvasRef.current!
    const ctx = canvas.getContext("2d")!
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches

    let cells: Cell[] = []
    let W = 0, H = 0, cellH = 0, font = 10
    let frame = 0
    let raf = 0
    let visible = true
    let dirty = true
    let primary = readPrimary()
    let light = isLight()
    const pointer = { x: -9999, y: -9999, active: false }
    const img = new Image()
    img.src = SRC

    const build = () => {
      if (!img.complete || !img.naturalWidth) return
      const rect = wrap.getBoundingClientRect()
      W = rect.width
      H = rect.height
      const dpr = Math.min(window.devicePixelRatio || 1, 2)
      canvas.width = Math.round(W * dpr)
      canvas.height = Math.round(H * dpr)
      canvas.style.width = `${W}px`
      canvas.style.height = `${H}px`
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)

      // Fit the photo to the box width, anchored to the bottom.
      const scale = Math.min(W / img.naturalWidth, H / img.naturalHeight)
      const dw = img.naturalWidth * scale
      const dh = img.naturalHeight * scale
      const dx = (W - dw) / 2
      const dy = H - dh

      const cols = Math.max(40, Math.round(dw / CELL_W))
      const cw = dw / cols
      cellH = cw * ASPECT
      const rows = Math.round(dh / cellH)
      font = cellH * 1.02

      const off = document.createElement("canvas")
      off.width = cols
      off.height = rows
      const octx = off.getContext("2d", { willReadFrequently: true })!
      octx.imageSmoothingQuality = "high"
      octx.drawImage(img, 0, 0, cols, rows)
      const data = octx.getImageData(0, 0, cols, rows).data

      // Luminance of covered cells, then a histogram stretch so the face uses
      // the whole ramp, not just the middle of it.
      const lum = new Float32Array(cols * rows)
      const hist: number[] = []
      for (let i = 0; i < cols * rows; i++) {
        const a = data[i * 4 + 3] / 255
        const l = (0.2126 * data[i * 4] + 0.7152 * data[i * 4 + 1] + 0.0722 * data[i * 4 + 2]) / 255
        lum[i] = l
        if (a > 0.5) hist.push(l)
      }
      hist.sort((p, q) => p - q)
      const lo = hist[Math.floor(hist.length * 0.01)] ?? 0
      const hi = hist[Math.floor(hist.length * 0.995)] ?? 1

      const next: Cell[] = []
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < cols; i++) {
          const k = j * cols + i
          const a = data[k * 4 + 3] / 255
          if (a < 0.15) continue
          // Edge boost: compare with the neighbours to keep eyes, brows, lips.
          const at = (ii: number, jj: number) =>
            lum[Math.min(rows - 1, Math.max(0, jj)) * cols + Math.min(cols - 1, Math.max(0, ii))]
          const blur = (at(i - 1, j) + at(i + 1, j) + at(i, j - 1) + at(i, j + 1)) / 4
          // Small bright specks (eye whites, glints) turn into glowing '@'s that
          // read as robot eyes. Cap a cell to a little above its neighbourhood;
          // bigger bright areas like the smile keep their shape.
          let near = 0, cnt = 0
          for (let jj = j - 1; jj <= j + 1; jj++)
            for (let ii = i - 3; ii <= i + 3; ii++) { near += at(ii, jj); cnt++ }
          near /= cnt
          let l = Math.min(lum[k], near + 0.12)
          l = l + (l - blur) * 0.25
          l = Math.min(1, Math.max(0, (l - lo) / Math.max(0.05, hi - lo)))
          next.push({
            x: dx + i * cw,
            y: dy + j * cellH,
            v: l,
            r: data[k * 4],
            g: data[k * 4 + 1],
            b: data[k * 4 + 2],
            ink: inkFor(data[k * 4], data[k * 4 + 1], data[k * 4 + 2]),
            a: Math.min(1, a * 1.2),
            ox: 0, oy: 0, vx: 0, vy: 0,
            heat: 0,
            noise: Math.floor(hash(k) * NOISE.length),
            // Decode from top to bottom with a little jitter per cell.
            reveal: reduced ? 0 : Math.round(j * 0.9 + hash(k + 7) * 14),
          })
        }
      }
      cells = next
      dirty = true
      kick()
    }

    // How much a cell should show: light it gives off on a dark page, ink it
    // carries on a light one.
    // On paper the curve is lifted so skin gets real ink, not just the hair.
    const tone = (c: Cell) => (light ? Math.pow(1 - c.v, 0.55) : c.v)

    // Every covered cell gets at least a ':' so the face never breaks into
    // holes; shading is carried mostly by brightness, the glyph adds texture.
    const glyphFor = (t: number) => RAMP[3 + Math.round(t * (RAMP.length - 4))]

    const draw = () => {
      ctx.clearRect(0, 0, W, H)
      ctx.font = `${light ? 700 : 600} ${font}px ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`
      ctx.textBaseline = "top"
      const mono = variantRef.current === "mono"
      const [pr, pg, pb] = primary
      // A slow scan band that drifts down the portrait.
      const scanY = reduced ? -1e9 : ((frame * 1.1) % (H + 240)) - 120

      let active = false
      for (let n = 0; n < cells.length; n++) {
        const c = cells[n]

        // Intro: unresolved cells show noise, cells far from revealing are hidden.
        const toReveal = c.reveal - frame
        if (toReveal > 10) { active = true; continue }

        if (!reduced) {
          if (pointer.active) {
            const px = c.x + c.ox - pointer.x
            const py = c.y + c.oy - pointer.y
            const d2 = px * px + py * py
            if (d2 < RADIUS * RADIUS) {
              const d = Math.sqrt(d2) || 1
              const f = 1 - d / RADIUS
              c.vx += (px / d) * f * f * PUSH * 0.12
              c.vy += (py / d) * f * f * PUSH * 0.12
              c.heat = Math.min(1, c.heat + f * 0.35)
            }
          }
          // Spring back home.
          c.vx += -c.ox * 0.08
          c.vy += -c.oy * 0.08
          c.vx *= 0.82
          c.vy *= 0.82
          c.ox += c.vx
          c.oy += c.vy
          c.heat *= 0.94
          if (c.heat > 0.02 || Math.abs(c.ox) + Math.abs(c.oy) > 0.05) active = true
          else { c.heat = 0; c.ox = 0; c.oy = 0 }
        }

        const scramble = toReveal > 0 || c.heat > 0.12
        if (scramble && frame % 3 === 0) c.noise = (c.noise + 1 + (n % 5)) % NOISE.length
        const tn = tone(c)
        const ch = scramble ? NOISE[c.noise] : glyphFor(tn)

        const scan = Math.max(0, 1 - Math.abs(c.y - scanY) / 60) * 0.35
        const glow = Math.max(c.heat, toReveal > 0 ? 0.8 : 0)

        let r: number, g: number, b: number, alpha: number
        if (mono) {
          // On paper the theme colour is deepened a little so faint cells still read.
          const k = light ? 0.5 : 1
          r = pr * k; g = pg * k; b = pb * k
          alpha = (light ? 0.35 + tn * 0.65 : 0.1 + tn * 0.9) * c.a
        } else if (light) {
          // Real colours as ink: deepened so skin and the jacket hold their tone on white.
          const [ir, ig, ib] = c.ink
          r = ir; g = ig; b = ib
          alpha = (0.88 + tn * 0.12) * c.a
        } else {
          // Real colours, lifted so dark skin and hair stay readable on black.
          r = Math.min(255, c.r * 1.08 + 12)
          g = Math.min(255, c.g * 1.08 + 12)
          b = Math.min(255, c.b * 1.08 + 12)
          alpha = (0.7 + tn * 0.3) * c.a
        }
        // Heat and the scan band blend towards the theme colour (white for mono on dark).
        const t = Math.min(1, glow + scan)
        if (t > 0) {
          const hk = light ? 0.7 : 1
          const hr = mono && !light ? 255 : pr * hk
          const hg = mono && !light ? 255 : pg * hk
          const hb = mono && !light ? 255 : pb * hk
          r += (hr - r) * t
          g += (hg - g) * t
          b += (hb - b) * t
          alpha = Math.min(1, alpha + t * 0.5)
        }
        ctx.fillStyle = `rgba(${r | 0},${g | 0},${b | 0},${alpha.toFixed(3)})`
        ctx.fillText(ch, c.x + c.ox, c.y + c.oy)
      }
      return active
    }

    const loop = () => {
      raf = requestAnimationFrame(loop)
      if (!visible || !cells.length) return
      frame++
      const active = draw()
      // Reduced motion: nothing moves, so draw once and sleep until restyled.
      if (reduced && !active && !dirty) { cancelAnimationFrame(raf); raf = 0 }
      dirty = false
    }
    const kick = () => { if (!raf) raf = requestAnimationFrame(loop) }

    const onMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      pointer.x = e.clientX - rect.left
      pointer.y = e.clientY - rect.top
      pointer.active = pointer.x > -RADIUS && pointer.y > -RADIUS && pointer.x < W + RADIUS && pointer.y < H + RADIUS
    }
    const onLeave = () => { pointer.active = false }

    const restyle = () => {
      primary = readPrimary()
      light = isLight()
      dirty = true
      kick()
    }
    const mo = new MutationObserver(restyle)
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["class", "style", "data-game", "data-theme", "data-color"] })

    const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting })
    io.observe(wrap)
    const ro = new ResizeObserver(() => build())
    ro.observe(wrap)

    img.onload = () => { build(); frame = 0 }
    if (img.complete) build()

    window.addEventListener("pointermove", onMove, { passive: true })
    window.addEventListener("pointerdown", onMove, { passive: true })
    document.addEventListener("pointerleave", onLeave)
    window.addEventListener("touchend", onLeave, { passive: true })
    kick()

    return () => {
      cancelAnimationFrame(raf)
      mo.disconnect()
      io.disconnect()
      ro.disconnect()
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("pointerdown", onMove)
      document.removeEventListener("pointerleave", onLeave)
      window.removeEventListener("touchend", onLeave)
    }
  }, [])

  return (
    <div ref={wrapRef} className="absolute inset-0" aria-label="Portrait of Anish drawn in text characters" role="img">
      <canvas ref={canvasRef} className="block" />
    </div>
  )
}
