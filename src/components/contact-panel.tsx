"use client"

import { useActionState, useCallback, useEffect, useMemo, useRef, useState, type FormEvent } from "react"
import { AnimatePresence, motion, useReducedMotion } from "framer-motion"
import { Check, Loader2, Send, X } from "lucide-react"
import { getContactToken, sendContact } from "@/app/actions/contact"
import Turnstile from "@/components/turnstile"
import { CONTACT_TOPICS, type ContactState, type ContactTopic } from "@/lib/contact"
import { personalInfo } from "@/data/personal-info"
import { useGameMode } from "@/context/game-mode"
import { play } from "@/lib/sfx"
import { hushSignal } from "@/lib/hush/signals"
import { cn } from "@/lib/utils"

const INITIAL: ContactState = { status: "idle" }

const label = "block font-mono text-[10px] tracking-[0.25em] uppercase text-muted-foreground mb-1.5"
const field =
  "w-full bg-background/60 border border-border rounded-lg px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/50 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20"

// ─── Glass shatter ───────────────────────────────────────

/** A frozen picture of the panel at the moment Send was pressed. */
type Snapshot = { html: string; rect: DOMRect; impact: { x: number; y: number } }

type Shard = { points: [number, number][]; cx: number; cy: number }

/** Cuts a 100×100 box into triangles along a jittered grid, the way a pane of glass breaks. */
function cutGlass(cols: number, rows: number): { shards: Shard[]; edges: [number, number, number, number][] } {
  const grid: [number, number][][] = []
  for (let r = 0; r <= rows; r++) {
    grid[r] = []
    for (let c = 0; c <= cols; c++) {
      const edgeX = c === 0 || c === cols
      const edgeY = r === 0 || r === rows
      const jx = edgeX ? 0 : (Math.random() - 0.5) * (70 / cols)
      const jy = edgeY ? 0 : (Math.random() - 0.5) * (70 / rows)
      grid[r][c] = [(c / cols) * 100 + jx, (r / rows) * 100 + jy]
    }
  }
  const shards: Shard[] = []
  const edges = new Map<string, [number, number, number, number]>()
  const addEdge = (a: [number, number], b: [number, number]) => {
    const key = [a, b].map((p) => p.join(",")).sort().join("|")
    edges.set(key, [a[0], a[1], b[0], b[1]])
  }
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const a = grid[r][c], b = grid[r][c + 1], d = grid[r + 1][c], e = grid[r + 1][c + 1]
      // Alternate the diagonal so the cracks don't all lean one way.
      const tris: [number, number][][] = (r + c) % 2 ? [[a, b, e], [a, e, d]] : [[a, b, d], [b, e, d]]
      for (const t of tris) {
        shards.push({ points: t, cx: (t[0][0] + t[1][0] + t[2][0]) / 3, cy: (t[0][1] + t[1][1] + t[2][1]) / 3 })
        addEdge(t[0], t[1])
        addEdge(t[1], t[2])
        addEdge(t[2], t[0])
      }
    }
  }
  return { shards, edges: [...edges.values()] }
}

/**
 * The panel as it looked when sent, cracking out from the Send button and falling away in pieces
 * to reveal the thank-you underneath.
 */
