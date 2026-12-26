"use client"

import { forwardRef, useId, useImperativeHandle, useRef } from "react"

export type HushMood =
  | "idle"
  | "curious"
  | "smug"
  | "shocked"
  | "annoyed"
  | "dizzy"
  | "sleepy"
  | "happy"
  | "dead"
  | "scared"
  | "windy"

export type Accessory = "cap" | "headset" | "shades"

/** Everything the body needs for one frame of animation. */
export type BlobFrame = {
  t: number
  /** stretch along (ux, uy), 0..~0.3 */
  stretch: number
  ux: number
  uy: number
  /** vertical squash: + flattens, - stretches tall */
  squash: number
  /** where the eyes look, -1..1 */
  lookX: number
  lookY: number
  /** 0 = open, 1 = shut */
  blink: number
}

export type BlobHandle = {
  frame: (f: BlobFrame) => void
  /** knock the jelly: angle the hit comes from, and how hard */
  impulse: (angle: number, strength: number) => void
}

const N = 14
const R = 33
const CY = 6
// Bottom of the jelly: squash and stretch pivot here, so it stays "sat down".
const AX = 0
const AY = CY + R - 1

/** Resting outline: a gumdrop, a little wider and flatter at the bottom. */
const REST = Array.from({ length: N }, (_, i) => {
  const a = (i / N) * Math.PI * 2 - Math.PI / 2
  const sin = Math.sin(a)
  const r = R * (1 + 0.06 * sin) * (sin > 0.55 ? 1 - (sin - 0.55) * 0.28 : 1)
  return { a, r }
})

function smoothPath(pts: { x: number; y: number }[]) {
  // Closed Catmull-Rom through every point, as cubic beziers.
  const n = pts.length
  let d = `M ${pts[0].x.toFixed(2)} ${pts[0].y.toFixed(2)}`
  for (let i = 0; i < n; i++) {
    const p0 = pts[(i - 1 + n) % n]
    const p1 = pts[i]
    const p2 = pts[(i + 1) % n]
    const p3 = pts[(i + 2) % n]
    const c1x = p1.x + (p2.x - p0.x) / 6
    const c1y = p1.y + (p2.y - p0.y) / 6
    const c2x = p2.x - (p3.x - p1.x) / 6
    const c2y = p2.y - (p3.y - p1.y) / 6
    d += ` C ${c1x.toFixed(2)} ${c1y.toFixed(2)}, ${c2x.toFixed(2)} ${c2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`
  }
  return d + " Z"
}

const INK = "#14121f"

function Eyes({ mood }: { mood: HushMood }) {
  const big = mood === "curious" || mood === "shocked"
  const rx = mood === "shocked" ? 6.4 : big ? 6 : 5.4
  const ry = mood === "shocked" ? 8.2 : big ? 7.8 : 7
  const glow = mood === "scared"
  const eye = (x: number) => (
    <g key={x} transform={`translate(${x} 0)`}>
      <ellipse rx={rx} ry={ry} fill={glow ? "#fde68a" : INK} />
      {!glow && <circle cx={-1.7} cy={-2.6} r={1.9} fill="#fff" />}
      {!glow && <circle cx={1.6} cy={2.4} r={0.9} fill="#fff" opacity={0.7} />}
    </g>
  )
  return <>{[-12, 12].map(eye)}</>
}

