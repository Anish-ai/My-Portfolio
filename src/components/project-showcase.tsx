"use client"

import { hushSay } from "@/lib/hush/signals"

import { useEffect, useRef, useState } from "react"
import Image from "next/image"
import {
  motion,
  useInView,
  useMotionTemplate,
  useMotionValue,
  useSpring,
  useTransform,
  type Variants,
} from "framer-motion"
import { ArrowUpRight, Github, FileText, Smartphone, Apple, Lock } from "lucide-react"
import { projects } from "@/data/projects"
import type { ProjectType } from "@/types"
import { cn } from "@/lib/utils"
import { useMotionPrefs } from "@/hooks/use-motion-prefs"
import { MarginNote } from "@/components/ui/scribble"

const slugOf = (p: ProjectType) => p.title.toLowerCase().replace(/\s+/g, "-")
const pad = (n: number) => String(n).padStart(2, "0")

function hostOf(url?: string) {
  if (!url) return ""
  try {
    return new URL(url).host.replace(/^www\./, "")
  } catch {
    return url
  }
}

// ─── FRAME ───────────────────────────────────────────────
/** A project image, wrapped in a browser window for real screenshots or a plain card for designed artwork. */
function ProjectFrame({ project, sizes, priority }: { project: ProjectType; sizes: string; priority?: boolean }) {
  const isBrowser = project.frame === "browser"
  return (
    <div className="relative w-full h-full rounded-2xl overflow-hidden border border-border/60 dark:border-white/10 bg-card shadow-[0_30px_80px_-30px_rgb(0_0_0/0.45)] flex flex-col">
      {isBrowser && (
        <div className="flex items-center gap-2 px-4 h-9 shrink-0 border-b border-border/60 dark:border-white/10 bg-zinc-100 dark:bg-zinc-900">
          <span className="flex-1 max-w-[70%] inline-flex items-center gap-1.5 truncate rounded-md bg-white dark:bg-zinc-800 px-3 py-0.5 text-[11px] font-mono text-zinc-500 dark:text-zinc-400">
            <Lock className="w-3 h-3 shrink-0 opacity-70" aria-hidden />
            <span className="truncate">{hostOf(project.links.live || project.links.github)}</span>
          </span>
        </div>
      )}
      <div className="relative flex-1">
        <Image
          src={project.thumbnail}
          alt={`${project.title} preview`}
          fill
          sizes={sizes}
          priority={priority}
          className={cn("object-cover", isBrowser ? "object-top" : "object-center")}
        />
      </div>
    </div>
  )
}