function Shatter({ snap, onDone }: { snap: Snapshot; onDone: () => void }) {
  const { rect, impact, html } = snap
  const { shards, edges } = useMemo(() => cutGlass(5, 5), [])
  // Impact point as a percentage of the panel, where the cracks start.
  const ix = ((impact.x - rect.left) / rect.width) * 100
  const iy = ((impact.y - rect.top) / rect.height) * 100
  const maxDist = Math.hypot(100, 100)
  const CRACK = 0.22 // seconds the cracks take to spread before the pieces let go

  useEffect(() => {
    const t = window.setTimeout(onDone, 1900)
    return () => clearTimeout(t)
  }, [onDone])

  return (
    <div
      className="fixed z-[9972] pointer-events-none"
      style={{ left: rect.left, top: rect.top, width: rect.width, height: rect.height, perspective: 900 }}
      aria-hidden
    >
      {shards.map((s, i) => {
        const dx = s.cx - ix
        const dy = s.cy - iy
        const dist = Math.hypot(dx, dy)
        const len = dist || 1
        const push = 60 + Math.random() * 140
        return (
          <motion.div
            key={i}
            className="absolute inset-0 overflow-hidden"
            style={{ clipPath: `polygon(${s.points.map(([x, y]) => `${x}% ${y}%`).join(",")})`, transformOrigin: `${s.cx}% ${s.cy}%` }}
            initial={{ x: 0, y: 0, rotate: 0, rotateX: 0, rotateY: 0, opacity: 1 }}
            animate={{
              x: (dx / len) * push,
              y: (dy / len) * push * 0.6 + 420 + Math.random() * 260,
              rotate: (Math.random() - 0.5) * 120,
              rotateX: (Math.random() - 0.5) * 140,
              rotateY: (Math.random() - 0.5) * 140,
              opacity: 0,
            }}
            transition={{
              delay: CRACK + (dist / maxDist) * 0.25,
              duration: 1 + Math.random() * 0.35,
              ease: [0.45, 0, 0.9, 0.6],
              opacity: { delay: CRACK + 0.5 + (dist / maxDist) * 0.25, duration: 0.6 },
            }}
          >
            <div className="absolute inset-0" dangerouslySetInnerHTML={{ __html: html }} />
            {/* a glint on each piece of glass */}
            <div className="absolute inset-0 bg-gradient-to-br from-white/25 via-transparent to-transparent mix-blend-overlay" />
          </motion.div>
        )
      })}

      {/* The cracks: drawn outward from the point of impact, along the lines the glass will break on */}
      {/* Pixel coordinates (not a stretched 0–100 box) so the crack lines draw cleanly */}
      <svg viewBox={`0 0 ${rect.width} ${rect.height}`} className="absolute inset-0 w-full h-full overflow-visible">
        {edges.map(([x1, y1, x2, y2], i) => {
          // Draw each crack from its end nearer the impact.
          const flip = Math.hypot(x2 - ix, y2 - iy) < Math.hypot(x1 - ix, y1 - iy)
          const [ax, ay, bx, by] = flip ? [x2, y2, x1, y1] : [x1, y1, x2, y2]
          const near = Math.hypot(ax - ix, ay - iy)
          const px = (x: number) => (x / 100) * rect.width
          const py = (y: number) => (y / 100) * rect.height
          return (
            <motion.path
              key={i}
              d={`M ${px(ax)} ${py(ay)} L ${px(bx)} ${py(by)}`}
              stroke="white"
              strokeOpacity={0.85}
              strokeWidth={1.2}
              strokeLinecap="round"
              fill="none"
              initial={{ pathLength: 0, opacity: 1 }}
              animate={{ pathLength: 1, opacity: 0 }}
              transition={{
                pathLength: { delay: (near / maxDist) * CRACK, duration: 0.12, ease: "easeOut" },
                opacity: { delay: CRACK + 0.1, duration: 0.2 },
              }}
            />
          )
        })}
      </svg>

      {/* The flash of the hit itself */}
      <motion.div
        className="absolute w-40 h-40 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white/70 blur-2xl"
        style={{ left: `${ix}%`, top: `${iy}%` }}
        initial={{ opacity: 0.9, scale: 0.2 }}
        animate={{ opacity: 0, scale: 1.4 }}
        transition={{ duration: 0.4, ease: "easeOut" }}
      />
    </div>
  )
}

