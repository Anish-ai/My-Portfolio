"use client"

import Image from "next/image"
import { motion, useReducedMotion, type Variants } from "framer-motion"
import { Check, Gamepad2, HeartCrack, Lock, Mountain } from "lucide-react"
import FollowText from "@/components/ui/follow-text"
import { MarginNote } from "@/components/ui/scribble"
import { useGameMode } from "@/context/game-mode"
import { games, outdoors, valorant, type GameType } from "@/data/games"
import { openContact } from "@/lib/contact"
import { hushSignal } from "@/lib/hush/signals"
import { cn } from "@/lib/utils"

/** Cut-corner panel shape used across gaming mode. */
const notch = (n: number) =>
  `polygon(0 0, calc(100% - ${n}px) 0, 100% ${n}px, 100% 100%, ${n}px 100%, 0 calc(100% - ${n}px))`

const HATCH = "repeating-linear-gradient(135deg, rgba(255,255,255,0.05) 0 1px, transparent 1px 10px)"

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="border-l-2 border-primary/40 pl-3">
      <div className="font-mono text-[10px] tracking-[0.25em] text-muted-foreground">{label}</div>
      <div className="font-game text-2xl leading-tight uppercase tracking-wide">{value}</div>
    </div>
  )
}

/** A needle that can't decide between love and hate. */
function RelationshipMeter() {
  const reduced = useReducedMotion()
  return (
    <div className="mt-7">
      <div className="flex justify-between font-mono text-[10px] tracking-[0.3em]">
        <span className="text-primary">LOVE</span>
        <span className="text-muted-foreground">{valorant.relationship.toUpperCase()}</span>
        <span className="text-primary">HATE</span>
      </div>
      <div className="relative mt-2 h-2 bg-gradient-to-r from-primary via-muted to-primary">
        <motion.div
          className="absolute -top-1.5 h-5 w-1 bg-foreground shadow-[0_0_10px_hsl(var(--foreground)/0.6)]"
          style={{ left: "50%" }}
          animate={reduced ? undefined : { left: ["8%", "88%", "22%", "93%", "4%", "60%", "8%"] }}
          transition={{ duration: 7, repeat: Infinity, ease: "easeInOut" }}
        />
      </div>
    </div>
  )
}

function ValorantCard() {
  return (
    <div className="relative h-full" data-hush-hover="game:Valorant">
      <div className="relative h-full bg-card border border-border p-6 md:p-8 overflow-hidden" style={{ clipPath: notch(22) }}>
        <div className="absolute inset-0 pointer-events-none" style={{ backgroundImage: HATCH }} />
        <div className="absolute -top-24 -right-24 w-64 h-64 rounded-full bg-primary/20 blur-3xl pointer-events-none" />

        <div className="relative flex items-center justify-between">
          <span className="font-mono text-[10px] tracking-[0.35em] text-primary">MAIN GAME</span>
          <span className="inline-flex items-center gap-1.5 bg-primary text-primary-foreground font-mono text-[10px] tracking-widest px-2 py-0.5">
            <HeartCrack className="w-3 h-3" /> {valorant.relationship.toUpperCase()}
          </span>
        </div>

        <div className="relative mt-5">
          <div className="font-game text-6xl md:text-7xl leading-none uppercase tracking-wide">Valorant</div>
          <p className="mt-2 text-sm text-muted-foreground">{valorant.tagline}</p>
        </div>

        <div className="relative mt-6 grid grid-cols-2 gap-x-4 gap-y-4">
          {valorant.stats.map((s) => (
            <Stat key={s.label} label={s.label} value={s.value} />
          ))}
        </div>

        <RelationshipMeter />
      </div>
      <MarginNote className="absolute -bottom-9 left-6 hidden md:inline-flex" arrow="left" arrowFirst rotate={-3}>
        a toxic relationship, honestly
      </MarginNote>
    </div>
  )
}