// ─── STAGE (desktop, pinned) ─────────────────────────────
function ShowcaseStage({ active, onPick }: { active: number; onPick: (i: number) => void }) {
  const project = projects[active]
  const { reduced, finePointer } = useMotionPrefs()
  const tilt = finePointer && !reduced

  // Gentle 3D tilt that follows the cursor across the image.
  const mx = useMotionValue(0)
  const my = useMotionValue(0)
  const rotateY = useSpring(useTransform(mx, [-0.5, 0.5], [-7, 7]), { stiffness: 150, damping: 18 })
  const rotateX = useSpring(useTransform(my, [-0.5, 0.5], [6, -6]), { stiffness: 150, damping: 18 })
  const shineX = useTransform(mx, [-0.5, 0.5], [0, 100])
  const shineY = useTransform(my, [-0.5, 0.5], [0, 100])
  const shine = useMotionTemplate`radial-gradient(600px circle at ${shineX}% ${shineY}%, rgb(255 255 255 / 0.12), transparent 45%)`

  const onMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!tilt) return
    const r = e.currentTarget.getBoundingClientRect()
    mx.set((e.clientX - r.left) / r.width - 0.5)
    my.set((e.clientY - r.top) / r.height - 0.5)
  }
  const onLeave = () => {
    mx.set(0)
    my.set(0)
  }

  return (
    <div className="relative w-full">
      {/* Accent glow that shifts colour with the active project */}
      <motion.div
        aria-hidden
        className="absolute -inset-16 -z-10 rounded-full blur-3xl"
        animate={{ backgroundColor: project.accent }}
        transition={{ duration: 0.8 }}
        style={{ opacity: 0.22 }}
      />

      <div style={{ perspective: 1400 }} onMouseMove={onMove} onMouseLeave={onLeave}>
        <motion.div className="relative aspect-[3/2] w-full" style={tilt ? { rotateX, rotateY } : undefined}>
          {/* Every image stays mounted (and loaded) so swaps never flash blank.
              Past projects drift up and out, upcoming ones wait below: scrolling back reverses it. */}
          {projects.map((p, i) => {
            const offset = i - active
            const state = offset === 0
              ? { opacity: 1, y: 0, scale: 1, filter: "blur(0px)" }
              : reduced
                ? { opacity: 0, y: 0, scale: 1, filter: "blur(0px)" }
                : { opacity: 0, y: offset < 0 ? -60 : 60, scale: 0.94, filter: "blur(8px)" }
            return (
              <motion.div
                key={p.id}
                className="absolute inset-0"
                style={{ zIndex: offset === 0 ? 2 : 1, pointerEvents: offset === 0 ? "auto" : "none" }}
                initial={false}
                animate={state}
                transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}
                aria-hidden={offset !== 0}
              >
                <ProjectFrame project={p} sizes="(min-width: 1024px) 55vw, 100vw" priority={i < 2} />
              </motion.div>
            )
          })}
          {tilt && (
            <motion.div aria-hidden className="pointer-events-none absolute inset-0 rounded-2xl" style={{ background: shine }} />
          )}
        </motion.div>
      </div>

      {/* Counter + progress */}
      <div className="mt-6 flex items-center gap-4">
        <span className="font-mono text-sm tabular-nums text-foreground">
          {pad(active + 1)} <span className="text-muted-foreground">/ {pad(projects.length)}</span>
        </span>
        <div className="flex flex-1 gap-1.5">
          {projects.map((p, i) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onPick(i)}
              aria-label={`Go to ${p.title}`}
              data-cursor-text={p.title}
              className="group relative h-6 flex-1"
            >
              <span className="absolute inset-x-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-foreground/10 group-hover:bg-foreground/25 transition-colors" />
              <motion.span
                className="absolute left-0 top-1/2 h-[3px] -translate-y-1/2 rounded-full bg-primary"
                initial={false}
                animate={{ width: i <= active ? "100%" : "0%" }}
                transition={{ duration: 0.4 }}
              />
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}

// ─── CHAPTER (one per project) ───────────────────────────
function LinkButton({ href, icon: Icon, children, primary }: {
  href: string
  icon: typeof Github
  children: React.ReactNode
  primary?: boolean
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "group inline-flex items-center gap-2 rounded-full px-4 py-2 text-sm font-medium transition-all",
        primary
          ? "bg-foreground text-background hover:bg-primary hover:text-primary-foreground"
          : "border border-border hover:border-foreground/40 text-foreground/80 hover:text-foreground"
      )}
    >
      <Icon className="w-4 h-4" />
      {children}
      {primary && <ArrowUpRight className="w-4 h-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />}
    </a>
  )
}