/** Clones the panel's current look, including what's typed in the fields, into plain HTML. */
function snapshotPanel(panel: HTMLElement, submitter: HTMLElement | null): Snapshot {
  const rect = panel.getBoundingClientRect()
  const btn = submitter?.getBoundingClientRect()
  const clone = panel.cloneNode(true) as HTMLElement
  // Carry typed values over: cloning copies attributes, not what the user typed.
  const live = panel.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input, textarea")
  clone.querySelectorAll<HTMLInputElement | HTMLTextAreaElement>("input, textarea").forEach((el, i) => {
    const src = live[i]
    if (!src) return
    if (el instanceof HTMLTextAreaElement) el.textContent = src.value
    else if (el.type === "radio" || el.type === "checkbox") el.toggleAttribute("checked", (src as HTMLInputElement).checked)
    else el.setAttribute("value", src.value)
  })
  clone.querySelectorAll("[id]").forEach((el) => el.removeAttribute("id"))
  clone.removeAttribute("id")
  clone.style.transform = "none"
  clone.style.opacity = "1"
  clone.style.position = "absolute"
  clone.style.inset = "0"
  clone.style.width = "100%"
  clone.style.height = "100%"
  clone.style.maxHeight = "none"
  clone.style.overflow = "hidden"
  return {
    html: clone.outerHTML,
    rect,
    impact: btn ? { x: btn.left + btn.width / 2, y: btn.top + btn.height / 2 } : { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 },
  }
}

// ─── Form ────────────────────────────────────────────────

function FieldError({ msg }: { msg?: string }) {
  return msg ? <p className="mt-1 text-xs text-red-600 dark:text-red-400">{msg}</p> : null
}

type FormProps = {
  topic: ContactTopic
  onClose: () => void
  /** Called just before the form submits, so the panel can be photographed for the shatter. */
  onSubmitting: (submitter: HTMLElement | null) => void
  /** Called once the message has actually been sent. */
  onSent: () => void
}

