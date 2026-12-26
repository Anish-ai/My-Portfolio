"use client"

import { motion } from "framer-motion"
import FollowText from "@/components/ui/follow-text"
import { useGameMode } from "@/context/game-mode"
import { sectionLabel } from "@/lib/game-labels"
import { MarginNote, ScribbleCircle } from "@/components/ui/scribble"
import { achievements } from "@/data/achievements"
import { ExternalLink, Award, Trophy, Code2, Bitcoin, GraduationCap } from "lucide-react"

const categoryConfig: Record<string, { accent: string; icon: typeof Trophy; label: string }> = {
  cp: { accent: "text-cyan-700 border-cyan-500/40 bg-cyan-500/10 dark:text-cyan-400", icon: Code2, label: "COMPETITIVE PROGRAMMING" },
  hackathon: { accent: "text-amber-700 border-amber-500/40 bg-amber-500/10 dark:text-amber-400", icon: Trophy, label: "HACKATHON" },
  program: { accent: "text-violet-700 border-violet-500/40 bg-violet-500/10 dark:text-violet-400", icon: Bitcoin, label: "OPEN SOURCE" },
  academic: { accent: "text-emerald-700 border-emerald-500/40 bg-emerald-500/10 dark:text-emerald-400", icon: GraduationCap, label: "ACADEMIC" },
}

export default function Achievements() {
  const { on: game } = useGameMode()
  const label = sectionLabel("achievements", game)
  return (
    <section
      id="achievements"
      className="relative py-20 w-full flex flex-col items-center"
    >
      {/* Background */}
      <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-10 bg-[length:50px_50px]" />
      <div className="absolute inset-0 bg-gradient-to-b from-transparent via-background/40 to-transparent z-0" />

      {/* Header */}
      <div className="relative z-10 text-center mb-12 px-4">
        <motion.h2
          initial={{ opacity: 0, y: -20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-4xl md:text-6xl font-black font-mono tracking-tighter"
        >
          <FollowText key={label.title} text={label.title} letterClassName="text-transparent bg-clip-text bg-gradient-to-r from-foreground via-primary to-muted-foreground" />
        </motion.h2>
        <div className="flex items-center justify-center gap-4 mt-2">
          <div className="h-[1px] w-12 bg-primary/50" />
          <p className="text-secondary-foreground dark:text-primary font-mono text-xs tracking-[0.3em]">{label.sub}</p>
          <div className="h-[1px] w-12 bg-primary/50" />
        </div>
      </div>

      {/* Cards Grid */}
      <div className="relative z-10 container mx-auto px-4 max-w-5xl">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {achievements.map((item, index) => {
            const config = categoryConfig[item.category]
            const Icon = config.icon

            return (
              <motion.div
                key={item.id}
                data-hush-hover={`ach:${item.id}`}
                initial={{ opacity: 0, y: 30 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-30px" }}
                transition={{ duration: 0.5, delay: index * 0.08 }}
                whileHover={{ scale: 1.015 }}
                className="group relative surface bg-card/30 backdrop-blur-sm border border-border/30 hover:border-primary/40 rounded-lg overflow-hidden transition-all duration-300"
              >
                {/* Left accent bar */}
                <div className={`absolute left-0 top-0 bottom-0 w-[3px] ${config.accent.split(' ')[1]} transition-all group-hover:w-[4px]`} />

                {/* Corner accents */}
                <div className="absolute top-0 right-0 w-3 h-3 border-t border-r border-primary/30 rounded-tr-lg" />
                <div className="absolute bottom-0 right-0 w-3 h-3 border-b border-r border-primary/30 rounded-br-lg" />

                <div className="flex items-start gap-4 p-5 pl-6">
                  {/* Metric Block */}
                  <div className="shrink-0 flex flex-col items-center">
                    <div className={`relative w-16 h-16 md:w-20 md:h-20 rounded-lg border ${config.accent} flex items-center justify-center`}>
                      {item.note && <ScribbleCircle className="-left-2.5 -top-2.5 w-[calc(100%+1.25rem)] h-[calc(100%+1.25rem)]" delay={0.3 + index * 0.08} />}
                      <span className="text-[10px] md:text-lg font-black font-mono leading-tight text-center px-2 py-0.5 break-words whitespace-normal">
                        {item.metric}
                      </span>
                    </div>
                    <span className="text-[8px] font-mono text-muted-foreground mt-1.5 tracking-widest uppercase text-center leading-tight">
                      {item.metricLabel}
                    </span>
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0">
                    {/* Category Badge */}
                    <div className="flex items-center gap-2 mb-2">
                      <div className={`flex items-center gap-1 px-1.5 py-0.5 rounded-sm border ${config.accent}`}>
                        <Icon className="w-2.5 h-2.5" />
                        <span className="text-[8px] font-mono tracking-widest uppercase">{config.label}</span>
                      </div>
                    </div>

                    {/* Title */}
                    <h3 className="text-base font-bold text-foreground tracking-tight mb-1 group-hover:text-primary transition-colors leading-tight">
                      {item.title}
                    </h3>

                    {/* Description */}
                    <p className="text-xs text-zinc-600 dark:text-muted-foreground/70 leading-relaxed line-clamp-2">
                      {item.description}
                    </p>

                    {/* Links */}
                    {(item.link || item.certificateLink) && (
                      <div className="flex items-center gap-3 mt-3">
                        {item.link && (
                          <a
                            href={item.link}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1 text-[10px] font-mono text-primary hover:text-primary/80 transition-colors tracking-wider uppercase"
                          >
                            <ExternalLink className="w-3 h-3" />
                            {item.linkLabel || "View"}
                          </a>
                        )}
                        {item.certificateLink && (
                          <a
                            href={item.certificateLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="flex items-center gap-1 text-[10px] font-mono text-primary hover:text-primary/80 transition-colors tracking-wider uppercase"
                          >
                            <Award className="w-3 h-3" />
                            Certificate
                          </a>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {item.note && (
                  <MarginNote arrow="left" arrowFirst rotate={-5} delay={0.5 + index * 0.08} className="absolute top-3 right-4">
                    {item.note}
                  </MarginNote>
                )}

                {/* Bottom accent line */}
                <div className="h-[1px] bg-gradient-to-r from-transparent via-primary/20 to-transparent group-hover:via-primary/50 transition-all" />
              </motion.div>
            )
          })}
        </div>
      </div>
    </section>
  )
}