function Face({ mood, shades }: { mood: HushMood; shades: boolean }) {
  const arcEye = (x: number, up: boolean) => (
    <path
      key={x}
      d={up ? `M ${x - 5} 2 Q ${x} -5 ${x + 5} 2` : `M ${x - 5} -1 Q ${x} 4 ${x + 5} -1`}
      stroke={INK}
      strokeWidth={2.8}
      strokeLinecap="round"
      fill="none"
    />
  )

  let eyes: React.ReactNode
  if (shades) {
    eyes = (
      <g>
        <rect x={-20} y={-6} width={16} height={11} rx={4} fill={INK} />
        <rect x={4} y={-6} width={16} height={11} rx={4} fill={INK} />
        <path d="M -4 -2 Q 0 -4 4 -2" stroke={INK} strokeWidth={2.4} fill="none" />
        <path d="M -17 -3 L -12 -3" stroke="#fff" strokeWidth={1.6} strokeLinecap="round" opacity={0.8} />
        <path d="M 7 -3 L 12 -3" stroke="#fff" strokeWidth={1.6} strokeLinecap="round" opacity={0.8} />
      </g>
    )
  } else if (mood === "happy") eyes = [arcEye(-12, true), arcEye(12, true)]
  else if (mood === "sleepy") eyes = [arcEye(-12, false), arcEye(12, false)]
  else if (mood === "windy")
    eyes = [-12, 12].map((x) => (
      <path
        key={x}
        d={x < 0 ? `M ${x - 4} -4 L ${x + 3} 0 L ${x - 4} 4` : `M ${x + 4} -4 L ${x - 3} 0 L ${x + 4} 4`}
        stroke={INK}
        strokeWidth={2.8}
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    ))
  else if (mood === "dead")
    eyes = [-12, 12].map((x) => (
      <path key={x} d={`M ${x - 4} -4 L ${x + 4} 4 M ${x + 4} -4 L ${x - 4} 4`} stroke={INK} strokeWidth={2.8} strokeLinecap="round" />
    ))
  else if (mood === "dizzy")
    eyes = [-12, 12].map((x) => (
      <path
        key={x}
        d={`M ${x} 0 m -0.5 0 a 1 1 0 1 1 1.5 0.5 a 2.4 2.4 0 1 1 -3.6 -1 a 3.8 3.8 0 1 1 6 1.6 a 5 5 0 1 1 -8.4 -2`}
        stroke={INK}
        strokeWidth={1.9}
        strokeLinecap="round"
        fill="none"
      />
    ))
  else
    eyes = (
      <>
        <Eyes mood={mood} />
        {(mood === "smug" || mood === "annoyed") && (
          // Heavy lids, drawn in the body colour over the top of the eyes.
          <g fill="currentColor">
            <rect x={-19} y={-9} width={14} height={mood === "annoyed" ? 8 : 6.5} />
            <rect x={5} y={-9} width={14} height={mood === "annoyed" ? 8 : 6.5} />
          </g>
        )}
      </>
    )

  const mouth = {
    idle: <path d="M -4 11 Q 0 14 4 11" stroke={INK} strokeWidth={2.4} strokeLinecap="round" fill="none" />,
    curious: <ellipse cx={0} cy={12} rx={2.2} ry={2.6} fill={INK} />,
    smug: <path d="M -4 12 Q 1 14.5 6 9.5" stroke={INK} strokeWidth={2.4} strokeLinecap="round" fill="none" />,
    shocked: <ellipse cx={0} cy={13} rx={3.4} ry={4.2} fill={INK} />,
    annoyed: <path d="M -4 12 L 4 12" stroke={INK} strokeWidth={2.4} strokeLinecap="round" />,
    dizzy: <path d="M -6 12 q 1.5 -2 3 0 t 3 0 t 3 0 t 3 0" stroke={INK} strokeWidth={2} strokeLinecap="round" fill="none" />,
    sleepy: <ellipse cx={0} cy={12} rx={1.8} ry={1.4} fill={INK} />,
    happy: <path d="M -6 9.5 Q 0 18 6 9.5 Z" fill={INK} />,
    dead: <path d="M -4 12 L 4 12" stroke={INK} strokeWidth={2.4} strokeLinecap="round" />,
    scared: <path d="M -5 13 q 1.25 -1.6 2.5 0 t 2.5 0 t 2.5 0 t 2.5 0" stroke={INK} strokeWidth={2} strokeLinecap="round" fill="none" />,
    windy: <ellipse cx={0} cy={12} rx={2.8} ry={2} fill={INK} />,
  }[mood]

  const blush = !["dead", "annoyed", "scared"].includes(mood)
  return (
    <>
      {blush && (
        <g fill="#ff8fab" opacity={mood === "happy" ? 0.6 : 0.38}>
          <ellipse cx={-19} cy={8} rx={4.6} ry={2.8} />
          <ellipse cx={19} cy={8} rx={4.6} ry={2.8} />
        </g>
      )}
      <g data-eyes>{eyes}</g>
      {mouth}
    </>
  )
}