function ProjectChapter({ project, index, active, onEnter }: {
  project: ProjectType
  index: number
  active: boolean
  onEnter: (i: number) => void
}) {
  const ref = useRef<HTMLDivElement>(null)
  const centred = useInView(ref, { margin: "-45% 0px -45% 0px" })
  const seen = useInView(ref, { once: true, margin: "-15% 0px" })

  useEffect(() => {
    if (centred) onEnter(index)
  }, [centred, index, onEnter])

  const { links } = project
  const item: Variants = {
    hidden: { opacity: 0, y: 24 },
    show: { opacity: 1, y: 0, transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] } },
  }

  return (
    <div
      ref={ref}
      id={`project-${slugOf(project)}`}
      className={cn(
        "lg:min-h-[85vh] flex flex-col justify-center py-12 lg:py-0 transition-opacity duration-500",
        active ? "lg:opacity-100" : "lg:opacity-30"
      )}
    >
      {/* Mobile: the image sits with its chapter */}
      <div className="lg:hidden relative aspect-[3/2] w-full mb-8">
        <div aria-hidden className="absolute -inset-6 -z-10 rounded-full blur-3xl opacity-20" style={{ backgroundColor: project.accent }} />
        <ProjectFrame project={project} sizes="100vw" />
      </div>

      <motion.div
        initial="hidden"
        animate={seen ? "show" : "hidden"}
        variants={{ show: { transition: { staggerChildren: 0.08 } } }}
        className="space-y-5"
      >
        <motion.p variants={item} className="font-mono text-xs tracking-[0.25em] text-primary uppercase">
          {pad(index + 1)} {project.date && <span className="text-muted-foreground">· {project.date}</span>}
        </motion.p>

        <motion.h3 variants={item} className="text-3xl md:text-5xl font-black tracking-tight text-foreground">
          {project.title}
        </motion.h3>

        <motion.div variants={item}>
          <div
            className="text-5xl md:text-7xl font-black tracking-tighter leading-none bg-clip-text text-transparent pb-1"
            style={{ backgroundImage: `linear-gradient(120deg, ${project.accent}, hsl(var(--primary)))` }}
          >
            {project.headline.value}
          </div>
          <p className="mt-2 text-base md:text-lg text-muted-foreground">{project.headline.label}</p>
          {project.note && (
            <MarginNote arrow="left" arrowFirst rotate={-3} delay={0.3} className="mt-2 -ml-1">
              {project.note}
            </MarginNote>
          )}
        </motion.div>

        <motion.p variants={item} className="text-base md:text-lg leading-relaxed text-foreground/80 max-w-xl">
          {project.summary}
        </motion.p>

        {project.stats && project.stats.length > 0 && (
          <motion.ul variants={item} className="flex flex-wrap gap-2">
            {project.stats.map((s) => (
              <li key={s} className="rounded-full border border-border bg-card/60 px-3 py-1 text-xs font-medium text-foreground/80">
                {s}
              </li>
            ))}
          </motion.ul>
        )}

        <motion.p variants={item} className="font-mono text-xs leading-relaxed text-muted-foreground">
          {project.skills.join("  ·  ")}
        </motion.p>

        <motion.div variants={item} className="flex flex-wrap gap-2 pt-1">
          {links.live && <LinkButton href={links.live} icon={ArrowUpRight} primary>Live demo</LinkButton>}
          {links.github && <LinkButton href={links.github} icon={Github}>Code</LinkButton>}
          {links.docs && <LinkButton href={links.docs} icon={FileText}>API docs</LinkButton>}
          {links.playstore && <LinkButton href={links.playstore} icon={Smartphone}>Play Store</LinkButton>}
          {links.appstore && <LinkButton href={links.appstore} icon={Apple}>App Store</LinkButton>}
        </motion.div>
      </motion.div>
    </div>
  )
}

// ─── SHOWCASE ────────────────────────────────────────────
/**
 * Scroll-driven project showcase: the image stays pinned on the left while each
 * project's story scrolls past on the right, swapping the image as it reaches the centre.
 */
export default function ProjectShowcase() {
  const [active, setActive] = useState(0)
  const enter = (i: number) => {
    setActive(i)
    hushSay(`project:${projects[i].id}`)
  }

  const pick = (i: number) => {
    const el = document.getElementById(`project-${slugOf(projects[i])}`)
    if (!el) return
    window.dispatchEvent(
      new CustomEvent("lenis:scrollTo", { detail: { target: el, offset: -(window.innerHeight - el.offsetHeight) / 2 } })
    )
  }

  return (
    <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-x-16">
      <div className="hidden lg:block lg:col-span-7">
        <div className="sticky top-0 h-screen flex items-center pt-16">
          <ShowcaseStage active={active} onPick={pick} />
        </div>
      </div>
      <div className="lg:col-span-5">
        {projects.map((p, i) => (
          <ProjectChapter key={p.id} project={p} index={i} active={i === active} onEnter={enter} />
        ))}
      </div>
    </div>
  )
}