/** The actual form. Remounted (via key) each time the panel opens, so every visit starts fresh. */
function ContactForm({ topic, onClose, onSubmitting, onSent }: FormProps) {
  const [state, action, pending] = useActionState(sendContact, INITIAL)
  const [token, setToken] = useState("")
  const firstField = useRef<HTMLInputElement>(null)
  const { on: game } = useGameMode()

  useEffect(() => {
    firstField.current?.focus()
    // A server-signed timestamp: proves the form was opened here, and when.
    getContactToken()
      .then(setToken)
      .catch(() => setToken(""))
  }, [])

  useEffect(() => {
    if (state.status === "sent") onSent()
  }, [state, onSent])

  if (state.status === "sent") {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-center py-10">
        <motion.div
          className="w-14 h-14 rounded-full bg-primary/15 border border-primary flex items-center justify-center text-primary"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 300, damping: 16, delay: 0.55 }}
        >
          <Check className="w-7 h-7" strokeWidth={3} />
        </motion.div>
        <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.7 }}>
          <p className="mt-5 font-mono text-xs tracking-[0.3em] text-primary">
            {game ? "MESSAGE DELIVERED · GG" : "MESSAGE SENT"}
          </p>
          <h3 className="mt-2 text-2xl font-bold">Thanks, it&apos;s in my inbox.</h3>
          <p className="mt-2 text-sm text-muted-foreground max-w-xs mx-auto">I usually reply within a day or two.</p>
          <button
            type="button"
            onClick={onClose}
            className="mt-6 px-5 py-2 rounded-lg border border-border font-mono text-xs tracking-widest uppercase hover:border-primary hover:text-primary transition-colors"
          >
            Close
          </button>
        </motion.div>
      </div>
    )
  }

  const onSubmit = (e: FormEvent<HTMLFormElement>) => {
    onSubmitting((e.nativeEvent as SubmitEvent).submitter as HTMLElement | null)
  }

  const v = state.values
  return (
    <form action={action} onSubmit={onSubmit} className="space-y-4" noValidate>
      <input type="hidden" name="token" value={token} />
      {/* Honeypot: a hidden checkbox. Spam bots tick every box they find; browser autofill and
          password managers never touch checkboxes (they do fill hidden text fields, whatever the
          name, which would silently drop real people's messages). */}
      <div aria-hidden className="absolute -left-[9999px] w-px h-px overflow-hidden">
        <input type="checkbox" name="fax_only" value="1" tabIndex={-1} />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label htmlFor="c-name" className={label}>Name</label>
          <input
            ref={firstField}
            id="c-name"
            name="name"
            defaultValue={v?.name}
            autoComplete="name"
            maxLength={80}
            placeholder="Your name"
            aria-invalid={!!state.fieldErrors?.name}
            className={field}
          />
          <FieldError msg={state.fieldErrors?.name} />
        </div>
        <div>
          <label htmlFor="c-email" className={label}>Email</label>
          <input
            id="c-email"
            name="email"
            type="email"
            defaultValue={v?.email}
            autoComplete="email"
            maxLength={254}
            placeholder="you@example.com"
            aria-invalid={!!state.fieldErrors?.email}
            className={field}
          />
          <FieldError msg={state.fieldErrors?.email} />
        </div>
      </div>

      <div>
        <span className={label}>What&apos;s it about?</span>
        <div className="flex flex-wrap gap-2" role="radiogroup">
          {CONTACT_TOPICS.map((t) => (
            <label key={t} className="cursor-pointer">
              <input type="radio" name="topic" value={t} defaultChecked={(v?.topic ?? topic) === t} className="peer sr-only" />
              <span className="inline-block px-3 py-1.5 rounded-full border border-border text-xs text-muted-foreground transition-colors peer-checked:border-primary peer-checked:bg-primary/15 peer-checked:text-foreground peer-focus-visible:ring-2 peer-focus-visible:ring-primary/40 hover:text-foreground">
                {t}
              </span>
            </label>
          ))}
        </div>
      </div>

      <div>
        <label htmlFor="c-message" className={label}>Message</label>
        <textarea
          id="c-message"
          name="message"
          rows={5}
          defaultValue={v?.message}
          maxLength={4000}
          placeholder="What's on your mind?"
          aria-invalid={!!state.fieldErrors?.message}
          className={cn(field, "resize-y min-h-[120px]")}
        />
        <FieldError msg={state.fieldErrors?.message} />
      </div>

      <Turnstile resetKey={state.status === "idle" ? undefined : state} />

      {state.status === "error" && (
        <p role="alert" className="text-sm text-red-600 dark:text-red-400">
          {state.error}
        </p>
      )}

      <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <p className="text-xs text-muted-foreground">
          Prefer email?{" "}
          <a href={`mailto:${personalInfo.email}`} className="text-primary hover:underline">
            {personalInfo.email}
          </a>
        </p>
        <button
          type="submit"
          disabled={pending}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-foreground text-background font-mono text-xs font-bold tracking-widest uppercase hover:bg-primary hover:text-primary-foreground disabled:opacity-60 transition-colors"
        >
          {pending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
          {pending ? "Sending…" : "Send message"}
        </button>
      </div>
    </form>
  )
}

// ─── Panel ───────────────────────────────────────────────

/**
 * The contact panel. It swings open like the page of a book, and when a message is sent the
 * page shatters like glass, revealing the thank-you behind it. Open it with openContact().
 */