function NowPlaying({ game }: { game: GameType }) {
  const reduced = useReducedMotion()
  return (
    <div
      data-hush-hover={`game:${game.title}`}
      className="relative h-full min-h-[320px] overflow-hidden border border-border text-white"
      style={{ clipPath: notch(22), background: `linear-gradient(135deg, ${game.colors[0]}, #0f1923 70%)` }}
    >
      <div className="absolute inset-y-0 right-0 w-3/5">
        <Image src={game.image} alt="" fill sizes="(min-width: 1024px) 40vw, 60vw" className="object-cover object-top" />
      </div>
      <div className="absolute inset-0" style={{ background: `linear-gradient(90deg, #0f1923 35%, ${game.colors[0]}cc 60%, transparent)` }} />
      <div className="absolute inset-0" style={{ backgroundImage: HATCH }} />
      {/* Oversized title watermark */}
      <div className="absolute -right-4 top-6 font-game text-[9rem] leading-none uppercase text-white/[0.06] whitespace-nowrap select-none">
        {game.title}
      </div>

      <div className="relative h-full p-6 md:p-8 flex flex-col">
        <div className="flex items-center gap-2 font-mono text-[10px] tracking-[0.35em]">
          <span className="relative flex h-2 w-2">
            <span className="absolute inline-flex h-full w-full rounded-full bg-[#ff4655] opacity-70 animate-ping" />
            <span className="relative inline-flex h-2 w-2 rounded-full bg-[#ff4655]" />
          </span>
          NOW PLAYING
          {/* Little equaliser, like a game running in the background */}
          <span className="ml-1 inline-flex items-end gap-[2px] h-3" aria-hidden>
            {[0, 1, 2, 3].map((i) => (
              <motion.span
                key={i}
                className="w-[3px] bg-white/70"
                animate={reduced ? { height: "60%" } : { height: ["30%", "100%", "45%", "80%", "30%"] }}
                transition={{ duration: 1.1, repeat: Infinity, delay: i * 0.15, ease: "easeInOut" }}
              />
            ))}
          </span>
        </div>

        <div className="mt-auto">
          <div className="font-mono text-xs tracking-[0.25em] text-white/60">
            {game.genre.toUpperCase()}
          </div>
          <h3 className="font-game text-6xl md:text-7xl leading-[0.85] uppercase tracking-wide mt-2">{game.title}</h3>
          <p className="mt-3 text-sm text-white/75 max-w-md">{game.note}</p>
        </div>
      </div>
    </div>
  )
}

const shelfList: Variants = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07 } },
}

const shelfItem: Variants = {
  hidden: { opacity: 0, y: 24 },
  show: { opacity: 1, y: 0, transition: { duration: 0.45, ease: [0.16, 1, 0.3, 1] } },
}

function ShelfCard({ game }: { game: GameType }) {
  const locked = game.status === "wishlist"
  return (
    <motion.div variants={shelfItem} className="group relative" data-cursor-text={locked ? "Locked" : undefined} data-hush-hover={`game:${game.title}`}>
      <div
        className="relative aspect-[3/4] overflow-hidden text-white transition-transform duration-300 group-hover:-translate-y-1.5"
        style={{ clipPath: notch(16), background: `linear-gradient(160deg, ${game.colors[0]}, ${game.colors[1]})` }}
      >
        <Image
          src={game.image}
          alt={`${game.title} cover art`}
          fill
          sizes="(min-width: 1024px) 280px, (min-width: 768px) 33vw, 50vw"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
        {/* Wishlisted games sit behind frosted glass, padlocked */}
        {locked && <div className="absolute inset-0 backdrop-grayscale backdrop-blur-[2px] bg-black/40" />}
        <div className="absolute inset-0 bg-gradient-to-t from-black via-black/80 via-45% to-transparent to-80%" />
        <div className="absolute left-0 top-0 h-full w-1 bg-[#ff4655] origin-top scale-y-0 group-hover:scale-y-100 transition-transform duration-300" />

        <div className="absolute top-3 left-3 right-3 flex justify-between font-mono text-[10px] tracking-[0.2em]">
          <span />
          <span className={cn("px-1.5 py-0.5 inline-flex items-center gap-1", locked ? "bg-[#ff4655]" : "bg-black/60")}>
            {locked && <Lock className="w-2.5 h-2.5" />}
            {locked ? "WISHLIST" : "PLAYED"}
          </span>
        </div>

        {locked && (
          <Lock className="absolute left-1/2 top-[38%] -translate-x-1/2 -translate-y-1/2 w-10 h-10 text-white/70 transition-transform duration-300 group-hover:rotate-12" />
        )}

        <div className="absolute bottom-0 left-0 right-0 p-4">
          <div className="font-mono text-[10px] tracking-[0.2em] text-white/60">{game.genre.toUpperCase()}</div>
          <h4 className="font-game text-3xl leading-[0.9] uppercase tracking-wide mt-1">{game.title}</h4>
          {game.subtitle && <div className="font-mono text-[11px] text-white/70 mt-1">{game.subtitle}</div>}
          <p className="text-xs text-white/80 mt-2 leading-snug">{game.note}</p>
        </div>
      </div>
    </motion.div>
  )
}

