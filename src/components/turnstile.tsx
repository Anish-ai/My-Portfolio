"use client"

import { useEffect, useRef } from "react"
import { useTheme } from "next-themes"

/*
 * Cloudflare Turnstile: a CAPTCHA that's usually invisible to people. Renders only when
 * NEXT_PUBLIC_TURNSTILE_SITE_KEY is set; it adds a hidden "cf-turnstile-response" field to the
 * surrounding form, which the server checks against TURNSTILE_SECRET_KEY.
 */

type TurnstileApi = {
  render: (el: HTMLElement, opts: Record<string, unknown>) => string
  reset: (id: string) => void
  remove: (id: string) => void
}

declare global {
  interface Window {
    turnstile?: TurnstileApi
  }
}

const SITE_KEY = process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
const SCRIPT_SRC = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"

let scriptPromise: Promise<void> | null = null
function loadScript() {
  if (window.turnstile) return Promise.resolve()
  scriptPromise ??= new Promise<void>((resolve, reject) => {
    const s = document.createElement("script")
    s.src = SCRIPT_SRC
    s.async = true
    s.onload = () => resolve()
    s.onerror = () => {
      scriptPromise = null
      reject(new Error("Turnstile failed to load"))
    }
    document.head.appendChild(s)
  })
  return scriptPromise
}

/** Pass a new resetKey after each failed submit: Turnstile tokens are single-use. */
export default function Turnstile({ resetKey }: { resetKey?: unknown }) {
  const box = useRef<HTMLDivElement>(null)
  const widget = useRef<string | null>(null)
  const { resolvedTheme } = useTheme()

  useEffect(() => {
    if (!SITE_KEY || !box.current) return
    let cancelled = false
    loadScript()
      .then(() => {
        if (cancelled || !box.current || !window.turnstile) return
        widget.current = window.turnstile.render(box.current, {
          sitekey: SITE_KEY,
          theme: resolvedTheme === "light" ? "light" : "dark",
          size: "flexible",
        })
      })
      .catch(() => {})
    return () => {
      cancelled = true
      if (widget.current) window.turnstile?.remove(widget.current)
      widget.current = null
    }
  }, [resolvedTheme])

  useEffect(() => {
    if (widget.current && resetKey !== undefined) window.turnstile?.reset(widget.current)
  }, [resetKey])

  if (!SITE_KEY) return null
  return <div ref={box} className="min-h-[65px]" />
}