export default function ContactPanel() {
  const [open, setOpen] = useState(false)
  const [topic, setTopic] = useState<ContactTopic>(CONTACT_TOPICS[0])
  const [session, setSession] = useState(0)
  const [shatter, setShatter] = useState<Snapshot | null>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const pendingSnap = useRef<Snapshot | null>(null)
  const returnFocus = useRef<HTMLElement | null>(null)
  const reduced = useReducedMotion()
  const { on: game } = useGameMode()

  useEffect(() => {
    const onOpen = (e: Event) => {
      const t = (e as CustomEvent<{ topic?: ContactTopic }>).detail?.topic
      returnFocus.current = document.activeElement as HTMLElement | null
      setTopic(t ?? CONTACT_TOPICS[0])
      setSession((s) => s + 1)
      setOpen(true)
    }
    window.addEventListener("contact:open", onOpen)
    return () => window.removeEventListener("contact:open", onOpen)
  }, [])

  useEffect(() => {
    if (!open) return
    window.dispatchEvent(new Event("lenis:stop"))
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false)
    window.addEventListener("keydown", onKey)
    return () => {
      window.removeEventListener("keydown", onKey)
      window.dispatchEvent(new Event("lenis:start"))
      returnFocus.current?.focus?.()
    }
  }, [open])

  const onSubmitting = useCallback(
    (submitter: HTMLElement | null) => {
      if (reduced || !panelRef.current) return
      pendingSnap.current = snapshotPanel(panelRef.current, submitter)
    },
    [reduced]
  )

  const onSent = useCallback(() => {
    hushSignal("contact-sent")
    if (!pendingSnap.current) return
    // Hold the page at its size so the thank-you appears exactly where the glass was.
    if (panelRef.current) panelRef.current.style.minHeight = `${pendingSnap.current.rect.height}px`
    setShatter(pendingSnap.current)
    pendingSnap.current = null
    play("shatter")
  }, [])

  const clearShatter = useCallback(() => setShatter(null), [])

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            key="contact"
            className="fixed inset-0 z-[9970] flex items-end sm:items-center justify-center sm:p-6"
            style={{ perspective: 1600 }}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { delay: reduced ? 0 : 0.25, duration: 0.25 } }}
          >
            <div className="absolute inset-0 bg-background/70 backdrop-blur-md" onClick={() => setOpen(false)} />

            {/* The page: hinged on its left edge, it swings open toward you */}
            <motion.div
              ref={panelRef}
              role="dialog"
              aria-modal="true"
              aria-labelledby="contact-title"
              data-lenis-prevent
              className="surface relative flex flex-col w-full sm:max-w-xl max-h-[92vh] overflow-y-auto bg-card border border-border rounded-t-2xl sm:rounded-2xl shadow-2xl [backface-visibility:hidden]"
              style={{ transformOrigin: "left center", transformStyle: "preserve-3d" }}
              initial={reduced ? { opacity: 0 } : { rotateY: -105, opacity: 0.4 }}
              animate={reduced ? { opacity: 1 } : { rotateY: 0, opacity: 1 }}
              exit={reduced ? { opacity: 0 } : { rotateY: -105, opacity: 0, transition: { duration: 0.5, ease: [0.55, 0, 0.75, 0] } }}
              transition={reduced ? { duration: 0.2 } : { type: "spring", stiffness: 90, damping: 14, mass: 0.9 }}
            >
              {/* Shadow across the page while it turns, fading as it lies flat */}
              {!reduced && (
                <motion.div
                  className="absolute inset-0 z-20 pointer-events-none rounded-[inherit] bg-gradient-to-r from-black/50 via-black/20 to-transparent"
                  initial={{ opacity: 1 }}
                  animate={{ opacity: 0 }}
                  transition={{ duration: 0.7, ease: "easeOut" }}
                />
              )}
              {/* The spine */}
              <div className="absolute left-0 inset-y-0 w-3 pointer-events-none bg-gradient-to-r from-foreground/[0.06] to-transparent" />

              <div className="flex-1 flex flex-col px-5 sm:px-8 pt-5 pb-7">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-[10px] tracking-[0.3em] text-primary">{game ? "COMMS" : "CONTACT"}</span>
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="Close"
                    className="-mr-2 p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-foreground/5 transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
                <h2 id="contact-title" className="mt-3 text-3xl md:text-4xl font-bold tracking-tight">
                  {game ? "Open comms" : "Let's talk"}
                </h2>
                <p className="mt-1 mb-6 text-sm text-muted-foreground">
                  Goes straight to my inbox, and I&apos;ll reply to the email you leave.
                </p>
                <ContactForm
                  key={session}
                  topic={topic}
                  onClose={() => setOpen(false)}
                  onSubmitting={onSubmitting}
                  onSent={onSent}
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {shatter && <Shatter snap={shatter} onDone={clearShatter} />}
    </>
  )
}