/** A mountain range with a dashed trek path climbing to a summit flag. */
function MountainMap() {
  const reduced = useReducedMotion()
  return (
    <svg viewBox="0 0 600 260" preserveAspectRatio="xMidYMax slice" className="w-full h-full" aria-hidden>
      {/* Contour lines */}
      {[0, 1, 2, 3].map((i) => (
        <path
          key={i}
          d={`M 0 ${200 - i * 6} C 120 ${150 - i * 20}, 200 ${170 - i * 10}, 300 ${110 - i * 18} S 480 ${150 - i * 14}, 600 ${120 - i * 10}`}
          fill="none"
          stroke="currentColor"
          strokeOpacity={0.08}
        />
      ))}
      {/* Back range */}
      <path d="M 0 260 L 0 190 L 90 120 L 150 165 L 240 70 L 330 150 L 400 95 L 470 140 L 540 85 L 600 130 L 600 260 Z" fill="hsl(var(--muted))" />
      {/* Front range with snowcaps */}
      <path d="M 0 260 L 0 215 L 120 140 L 200 200 L 310 40 L 420 190 L 500 120 L 600 190 L 600 260 Z" fill="hsl(var(--card))" stroke="hsl(var(--border))" />
      <path d="M 280 85 L 310 40 L 345 93 L 330 86 L 318 98 L 304 84 L 292 92 Z" fill="#ece8e1" />
      <path d="M 104 150 L 120 140 L 140 152 L 128 150 L 118 158 Z" fill="#ece8e1" />
      <path d="M 486 128 L 500 120 L 516 132 L 504 130 L 496 136 Z" fill="#ece8e1" />
      {/* Trek path */}
      <motion.path
        d="M 30 250 C 90 230, 120 235, 160 210 S 230 190, 250 150 S 290 90, 310 46"
        fill="none"
        stroke="hsl(var(--primary))"
        strokeWidth={2.5}
        strokeLinecap="round"
        initial={{ pathLength: reduced ? 1 : 0 }}
        whileInView={{ pathLength: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 1.6, delay: 0.2, ease: "easeInOut" }}
      />
      {/* Waypoints */}
      {[
        [30, 250],
        [160, 210],
        [250, 150],
      ].map(([x, y], i) => (
        <motion.circle
          key={i}
          cx={x}
          cy={y}
          r={5}
          fill="hsl(var(--background))"
          stroke="hsl(var(--primary))"
          strokeWidth={2}
          initial={{ scale: reduced ? 1 : 0 }}
          whileInView={{ scale: 1 }}
          viewport={{ once: true }}
          transition={{ delay: 0.3 + i * 0.5 }}
        />
      ))}
      {/* Summit flag */}
      <motion.g
        initial={{ opacity: reduced ? 1 : 0 }}
        whileInView={{ opacity: 1 }}
        viewport={{ once: true }}
        transition={{ delay: 1.8 }}
      >
        <line x1="310" y1="44" x2="310" y2="14" stroke="#ece8e1" strokeWidth={2} />
        <path d="M 310 14 L 334 21 L 310 28 Z" fill="hsl(var(--primary))" />
      </motion.g>
    </svg>
  )
}