function Cap() {
  // A backwards cap; the brim pokes out behind the head.
  return (
    <g>
      <path d="M 18 -23 Q 31 -25 36 -19 Q 27 -16 20 -19 Z" fill="#e8edf5" stroke={INK} strokeWidth={1.4} strokeLinejoin="round" />
      <path d="M -22 -21 Q -21 -40 1 -40 Q 22 -40 23 -21 Q 1 -26 -22 -21 Z" fill="#f4f7fb" stroke={INK} strokeWidth={1.6} strokeLinejoin="round" />
      <path d="M -17 -27 Q 1 -31.5 18 -27" stroke="currentColor" strokeWidth={3.2} strokeLinecap="round" fill="none" />
      <circle cx={1} cy={-40} r={2.4} fill="currentColor" stroke={INK} strokeWidth={1.2} />
    </g>
  )
}

function Headset() {
  return (
    <g>
      <path d="M -35 -3 Q -36 -44 0 -44 Q 36 -44 35 -3" stroke="#0f1923" strokeWidth={5} strokeLinecap="round" fill="none" />
      <path d="M -33 -6 Q -34 -41 0 -41 Q 34 -41 33 -6" stroke="#ff4655" strokeWidth={1.4} fill="none" opacity={0.85} />
      <rect x={-41} y={-11} width={11} height={19} rx={4} fill="#0f1923" />
      <rect x={30} y={-11} width={11} height={19} rx={4} fill="#0f1923" />
      <rect x={-39} y={-7} width={3} height={11} rx={1.5} fill="#ff4655" />
      <rect x={36} y={-7} width={3} height={11} rx={1.5} fill="#ff4655" />
      {/* mic boom */}
      <path d="M -35 6 Q -31 19 -14 19" stroke="#0f1923" strokeWidth={2.6} strokeLinecap="round" fill="none" />
      <rect x={-16} y={16} width={7} height={5.5} rx={2.75} fill="#0f1923" />
    </g>
  )
}

type Props = {
  size: number
  mood: HushMood
  accessory: Accessory
}

