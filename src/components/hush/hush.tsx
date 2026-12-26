"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { useTheme } from "next-themes"
import { useGameMode } from "@/context/game-mode"
import { useMotionPrefs } from "@/hooks/use-motion-prefs"
import { isIntroDone } from "@/components/intro-greeting"
import { toggleFlashlight } from "@/components/flashlight"
import { onHushSignal, type HushSignal } from "@/lib/hush/signals"
import { HOVER_LINES, POKES, REACTIONS, type HushTip } from "@/lib/hush/tips"
import { greeting, lineFor, linkKey, resolveKey } from "@/lib/hush/lines"
import {
  FIRST_TIP_MS,
  HushMemory,
  MAX_TIPS_PER_VISIT,
  REACTION_SHOW_MS,
  TIP_GAP_MS,
  TIP_SHOW_MS,
  findTarget,
  isMuted,
  saveCorner,
  savedCorner,
  setMuted,
  type Corner,
} from "@/lib/hush/engine"
import BlobBody, { type Accessory, type BlobHandle, type HushMood } from "./blob-body"
import SpeechBubble, { type Bubble } from "./speech-bubble"
import Spotlight from "./spotlight"

const SECTIONS = ["hero", "achievements", "experience", "projects", "skills", "games", "footer"]
const FOLLOW_REACH = 70 // how far Hush strays from home toward the cursor
const IDLE_MS = 30000
const CHAT_GAP_MS = 4500 // quiet time between unprompted one-liners
const INTERACTIVE = 'a, button, [role="button"], input, textarea, select, label, [data-hush]'

type Vec = { x: number; y: number }

