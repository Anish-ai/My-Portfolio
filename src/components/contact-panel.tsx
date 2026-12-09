"use client"

import { useActionState, useEffect, useRef, useState } from "react"
import { AnimatePresence, motion } from "framer-motion"
import { Check, Loader2, Send, X } from "lucide-react"
import { getContactToken, sendContact } from "@/app/actions/contact"
import Turnstile from "@/components/turnstile"
import { CONTACT_TOPICS, type ContactState, type ContactTopic } from "@/lib/contact"
import { personalInfo } from "@/data/personal-info"
import { useGameMode } from "@/context/game-mode"
import { cn } from "@/lib/utils"

const INITIAL: ContactState = { status: "idle" }

const label = "block font-mono text-[10px] tracking-[0.25em] uppercase text-muted-foreground mb-1.5"
const field =
  "w-full bg-background/60 border border-border rounded-lg px-3 py-2.5 text-sm text-foreground placeholder:text-muted-foreground/50 outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20"

function FieldError({ msg }: { msg?: string }) {
  return msg ? <p className="mt-1 text-xs text-red-600 dark:text-red-400">{msg}</p> : null
}

/** The actual form. Remounted (via key) each time the panel opens, so every visit starts fresh. */
function ContactForm({ topic, onClose }: { topic: ContactTopic; onClose: () => void }) {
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

  if (state.status === "sent") {
    return (
      <motion.div
        className="flex flex-col items-center text-center py-10"
        initial={{ opacity: 0, scale: 0.96 }}
        animate={{ opacity: 1, scale: 1 }}
      >
        <motion.div
          className="w-14 h-14 rounded-full bg-primary/15 border border-primary flex items-center justify-center text-primary"
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ type: "spring", stiffness: 300, damping: 18, delay: 0.1 }}
        >
          <Check className="w-7 h-7" strokeWidth={3} />
        </motion.div>
        <p className="mt-5 font-mono text-xs tracking-[0.3em] text-primary">
          {game ? "MESSAGE DELIVERED · GG" : "TRANSMISSION SENT"}
        </p>
        <h3 className="mt-2 text-2xl font-bold">Thanks, it&apos;s in my inbox.</h3>
        <p className="mt-2 text-sm text-muted-foreground max-w-xs">I usually reply within a day or two.</p>
        <button
          type="button"
          onClick={onClose}
          className="mt-6 px-5 py-2 rounded-lg border border-border font-mono text-xs tracking-widest uppercase hover:border-primary hover:text-primary transition-colors"
        >
          Close
        </button>
      </motion.div>
    )
  }

  const v = state.values
  return (
    <form action={action} className="space-y-4" noValidate>
      <input type="hidden" name="token" value={token} />
      {/* Honeypot: invisible to people, irresistible to bots */}
      <div aria-hidden className="absolute -left-[9999px] w-px h-px overflow-hidden">
        <label>
          Company
          <input type="text" name="company" tabIndex={-1} autoComplete="off" />
        </label>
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
              <input
                type="radio"
                name="topic"
                value={t}
                defaultChecked={(v?.topic ?? topic) === t}
                className="peer sr-only"
              />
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

/** A slide-up panel with the contact form. Open it from anywhere with openContact(). */
export default function ContactPanel() {
  const [open, setOpen] = useState(false)
  const [topic, setTopic] = useState<ContactTopic>(CONTACT_TOPICS[0])
  const [session, setSession] = useState(0)
  const returnFocus = useRef<HTMLElement | null>(null)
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

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          key="contact"
          className="fixed inset-0 z-[9970] flex items-end sm:items-center justify-center sm:p-6"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <div className="absolute inset-0 bg-background/70 backdrop-blur-md" onClick={() => setOpen(false)} />

          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby="contact-title"
            data-lenis-prevent
            className="surface relative w-full sm:max-w-xl max-h-[92vh] overflow-y-auto bg-card border border-border rounded-t-2xl sm:rounded-2xl shadow-2xl"
            initial={{ y: 60, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ type: "spring", stiffness: 320, damping: 30 }}
          >
            {/* Terminal-style title bar */}
            <div className="sticky top-0 z-10 flex items-center justify-between gap-3 px-5 py-3 border-b border-border bg-card/95 backdrop-blur">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-red-500/80" />
                <span className="w-2.5 h-2.5 rounded-full bg-amber-500/80" />
                <span className="w-2.5 h-2.5 rounded-full bg-green-500/80" />
                <span className="ml-2 font-mono text-[11px] text-muted-foreground">
                  {game ? "comms://anish · open channel" : "~/contact · new transmission"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close"
                className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-foreground/5 transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="px-5 sm:px-7 pt-6 pb-7">
              <h2 id="contact-title" className="text-2xl md:text-3xl font-bold tracking-tight">
                {game ? "Open comms" : "Let's talk"}
              </h2>
              <p className="mt-1 mb-6 text-sm text-muted-foreground">
                Goes straight to my inbox. Reply-to is your email, so I can answer you directly.
              </p>
              <ContactForm key={session} topic={topic} onClose={() => setOpen(false)} />
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