function OutdoorsQuest() {
  return (
    <div className="relative mt-20">
      <div data-hush-hover="outdoors" className="flex items-end justify-between gap-4 border-b border-border pb-3">
        <h3 className="font-game text-3xl uppercase tracking-wide inline-flex items-center gap-2">
          <Mountain className="w-6 h-6 text-primary" /> Side quest: {outdoors.title}
        </h3>
        <span className="font-mono text-[10px] tracking-[0.3em] text-muted-foreground hidden sm:inline">NO GPU REQUIRED</span>
      </div>

      <motion.div
        className="mt-6 grid grid-cols-1 lg:grid-cols-12 gap-5"
        initial={{ opacity: 0, y: 24 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-80px" }}
        transition={{ duration: 0.5 }}
      >
        {/* Map */}
        <div className="lg:col-span-7 relative bg-card border border-border overflow-hidden text-foreground min-h-[260px]" style={{ clipPath: notch(22) }}>
          <div className="absolute inset-0" style={{ backgroundImage: HATCH }} />
          <div className="absolute top-4 left-5 z-10 font-mono text-[10px] tracking-[0.3em] text-primary">MAP · HIGH ALTITUDE</div>
          <div className="absolute top-4 right-5 z-10 font-mono text-[10px] tracking-[0.3em] text-muted-foreground">❄ BELOW ZERO</div>
          <div className="absolute inset-0 pt-10">
            <MountainMap />
          </div>
        </div>

        {/* Objectives */}
        <div className="lg:col-span-5 relative bg-card border border-border p-6 md:p-7" style={{ clipPath: notch(22) }}>
          <p className="text-sm text-muted-foreground">{outdoors.tagline}</p>
          <div className="mt-5 font-mono text-[10px] tracking-[0.3em] text-primary">OBJECTIVES</div>
          <ul className="mt-3 space-y-2.5">
            {outdoors.objectives.map((o) => (
              <li key={o.text} className="flex items-start gap-3 text-sm">
                <span
                  className={cn(
                    "mt-0.5 w-4 h-4 shrink-0 border flex items-center justify-center",
                    o.done ? "bg-primary border-primary text-primary-foreground" : "border-muted-foreground/50"
                  )}
                >
                  {o.done && <Check className="w-3 h-3" strokeWidth={3} />}
                </span>
                <span className={o.done ? "" : "text-muted-foreground"}>
                  {o.text}
                  {!o.done && <span className="ml-2 font-mono text-[10px] tracking-widest text-primary animate-pulse">IN PROGRESS</span>}
                </span>
              </li>
            ))}
          </ul>
          <div className="mt-6 grid grid-cols-2 gap-x-4 gap-y-3">
            {outdoors.stats.map((s) => (
              <div key={s.label}>
                <div className="font-mono text-[10px] tracking-[0.25em] text-muted-foreground">{s.label}</div>
                <div className="font-game text-xl leading-tight uppercase tracking-wide">{s.value}</div>
              </div>
            ))}
          </div>
        </div>
      </motion.div>
    </div>
  )
}

/** Gaming mode only: what I play, and where I go when I'm not playing or building. */
export default function GameLibrary() {
  const { on } = useGameMode()
  if (!on) return null

  const nowPlaying = games.find((g) => g.status === "playing")
  const shelf = games.filter((g) => g.status !== "playing")

  return (
    <section id="games" className="relative py-20 w-full">
      <div className="relative z-10 text-center mb-12 px-4">
        <motion.h2
          initial={{ opacity: 0, y: -20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-4xl md:text-6xl font-black font-mono tracking-tighter"
        >
          <FollowText
            text="GAME_LIBRARY"
            letterClassName="text-transparent bg-clip-text bg-gradient-to-r from-foreground via-primary to-muted-foreground"
          />
        </motion.h2>
        <div className="flex items-center justify-center gap-4 mt-2">
          <div className="h-[1px] w-12 bg-primary/50" />
          <p className="text-primary font-mono text-xs tracking-[0.3em] inline-flex items-center gap-2">
            <Gamepad2 className="w-3.5 h-3.5" /> OFF THE CLOCK
          </p>
          <div className="h-[1px] w-12 bg-primary/50" />
        </div>
      </div>

      <div className="relative z-10 container mx-auto px-4 max-w-6xl">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <motion.div
            className="lg:col-span-5"
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, margin: "-80px" }}
            transition={{ duration: 0.5 }}
          >
            <ValorantCard />
          </motion.div>
          {nowPlaying && (
            <motion.div
              className="lg:col-span-7"
              initial={{ opacity: 0, x: 30 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: "-80px" }}
              transition={{ duration: 0.5, delay: 0.1 }}
            >
              <NowPlaying game={nowPlaying} />
            </motion.div>
          )}
        </div>

        <div className="mt-16 md:mt-14 flex items-end justify-between gap-4 border-b border-border pb-3">
          <h3 className="font-game text-3xl uppercase tracking-wide">A few I&apos;ve played</h3>
          <span className="font-mono text-[10px] tracking-[0.3em] text-muted-foreground">NOT THE FULL LIST</span>
        </div>

        <motion.div
          className="mt-6 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4"
          variants={shelfList}
          initial="hidden"
          whileInView="show"
          viewport={{ once: true, margin: "-60px" }}
        >
          {shelf.map((g) => (
            <ShelfCard key={g.title} game={g} />
          ))}
          <motion.button
            type="button"
            variants={shelfItem}
            onClick={() => { openContact("Game recommendation"); hushSignal("recommend") }}
            data-hush="recommend"
            data-cursor-text="Suggest"
            className="group relative aspect-[3/4] flex flex-col items-center justify-center gap-3 border-2 border-dashed border-border hover:border-primary text-muted-foreground hover:text-primary transition-colors text-center p-4"
          >
            <span className="font-game text-6xl leading-none transition-transform duration-300 group-hover:scale-110">+</span>
            <span className="font-game text-2xl uppercase tracking-wide leading-none">Recommend me a game</span>
            <span className="font-mono text-[10px] tracking-[0.2em]">NEXT ON THE LIST?</span>
          </motion.button>
        </motion.div>

        <OutdoorsQuest />
      </div>
    </section>
  )
}