export default function Hush() {
  const { on: game, phase } = useGameMode()
  const { resolvedTheme } = useTheme()
  const { reduced, finePointer, ready: prefsReady } = useMotionPrefs()
  const touch = prefsReady && !finePointer
  const light = resolvedTheme === "light"

  const size = touch ? 62 : 84
  const margin = touch ? 14 : 22

  const [mounted, setMounted] = useState(false) // theme and mode are only known in the browser
  const [awake, setAwake] = useState(false) // appears once the intro has finished
  const [mood, setMood] = useState<HushMood>("idle")
  const [bubble, setBubble] = useState<Bubble | null>(null)
  const [muted, setMutedState] = useState(false)
  const [corner, setCorner] = useState<Corner>("br")
  const [spot, setSpot] = useState<HTMLElement | null>(null)
  const [flashlight, setFlashlight] = useState(false)
  const [panelOpen, setPanelOpen] = useState(false)

  const rootRef = useRef<HTMLDivElement>(null)
  const bodyRef = useRef<BlobHandle>(null)
  const memory = useRef<HushMemory | null>(null)
  const bubbleRef = useRef<Bubble | null>(null)
  bubbleRef.current = bubble

  // Live state the animation loop reads without re-rendering.
  const live = useRef({
    pos: { x: -200, y: -200 } as Vec,
    vel: { x: 0, y: 0 } as Vec,
    cursor: null as (Vec & { t: number; speed: number }) | null,
    lean: null as Vec | null,
    drag: null as (Vec & { start: Vec; moved: boolean; last: Vec & { t: number }; v: Vec }) | null,
    scrollV: 0,
    lastScrollY: 0,
    lastActive: 0,
    sleeping: false,
    moodUntil: 0,
    moodOverride: null as HushMood | null,
    pokes: 0,
    lastPoke: 0,
    dodges: 0,
    section: "hero",
    shownCount: 0,
    nextTipAt: 0,
    hoverSaid: new Set<string>(),
    bubbleHeld: false,
    blinkAt: 0,
    landed: true,
    clicks: [] as number[],
    themeFlips: [] as number[],
    reachedBottom: false,
    pendingSection: null as string | null,
    pendingProject: null as string | null,
    currentProject: null as string | null,
  })

  const say = useCallback((b: Bubble | null, ms?: number) => {
    setBubble(b)
    if (b && ms) {
      const id = b.id
      window.setTimeout(() => {
        setBubble((cur) => (cur && cur.id === id && !live.current.bubbleHeld ? null : cur))
      }, ms)
    }
  }, [])

  const flash = useCallback((m: HushMood, ms: number) => {
    live.current.moodOverride = m
    live.current.moodUntil = performance.now() + ms
  }, [])

  const gameRef = useRef(game)
  gameRef.current = game
  const chatCounts = useRef(new Map<string, number>())
  const chatSaid = useRef(new Set<string>())
  const lastChat = useRef(0)

  /**
   * Say a one-liner from the script. `direct` lines answer something the
   * visitor just did (a click), so they always speak up; the rest wait for
   * a quiet moment and never talk over a tip.
   */
  const chat = useCallback(
    (key: string, opts: { direct?: boolean; name?: string; mood?: HushMood } = {}) => {
      const L = live.current
      if (isMuted() || !memory.current) return false
      const now = performance.now()
      const cur = bubbleRef.current
      if (cur?.kind === "tip" && (L.bubbleHeld || !opts.direct)) return false
      if (!opts.direct && (cur || now - lastChat.current < CHAT_GAP_MS)) return false
      const entry = resolveKey(key)
      if (!entry) return false
      // A catch-all ("skill:*") speaks once per thing, but cycles its lines.
      if (entry !== key && chatSaid.current.has(key)) return false
      const n = chatCounts.current.get(entry) ?? 0
      const text = lineFor(entry, gameRef.current, n, opts.name)
      if (!text) return false
      chatCounts.current.set(entry, n + 1)
      chatSaid.current.add(key)
      lastChat.current = now
      L.nextTipAt = Math.max(L.nextTipAt, now + 5000)
      flash(opts.mood ?? "smug", 1100)
      bodyRef.current?.impulse(-Math.PI / 2, 45)
      say({ id: `chat-${key}-${now}`, text, kind: "reaction" }, Math.max(REACTION_SHOW_MS, 1400 + text.length * 45))
      return true
    },
    [flash, say],
  )

  /* ---- start up ---------------------------------------------------------- */
  useEffect(() => {
    setMounted(true)
    memory.current = new HushMemory()
    setMutedState(isMuted())
    setCorner(savedCorner())
    const wake = () => {
      live.current.nextTipAt = performance.now() + FIRST_TIP_MS
      live.current.lastActive = performance.now()
      setAwake(true)
      // Say hi once it has popped up, depending on the visitor's time of day.
      window.setTimeout(() => {
        if (isMuted()) return
        const text = greeting(new Date().getHours(), gameRef.current)
        flash("happy", 1200)
        say({ id: `hello-${Date.now()}`, text, kind: "reaction" }, 3600)
      }, 1300)
    }
    if (isIntroDone()) wake()
    else window.addEventListener("intro:done", wake, { once: true })
    return () => window.removeEventListener("intro:done", wake)
  }, [flash, say])

  /* ---- what the rest of the site tells us -------------------------------- */
  useEffect(() => {
    const off = onHushSignal((s: HushSignal) => {
      const mem = memory.current
      if (!mem) return
      const first = !mem.did(s)
      mem.record(s)
      if (s === "contact-open") setPanelOpen(true)
      if (s === "kill-feed") {
        flash("happy", 900)
        bodyRef.current?.impulse(Math.PI / 2, 60)
        chat("ambient:kill-feed")
        return
      }
      if (s === "theme-light" || s === "theme-dark") {
        const L = live.current
        const now = performance.now()
        L.themeFlips = L.themeFlips.filter((t) => now - t < 10000).concat(now)
        if (L.themeFlips.length >= 4 && chat("ambient:theme-spam", { direct: true, mood: "annoyed" })) return
      }
      if (s === "game-on" || s === "game-off") {
        // A new mode is a good moment for a tip about it.
        live.current.nextTipAt = Math.min(live.current.nextTipAt, performance.now() + 3500)
      }
      if (s === "game-on") flash("happy", 2200)
      if (s === "contact-sent") {
        flash("happy", 3000)
        bodyRef.current?.impulse(Math.PI / 2, 120)
      }
      const line = REACTIONS[s]
      // Each reaction once per visit (gauge drags etc. fire a lot).
      if (!line || isMuted()) return
      const key = `react:${s}`
      if (live.current.hoverSaid.has(key) && s !== "contact-sent") return
      live.current.hoverSaid.add(key)
      // A reaction replaces a tip only if it answers that tip.
      setBubble((cur) => {
        if (cur?.tip && !cur.tip.doneOn?.includes(s) && !first) return cur
        return { id: `${key}-${Date.now()}`, text: line, kind: "reaction" }
      })
      const id = Date.now()
      window.setTimeout(() => setBubble((cur) => (cur && cur.kind === "reaction" && Date.now() - id >= REACTION_SHOW_MS - 50 ? null : cur)), REACTION_SHOW_MS)
    })
    // Components asking for a comment (cards opened, projects scrolled to...).
    const onSay = (e: Event) => {
      const { key, name } = (e as CustomEvent<{ key: string; name?: string }>).detail
      // Scrolling past projects is ambient; opening or picking something is direct.
      const ambient = key.startsWith("project:")
      if (ambient) live.current.currentProject = key
      if (!chat(key, { direct: !ambient, name }) && ambient) live.current.pendingProject = key
    }
    window.addEventListener("hush:say", onSay)
    const onContactOpen = () => setPanelOpen(true)
    const onFlash = (e: Event) => setFlashlight(!!(e as CustomEvent<boolean>).detail)
    window.addEventListener("contact:open", onContactOpen)
    window.addEventListener("flashlight:state", onFlash)
    return () => {
      off()
      window.removeEventListener("hush:say", onSay)
      window.removeEventListener("contact:open", onContactOpen)
      window.removeEventListener("flashlight:state", onFlash)
    }
  }, [flash, chat])

  // The contact panel has no close event; watch for its dialog leaving the page.
  useEffect(() => {
    if (!panelOpen) return
    const t = window.setInterval(() => {
      if (!document.querySelector('[role="dialog"][aria-modal="true"]')) setPanelOpen(false)
    }, 500)
    return () => window.clearInterval(t)
  }, [panelOpen])

  /* ---- which section is on screen --------------------------------------- */
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue
          const id = e.target.id
          if (live.current.section !== id) {
            live.current.section = id
            // First visit to each section this visit: a one-liner about it.
            // If Hush is mid-sentence, it says it as soon as it's free.
            if (id !== "hero" && !chat(`section:${id}`)) live.current.pendingSection = id
          }
        }
      },
      { rootMargin: "-45% 0px -45% 0px" },
    )
    const t = window.setTimeout(() => {
      SECTIONS.forEach((id) => {
        const el = document.getElementById(id)
        if (el) io.observe(el)
      })
    }, 500)
    return () => {
      window.clearTimeout(t)
      io.disconnect()
    }
  }, [game, chat])

  /* ---- the tip scheduler ------------------------------------------------- */
  const blocked = panelOpen || phase !== null || !awake
  useEffect(() => {
    if (muted || blocked) return
    const t = window.setInterval(() => {
      const L = live.current
      const mem = memory.current
      if (!mem || L.sleeping || L.drag || bubbleRef.current) return
      // A section line that had to wait goes first, if we're still there.
      if (L.pendingSection) {
        const key = `section:${L.pendingSection}`
        if (L.pendingSection !== L.section || chatSaid.current.has(key)) L.pendingSection = null
        else if (chat(key)) {
          L.pendingSection = null
          return
        }
      }
      // Same for the project being looked at, if it's still the one on screen.
      if (L.pendingProject) {
        const key = L.pendingProject
        if (key !== L.currentProject || L.section !== "projects" || chatSaid.current.has(key)) L.pendingProject = null
        else if (chat(key)) {
          L.pendingProject = null
          return
        }
      }
      const now = performance.now()
      if (now < L.nextTipAt || L.shownCount >= MAX_TIPS_PER_VISIT) return
      const tip = mem.next({ game, light, touch, section: L.section })
      if (!tip) return
      mem.shown.add(tip.id)
      if (!tip.doneOn) mem.retire(tip.id) // pure info tips are said once, ever
      L.shownCount++
      L.nextTipAt = now + TIP_GAP_MS
      flash("curious", 1400)
      const b: Bubble = { id: `tip-${tip.id}-${now}`, text: (touch && tip.touchText) || tip.text, kind: "tip", tip }
      setBubble(b)
      window.setTimeout(() => {
        setBubble((c) => (c && c.id === b.id && !L.bubbleHeld ? null : c))
      }, TIP_SHOW_MS)
    }, 1000)
    return () => window.clearInterval(t)
  }, [muted, blocked, game, light, touch, flash, chat])

  // Mode change: drop whatever was being said about the old mode.
  useEffect(() => {
    setBubble((cur) => (cur?.kind === "tip" ? null : cur))
  }, [game])

  /* ---- input ------------------------------------------------------------- */
  useEffect(() => {
    const L = live.current
    const active = () => {
      L.lastActive = performance.now()
      if (L.sleeping) {
        L.sleeping = false
        flash("shocked", 700)
        if (!L.hoverSaid.has("woke") && !isMuted()) {
          L.hoverSaid.add("woke")
          say({ id: `woke-${Date.now()}`, text: "i wasn't sleeping. i was buffering.", kind: "reaction" }, REACTION_SHOW_MS)
        }
      }
    }
    const onMove = (e: PointerEvent) => {
      active()
      if (e.pointerType !== "mouse") return
      const now = performance.now()
      const prev = L.cursor
      let speed = 0
      if (prev) {
        const dt = Math.max(1, now - prev.t)
        speed = Math.hypot(e.clientX - prev.x, e.clientY - prev.y) / dt
      }
      L.cursor = { x: e.clientX, y: e.clientY, t: now, speed: prev ? prev.speed * 0.6 + speed * 0.4 : 0 }
    }
    const onOver = (e: PointerEvent) => {
      const target = e.target as HTMLElement | null
      const hoverEl = target?.closest?.("[data-hush-hover]") as HTMLElement | null
      if (hoverEl && e.pointerType === "mouse") chat(hoverEl.dataset.hushHover!)
      const el = target?.closest?.(INTERACTIVE) as HTMLElement | null
      if (!el || rootRef.current?.contains(el)) {
        L.lean = null
        return
      }
      const r = el.getBoundingClientRect()
      L.lean = { x: r.left + r.width / 2, y: r.top + r.height / 2 }
      const key = el.dataset.hush
      if (!key || isMuted()) return
      const line = HOVER_LINES[key]?.[game ? "game" : "normal"]
      if (!line || L.hoverSaid.has(`hover:${key}`)) return
      L.hoverSaid.add(`hover:${key}`)
      setBubble((cur) => cur ?? { id: `hover-${key}-${Date.now()}`, text: line, kind: "reaction" })
      const id = `hover-${key}`
      window.setTimeout(() => setBubble((cur) => (cur && cur.id.startsWith(id) && !L.bubbleHeld ? null : cur)), 2600)
    }
    const onOut = (e: PointerEvent) => {
      if (!(e.relatedTarget as HTMLElement | null)?.closest?.(INTERACTIVE)) L.lean = null
    }
    const onClick = (e: MouseEvent) => {
      const t = e.target as HTMLElement | null
      if (!t || rootRef.current?.contains(t)) return
      const sayEl = t.closest?.("[data-hush-say]") as HTMLElement | null
      if (sayEl) {
        chat(sayEl.dataset.hushSay!, { direct: true, mood: "happy" })
        return
      }
      const a = t.closest?.("a[href]") as HTMLAnchorElement | null
      const key = a && linkKey(a.getAttribute("href") || "")
      if (key) chat(key, { direct: true })
    }
    const onDown = (e: PointerEvent) => {
      active()
      if (rootRef.current?.contains(e.target as Node)) return
      // Rage clicking.
      const now = performance.now()
      L.clicks = L.clicks.filter((c) => now - c < 1500).concat(now)
      if (L.clicks.length >= 6) {
        L.clicks = []
        chat("ambient:rage-click", { direct: true, mood: "annoyed" })
      }
      // A click near Hush makes it jiggle.
      const d = Math.hypot(e.clientX - L.pos.x, e.clientY - L.pos.y)
      if (d < 160) bodyRef.current?.impulse(Math.atan2(e.clientY - L.pos.y, e.clientX - L.pos.x), 50 * (1 - d / 160) + 15)
    }
    const onScroll = () => {
      active()
      const y = window.scrollY
      L.scrollV = L.scrollV * 0.5 + (y - L.lastScrollY) * 0.5
      L.lastScrollY = y
      if (Math.abs(L.scrollV) > 180) chat("ambient:fast-scroll", { mood: "windy" })
      const bottom = y + window.innerHeight >= document.documentElement.scrollHeight - 8
      if (bottom && !L.reachedBottom) {
        L.reachedBottom = true
        window.setTimeout(() => chat("ambient:bottom", { mood: "happy" }), 600)
      }
      if (L.reachedBottom && y < 60) chat("ambient:top")
    }
    let hiddenAt = 0
    const onVisibility = () => {
      if (document.hidden) hiddenAt = performance.now()
      else if (hiddenAt && performance.now() - hiddenAt > 4000) window.setTimeout(() => chat("ambient:return", { direct: true, mood: "shocked" }), 400)
    }
    const onCopy = () => chat("ambient:copy", { direct: true })
    const onContext = () => chat("ambient:right-click", { direct: true })
    const onLeaveWindow = (e: PointerEvent) => {
      if (!e.relatedTarget && e.clientY <= 4) chat("ambient:leave-window", { mood: "shocked" })
    }
    let resizeT = 0
    const onResize = () => {
      window.clearTimeout(resizeT)
      resizeT = window.setTimeout(() => chat("ambient:resize", { mood: "annoyed" }), 350)
    }
    L.lastScrollY = window.scrollY
    window.addEventListener("pointermove", onMove, { passive: true })
    window.addEventListener("pointerover", onOver, { passive: true })
    window.addEventListener("pointerout", onOut, { passive: true })
    window.addEventListener("pointerdown", onDown, { passive: true })
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("keydown", active)
    window.addEventListener("click", onClick, true)
    document.addEventListener("visibilitychange", onVisibility)
    document.addEventListener("copy", onCopy)
    window.addEventListener("contextmenu", onContext)
    document.addEventListener("pointerout", onLeaveWindow)
    window.addEventListener("resize", onResize)
    return () => {
      window.removeEventListener("click", onClick, true)
      document.removeEventListener("visibilitychange", onVisibility)
      document.removeEventListener("copy", onCopy)
      window.removeEventListener("contextmenu", onContext)
      document.removeEventListener("pointerout", onLeaveWindow)
      window.removeEventListener("resize", onResize)
      window.clearTimeout(resizeT)
      window.removeEventListener("pointermove", onMove)
      window.removeEventListener("pointerover", onOver)
      window.removeEventListener("pointerout", onOut)
      window.removeEventListener("pointerdown", onDown)
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("keydown", active)
    }
  }, [game, flash, say, chat])

  /* ---- poking and dragging Hush ----------------------------------------- */
  const poke = useCallback(() => {
    const L = live.current
    const now = performance.now()
    if (now - L.lastPoke > 6000) L.pokes = 0
    L.lastPoke = now
    L.pokes++
    bodyRef.current?.impulse(-Math.PI / 2, 140)
    const n = L.pokes
    if (n >= 10) {
      flash("dead", 2600)
      L.pokes = 0
      window.setTimeout(() => {
        bodyRef.current?.impulse(Math.PI / 2, 160)
        flash("smug", 1500)
        if (!isMuted()) say({ id: `respawn-${Date.now()}`, text: game ? "respawned. run it back?" : "i'm back. miss me?", kind: "reaction" }, REACTION_SHOW_MS)
      }, 2600)
    } else if (n >= 6) flash("dizzy", 1800)
    else if (n >= 3) flash("annoyed", 1200)
    else flash("happy", 600)
    const line = POKES[n]
    if (line) {
      if (isMuted()) {
        if (n === 1) say({ id: `muted-${now}`, text: "i'm on mute.", kind: "muted" }, 4000)
      } else say({ id: `poke-${n}-${now}`, text: line, kind: "reaction" }, REACTION_SHOW_MS)
    }
  }, [flash, game, say])

  const onBodyDown = (e: React.PointerEvent) => {
    if (e.button !== 0) return
    e.stopPropagation()
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
    const L = live.current
    const p = { x: e.clientX, y: e.clientY }
    L.drag = { ...L.pos, start: p, moved: false, last: { ...p, t: performance.now() }, v: { x: 0, y: 0 } }
  }
  const onBodyMove = (e: React.PointerEvent) => {
    const d = live.current.drag
    if (!d) return
    if (!d.moved && Math.hypot(e.clientX - d.start.x, e.clientY - d.start.y) < 6) return
    if (!d.moved) {
      d.moved = true
      flash("shocked", 400)
    }
    const now = performance.now()
    const dt = Math.max(1, now - d.last.t)
    d.v = { x: ((e.clientX - d.last.x) / dt) * 16, y: ((e.clientY - d.last.y) / dt) * 16 }
    d.last = { x: e.clientX, y: e.clientY, t: now }
    d.x = e.clientX
    d.y = e.clientY
  }
  const onBodyUp = () => {
    const L = live.current
    const d = L.drag
    L.drag = null
    if (!d) return
    if (!d.moved) return poke()
    // Fling: land in the corner it's heading for.
    const W = window.innerWidth
    const H = window.innerHeight
    const fx = d.x + d.v.x * 12
    const fy = d.y + d.v.y * 12
    const c: Corner = `${fy < H / 2 ? "t" : "b"}${fx < W / 2 ? "l" : "r"}` as Corner
    L.vel = { x: d.v.x, y: d.v.y }
    setCorner(c)
    saveCorner(c)
    flash("happy", 900)
  }

  /* ---- the animation loop ------------------------------------------------ */
  const cornerRef = useRef(corner)
  cornerRef.current = corner
  const moodRef = useRef(mood)
  moodRef.current = mood
  const flashlightRef = useRef(flashlight)
  flashlightRef.current = flashlight

  useEffect(() => {
    if (!awake) return
    const L = live.current
    let raf = 0
    let last = performance.now()

    const home = (): Vec => {
      const W = window.innerWidth
      const H = window.innerHeight
      const c = cornerRef.current
      const half = size / 2
      // Desktop: top corners sit under the navbar, the right side clears the scroll gauge.
      const top = touch ? 90 : 120
      const x = c.endsWith("l") ? margin + half + (touch ? 0 : 6) : W - margin - half - (touch ? 0 : 6)
      let y = c.startsWith("t") ? top + half : H - margin - half - (touch ? 8 : 0)
      // Keep clear of the hero's coordinates panel while the hero is on screen.
      if (!touch && c === "br" && L.section === "hero" && window.scrollY < H * 0.6) y -= 205
      // At the very bottom, step up off the footer's last line.
      if (c.startsWith("b") && window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 60) y -= touch ? 30 : 44
      return { x, y }
    }

    const start = home()
    L.pos = { x: start.x, y: start.y + 140 } // pop up from below the edge
    L.vel = { x: 0, y: -18 }

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const t = now / 1000
      const h = home()

      let target: Vec = h
      const cur = L.cursor
      if (L.drag) {
        target = { x: L.drag.x, y: L.drag.y }
      } else if (!touch && !reduced && cur) {
        // Follow a little: lean toward the cursor, but stay near home.
        const dx = cur.x - h.x
        const dy = cur.y - h.y
        const dist = Math.hypot(dx, dy) || 1
        const reach = Math.min(FOLLOW_REACH, dist * 0.12)
        target = { x: h.x + (dx / dist) * reach, y: h.y + (dy / dist) * reach }
        // Hovering a button: lean a bit more toward it.
        if (L.lean) {
          const lx = L.lean.x - h.x
          const ly = L.lean.y - h.y
          const ld = Math.hypot(lx, ly) || 1
          target.x += (lx / ld) * 12
          target.y += (ly / ld) * 12
        }
        // Rushing at Hush: it dodges.
        const near = Math.hypot(cur.x - L.pos.x, cur.y - L.pos.y)
        if (near < size * 0.75 && cur.speed > 1.1 && now - cur.t < 120) {
          const ax = L.pos.x - cur.x
          const ay = L.pos.y - cur.y
          const ad = Math.hypot(ax, ay) || 1
          L.vel.x += (ax / ad) * 26
          L.vel.y += (ay / ad) * 26 - 8
          cur.speed = 0
          bodyRef.current?.impulse(Math.atan2(-ay, -ax), 90)
          flash("shocked", 650)
          L.dodges++
          if (L.dodges === 1 && !isMuted()) say({ id: `dodge-${now}`, text: "too slow 😏", kind: "reaction" }, 2200)
        }
      } else if (touch || reduced) {
        target = { x: h.x, y: h.y + Math.sin(t * 1.6) * (reduced ? 0 : 3) }
      }

      // Jelly spring toward the target.
      const k = L.drag ? 0.35 : 0.075
      const damp = L.drag ? 0.6 : 0.84
      const step = dt * 60
      L.vel.x = (L.vel.x + (target.x - L.pos.x) * k * step) * Math.pow(damp, step)
      L.vel.y = (L.vel.y + (target.y - L.pos.y) * k * step) * Math.pow(damp, step)
      L.pos.x += L.vel.x * step
      L.pos.y += L.vel.y * step

      // Bounce off the screen edges when flung.
      const W = window.innerWidth
      const H = window.innerHeight
      const half = size / 2
      if (L.pos.x < half) { L.pos.x = half; L.vel.x = Math.abs(L.vel.x) * 0.6; bodyRef.current?.impulse(Math.PI, 80) }
      if (L.pos.x > W - half) { L.pos.x = W - half; L.vel.x = -Math.abs(L.vel.x) * 0.6; bodyRef.current?.impulse(0, 80) }
      if (L.pos.y < half) { L.pos.y = half; L.vel.y = Math.abs(L.vel.y) * 0.6; bodyRef.current?.impulse(-Math.PI / 2, 80) }
      if (L.pos.y > H - half) { L.pos.y = H - half; L.vel.y = -Math.abs(L.vel.y) * 0.6; bodyRef.current?.impulse(Math.PI / 2, 80) }

      // Squash and stretch from motion; fast scrolling flattens it.
      const speed = Math.hypot(L.vel.x, L.vel.y)
      const stretch = reduced ? 0 : Math.min(0.28, speed * 0.018)
      const ux = speed > 0.01 ? L.vel.x / speed : 0
      const uy = speed > 0.01 ? L.vel.y / speed : 1
      L.scrollV *= 0.9
      const wind = reduced ? 0 : Math.min(0.22, Math.abs(L.scrollV) * 0.006)

      // Mood: temporary flashes win, then sleep, the dark, the wind, curiosity.
      L.sleeping = !L.drag && now - L.lastActive > IDLE_MS
      let m: HushMood = "idle"
      if (L.moodOverride && now < L.moodUntil) m = L.moodOverride
      else if (L.drag?.moved) m = "shocked"
      else if (L.sleeping) m = "sleepy"
      else if (flashlightRef.current) m = "scared"
      else if (wind > 0.08) m = "windy"
      else if (L.lean) m = "curious"
      if (m !== moodRef.current) {
        moodRef.current = m
        setMood(m)
      }

      // Eyes follow the cursor (or whatever is being hovered).
      let lookX = 0
      let lookY = 0
      const look = L.lean ?? (cur ? { x: cur.x, y: cur.y } : null)
      if (look && m !== "sleepy" && m !== "dead") {
        const lx = look.x - L.pos.x
        const ly = look.y - L.pos.y
        const ld = Math.hypot(lx, ly) || 1
        const pull = Math.min(1, ld / 160)
        lookX = (lx / ld) * pull
        lookY = (ly / ld) * pull
      } else if (touch) {
        lookX = Math.sin(t * 0.7) * 0.4
        lookY = 0.2
      }

      // Blink every few seconds, on a fixed rhythm.
      if (!L.blinkAt || now > L.blinkAt + 4200) L.blinkAt = now
      const bt = now - L.blinkAt
      const blink = bt < 140 ? Math.sin((bt / 140) * Math.PI) : 0

      const shiver = m === "scared" && !reduced ? Math.sin(t * 60) * 0.6 : 0
      bodyRef.current?.frame({ t, stretch, ux, uy, squash: wind + (m === "sleepy" ? 0.06 : 0), lookX, lookY, blink })

      const el = rootRef.current
      if (el) el.style.transform = `translate3d(${(L.pos.x - half + shiver).toFixed(1)}px, ${(L.pos.y - half).toFixed(1)}px, 0)`

      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [awake, size, margin, touch, reduced, flash, say])

  /* ---- "Show me" --------------------------------------------------------- */
  const showMe = useCallback((tip: HushTip) => {
    setBubble(null)
    live.current.bubbleHeld = false
    if (tip.action === "flashlight") {
      toggleFlashlight()
      return
    }
    if (!tip.target) return
    const el = findTarget(tip.target)
    if (!el) return
    const r = el.getBoundingClientRect()
    if (r.bottom < 0 || r.top > window.innerHeight) {
      window.dispatchEvent(new CustomEvent("lenis:scrollTo", { detail: { target: el, offset: -window.innerHeight / 3 } }))
    }
    flash("happy", 1200)
    setSpot(el)
  }, [flash])

  const dismiss = useCallback((tip?: HushTip) => {
    if (tip) memory.current?.retire(tip.id)
    live.current.bubbleHeld = false
    setBubble(null)
  }, [])

  const toggleMute = useCallback(() => {
    const next = !isMuted()
    setMuted(next)
    setMutedState(next)
    live.current.bubbleHeld = false
    if (next) setBubble({ id: `muted-${Date.now()}`, text: "fine. i'll be quiet. poke me if you miss me.", kind: "reaction" })
    else setBubble({ id: `unmuted-${Date.now()}`, text: "i'm back, baby.", kind: "reaction" })
    window.setTimeout(() => setBubble(null), 2600)
  }, [])

  // Hide while the phone's contact sheet covers the bottom of the screen.
  const hidden = !awake || (touch && panelOpen)
  const accessory: Accessory = game ? "headset" : light ? "shades" : "cap"
  const right = corner.endsWith("r")
  const below = corner.startsWith("t")

  if (!mounted) return null

  return (
    <>
      <div
        ref={rootRef}
        className="fixed left-0 top-0 z-[9985] pointer-events-none"
        style={{ width: size, height: size, transform: "translate3d(-200px,-200px,0)", opacity: hidden ? 0 : 1, transition: "opacity .3s" }}
      >
        <AnimatePresence mode="wait">
          {bubble && !hidden && (
            <SpeechBubble
              key={bubble.id}
              bubble={bubble}
              game={game}
              touch={touch}
              alignRight={right}
              below={below}
              size={size}
              muted={muted}
              onShow={showMe}
              onDismiss={dismiss}
              onMute={toggleMute}
              onHold={(h) => (live.current.bubbleHeld = h)}
            />
          )}
        </AnimatePresence>

        {game && !hidden && (
          <div className="absolute -top-5 left-1/2 -translate-x-1/2 font-game text-[11px] leading-none tracking-[0.2em] text-primary whitespace-nowrap pointer-events-none">
            {mood === "dead" ? "RESPAWNING…" : "HUSH"}
          </div>
        )}
        {mood === "sleepy" && (
          <motion.div
            className="absolute -top-3 right-0 font-mono text-xs text-primary pointer-events-none"
            animate={{ y: [0, -10, 0], opacity: [0.3, 1, 0.3] }}
            transition={{ duration: 2.4, repeat: Infinity }}
          >
            z<span className="text-[9px]">z</span>
          </motion.div>
        )}

        <button
          type="button"
          aria-label="Hush, the site's mascot. Poke it."
          data-cursor-text="Poke"
          className="relative block w-full h-full pointer-events-auto [-webkit-tap-highlight-color:transparent] cursor-grab active:cursor-grabbing touch-none select-none text-primary outline-none focus-visible:ring-2 focus-visible:ring-primary rounded-full"
          onPointerEnter={(e) => e.pointerType === "mouse" && chat("ambient:hover-hush", { mood: "smug" })}
          onPointerDown={onBodyDown}
          onPointerMove={onBodyMove}
          onPointerUp={onBodyUp}
          onPointerCancel={() => (live.current.drag = null)}
          onKeyDown={(e) => {
            if (e.key === "Enter" || e.key === " ") {
              e.preventDefault()
              poke()
            }
          }}
        >
          <BlobBody ref={bodyRef} size={size} mood={mood} accessory={accessory} />
        </button>
      </div>

      <Spotlight target={spot} onDone={() => setSpot(null)} game={game} />
    </>
  )
}