/** The jelly itself: a spring-linked outline, a face, and something on its head. */
const BlobBody = forwardRef<BlobHandle, Props>(function BlobBody({ size, mood, accessory }, ref) {
  const uid = useId().replace(/:/g, "")
  const pathRef = useRef<SVGPathElement>(null)
  const hiRef = useRef<SVGGElement>(null)
  const shadeRef = useRef<SVGPathElement>(null)
  const faceRef = useRef<SVGGElement>(null)
  const shadowRef = useRef<SVGEllipseElement>(null)
  const jiggle = useRef({ d: new Float32Array(N), v: new Float32Array(N), last: 0 })

  useImperativeHandle(ref, () => ({
    impulse(angle, strength) {
      const j = jiggle.current
      for (let i = 0; i < N; i++) {
        const facing = Math.cos(REST[i].a - angle)
        j.v[i] += strength * (facing > 0 ? -facing : facing * 0.35)
      }
    },
    frame(f) {
      const j = jiggle.current
      const dt = Math.min(0.05, j.last ? f.t - j.last : 0.016)
      j.last = f.t
      // Springy radial wobble, each point tugged by its neighbours.
      const steps = 2
      for (let s = 0; s < steps; s++) {
        const h = dt / steps
        for (let i = 0; i < N; i++) {
          const l = j.d[(i - 1 + N) % N]
          const r = j.d[(i + 1) % N]
          const a = -260 * j.d[i] - 9 * j.v[i] + 70 * (l + r - 2 * j.d[i])
          j.v[i] += a * h
        }
        for (let i = 0; i < N; i++) j.d[i] += j.v[i] * h
      }

      // Squash/stretch about the bottom of the jelly.
      const s = f.stretch
      const ux = f.ux
      const uy = f.uy
      const k = 1 - 0.5 * s
      let l11 = k + 1.5 * s * ux * ux
      let l12 = 1.5 * s * ux * uy
      let l21 = l12
      let l22 = k + 1.5 * s * uy * uy
      const sx = 1 + 0.65 * f.squash
      const sy = 1 - f.squash
      l11 *= sx
      l12 *= sx
      l21 *= sy
      l22 *= sy

      const breathe = 1 + Math.sin(f.t * 2.2) * 0.012
      const pts = REST.map((p, i) => {
        const r = (p.r + j.d[i]) * breathe
        const x = Math.cos(p.a) * r
        const y = CY + Math.sin(p.a) * r
        const dx = x - AX
        const dy = y - AY
        return { x: AX + l11 * dx + l12 * dy, y: AY + l21 * dx + l22 * dy }
      })
      const d = smoothPath(pts)
      pathRef.current?.setAttribute("d", d)
      shadeRef.current?.setAttribute("d", d)

      const e = AX - (l11 * AX + l12 * AY)
      const ff = AY - (l21 * AX + l22 * AY)
      const m = `matrix(${l11.toFixed(4)} ${l21.toFixed(4)} ${l12.toFixed(4)} ${l22.toFixed(4)} ${e.toFixed(3)} ${ff.toFixed(3)})`
      // Glossy highlight rides along with the face.
      hiRef.current?.setAttribute("transform", m)
      const face = faceRef.current
      if (face) {
        // The face drifts toward where Hush is looking, the top wobble moves it too.
        const top = j.d[0] * 0.5
        face.setAttribute("transform", `${m} translate(${(f.lookX * 4.5).toFixed(2)} ${(f.lookY * 3.5 - top).toFixed(2)})`)
        const eyes = face.querySelector<SVGGElement>("[data-eyes]")
        if (eyes) eyes.setAttribute("transform", `translate(0 0) scale(1 ${Math.max(0.08, 1 - f.blink).toFixed(3)})`)
      }
      const sh = shadowRef.current
      if (sh) sh.setAttribute("rx", (R * 0.92 * sx).toFixed(2))
    },
  }))

  const glow = accessory === "headset"
  return (
    <svg
      width={size}
      height={size}
      viewBox="-50 -52 100 100"
      overflow="visible"
      aria-hidden
      style={{ overflow: "visible", display: "block" }}
    >
      <defs>
        <radialGradient id={`hb-${uid}`} cx="35%" cy="28%" r="80%">
          <stop offset="0%" stopColor="currentColor" stopOpacity={1} />
          <stop offset="100%" stopColor="currentColor" stopOpacity={1} />
        </radialGradient>
        <linearGradient id={`hs-${uid}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="55%" stopColor="#000" stopOpacity={0} />
          <stop offset="100%" stopColor="#000" stopOpacity={0.28} />
        </linearGradient>
      </defs>
      <ellipse ref={shadowRef} cx={0} cy={AY + 3} rx={R * 0.92} ry={4.2} fill="#000" opacity={0.22} />
      <path
        ref={pathRef}
        fill={`url(#hb-${uid})`}
        style={glow ? { filter: "drop-shadow(0 0 6px currentColor)" } : undefined}
      />
      <path ref={shadeRef} fill={`url(#hs-${uid})`} />
      <g ref={hiRef}>
        <ellipse cx={-15} cy={-12} rx={7} ry={4.2} transform="rotate(-35 -15 -12)" fill="#fff" opacity={0.42} />
        <circle cx={-6} cy={-20} r={1.8} fill="#fff" opacity={0.6} />
      </g>
      <g ref={faceRef}>
        <Face mood={mood} shades={accessory === "shades"} />
        {accessory !== "headset" && <Cap />}
        {accessory === "headset" && <Headset />}
      </g>
    </svg>
  )
})

export default BlobBody
