"use client"

import { hushSay } from "@/lib/hush/signals"

import { useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { LayoutPanelLeft, SquareTerminal } from "lucide-react"
import FollowText from "@/components/ui/follow-text"
import { useGameMode } from "@/context/game-mode"
import { sectionLabel } from "@/lib/game-labels"
import ProjectShowcase from "@/components/project-showcase"
import ProjectTerminal from "@/components/project-terminal"
import { cn } from "@/lib/utils"

type View = "showcase" | "terminal"

const VIEWS: { id: View; label: string; icon: typeof SquareTerminal }[] = [
  { id: "showcase", label: "Showcase", icon: LayoutPanelLeft },
  { id: "terminal", label: "Terminal", icon: SquareTerminal },
]

export default function Projects() {
  const { on: game } = useGameMode()
  const label = sectionLabel("projects", game)
  const [view, setView] = useState<View>("showcase")

  return (
    <section id="projects" className="relative py-20 w-full">
      <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-10 bg-[length:50px_50px]" />
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-background/40 to-transparent z-0" />

      {/* Header */}
      <div className="relative z-10 text-center mb-6 px-4">
        <motion.h2
          initial={{ opacity: 0, y: -20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-4xl md:text-6xl font-black font-mono tracking-tighter"
        >
          <FollowText
            key={label.title}
            text={label.title}
            letterClassName="text-transparent bg-clip-text bg-gradient-to-r from-foreground via-primary to-muted-foreground"
          />
        </motion.h2>
        <div className="flex items-center justify-center gap-4 mt-2">
          <div className="h-[1px] w-12 bg-primary/50" />
          <p className="text-secondary-foreground dark:text-primary font-mono text-xs tracking-[0.3em]">{label.sub}</p>
          <div className="h-[1px] w-12 bg-primary/50" />
        </div>

        {/* View switch: the new showcase, or the original terminal for the curious */}
        <div role="tablist" aria-label="Project view" className="mt-6 inline-flex rounded-full border border-border bg-card/60 p-1">
          {VIEWS.map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              role="tab"
              type="button"
              aria-selected={view === id}
              onClick={() => {
                if (id !== view) hushSay(`view:${id}`)
                setView(id)
              }}
              className={cn(
                "relative inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-mono uppercase tracking-wider transition-colors",
                view === id ? "text-background" : "text-muted-foreground hover:text-foreground"
              )}
            >
              {view === id && (
                <motion.span layoutId="project-view-pill" className="absolute inset-0 rounded-full bg-foreground" transition={{ type: "spring", stiffness: 400, damping: 32 }} />
              )}
              <Icon className="relative w-3.5 h-3.5" />
              <span className="relative">{label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="container mx-auto px-4 max-w-6xl">
        <AnimatePresence mode="wait">
          <motion.div
            key={view}
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -16 }}
            transition={{ duration: 0.3 }}
          >
            {view === "showcase" ? <ProjectShowcase /> : <div className="pt-6"><ProjectTerminal /></div>}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  )
}
