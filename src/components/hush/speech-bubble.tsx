"use client"

import { motion } from "framer-motion"
import { Volume2, VolumeX } from "lucide-react"
import type { HushTip } from "@/lib/hush/tips"

export type Bubble = {
  id: string
  text: string
  kind: "tip" | "reaction" | "muted"
  tip?: HushTip
}

type Props = {
  bubble: Bubble
  game: boolean
  touch: boolean
  alignRight: boolean
  below: boolean
  size: number
  muted: boolean
  onShow: (tip: HushTip) => void
  onDismiss: (tip?: HushTip) => void
  onMute: () => void
  onHold: (held: boolean) => void
}

/** What Hush says. Sits beside it, on the side away from the screen edge. */
export default function SpeechBubble({ bubble, game, touch, alignRight, below, size, muted, onShow, onDismiss, onMute, onHold }: Props) {
  const tip = bubble.tip
  const canShow = !!tip && (!!tip.target || !!tip.action)
  const width = touch ? 214 : 252

  return (
    <motion.div
      role="status"
      aria-live="polite"
      initial={{ opacity: 0, scale: 0.6, y: below ? -6 : 6 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.7, transition: { duration: 0.15 } }}
      transition={{ type: "spring", stiffness: 420, damping: 22 }}
      className="absolute pointer-events-auto"
      style={{
        width,
        [alignRight ? "right" : "left"]: size * 0.35,
        [below ? "top" : "bottom"]: size + (game && !below ? 24 : 10),
        transformOrigin: `${alignRight ? "right" : "left"} ${below ? "top" : "bottom"}`,
      }}
      onPointerEnter={() => onHold(true)}
      onPointerLeave={() => onHold(false)}
    >
      <div
        className={
          game
            ? "relative bg-[#0f1923]/95 border border-primary/70 text-[#ece8e1] px-3.5 py-2.5 shadow-[0_0_24px_-6px_hsl(var(--primary))]"
            : "relative bg-card/95 backdrop-blur-md border border-primary/40 text-foreground rounded-2xl px-3.5 py-2.5 shadow-lg shadow-primary/10"
        }
        style={game ? { clipPath: "polygon(0 0, calc(100% - 10px) 0, 100% 10px, 100% 100%, 10px 100%, 0 calc(100% - 10px))" } : undefined}
      >
        <div className="flex items-center justify-between gap-2 mb-1">
          <span className={game ? "font-game text-sm tracking-[0.18em] text-primary leading-none" : "font-mono text-[10px] tracking-widest text-primary"}>
            {game ? "HUSH //" : "HUSH:"}
          </span>
          <button
            type="button"
            onClick={onMute}
            aria-label={muted ? "Unmute Hush" : "Mute Hush"}
            title={muted ? "Unmute Hush" : "Mute Hush"}
            className="p-0.5 -m-0.5 text-muted-foreground hover:text-primary transition-colors"
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
          </button>
        </div>

        <p className={game ? "font-game text-[17px] leading-[1.15] tracking-wide uppercase" : "text-[13px] leading-snug"}>
          {bubble.text}
        </p>

        {bubble.kind === "tip" && (
          <div className="flex items-center gap-2 mt-2">
            {canShow && (
              <button
                type="button"
                onClick={() => onShow(tip!)}
                className={
                  game
                    ? "font-game text-sm tracking-widest uppercase px-2.5 py-0.5 bg-primary text-white hover:brightness-110"
                    : "font-mono text-[11px] px-2.5 py-1 rounded-full bg-primary text-primary-foreground hover:brightness-110"
                }
              >
                {tip?.action ? "try it" : "show me"}
              </button>
            )}
            <button
              type="button"
              onClick={() => onDismiss(tip)}
              className={
                game
                  ? "font-game text-sm tracking-widest uppercase px-2 py-0.5 text-[#ece8e1]/60 hover:text-[#ece8e1]"
                  : "font-mono text-[11px] px-2 py-1 rounded-full text-muted-foreground hover:text-foreground"
              }
            >
              {canShow ? "nah" : "got it"}
            </button>
          </div>
        )}
        {bubble.kind === "muted" && (
          <button
            type="button"
            onClick={onMute}
            className="mt-2 font-mono text-[11px] px-2.5 py-1 rounded-full bg-primary text-primary-foreground"
          >
            unmute
          </button>
        )}

        {/* tail (the gaming bubble's cut corner already points at Hush) */}
        {!game && <span
          aria-hidden
          className="absolute w-3 h-3 bg-card border-primary/40"
          style={{
            [alignRight ? "right" : "left"]: 18,
            [below ? "top" : "bottom"]: -6.5,
            transform: "rotate(45deg)",
            borderStyle: "solid",
            borderWidth: below ? "1px 0 0 1px" : "0 1px 1px 0",
          }}
        />}
      </div>
    </motion.div>
  )
}
