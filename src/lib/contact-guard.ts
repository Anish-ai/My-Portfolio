/*
 * Spam protection for the contact form. Server-only: imported by the server action, never by
 * client components (it uses Node's crypto and DNS modules and reads secrets).
 *
 * In-memory limits are best effort: each serverless instance keeps its own counters and they
 * reset on restart. They stop floods from one place; the token, content checks and the optional
 * Turnstile challenge do the rest.
 */
import { createHash, createHmac, timingSafeEqual } from "node:crypto"
import { resolveMx } from "node:dns/promises"

const TOKEN_MIN_AGE_MS = 3_000 // humans need a few seconds to write anything
const TOKEN_MAX_AGE_MS = 2 * 60 * 60 * 1000 // a form left open for hours is stale

// ── Signed form token ─────────────────────────────────────────
// Issued by the server when the form opens. A bot can't forge one, can't skip the wait,
// and can't reuse an old one forever.

function secret() {
  const base = process.env.CONTACT_FORM_SECRET ?? process.env.RESEND_API_KEY ?? ""
  return createHash("sha256").update(`contact-form:${base}`).digest()
}

function sign(payload: string) {
  return createHmac("sha256", secret()).update(payload).digest("base64url")
}

export function issueToken() {
  const issued = Date.now().toString(36)
  return `${issued}.${sign(issued)}`
}

export type TokenCheck = "ok" | "missing" | "forged" | "too-fast" | "expired"

export function checkToken(token: string): TokenCheck {
  if (!token) return "missing"
  const [issued, sig] = token.split(".")
  if (!issued || !sig) return "forged"
  const expected = Buffer.from(sign(issued))
  const given = Buffer.from(sig)
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return "forged"
  const age = Date.now() - parseInt(issued, 36)
  if (!Number.isFinite(age) || age < 0) return "forged"
  if (age < TOKEN_MIN_AGE_MS) return "too-fast"
  if (age > TOKEN_MAX_AGE_MS) return "expired"
  return "ok"
}

// ── Rate limits ───────────────────────────────────────────────

const perIp = new Map<string, number[]>()
const IP_WINDOW_MS = 10 * 60 * 1000
const IP_MAX = 5

/** True if this IP has sent too many messages recently. Records the attempt otherwise. */
export function ipThrottled(ip: string) {
  const now = Date.now()
  const hits = (perIp.get(ip) ?? []).filter((t) => now - t < IP_WINDOW_MS)
  if (hits.length >= IP_MAX) return true
  hits.push(now)
  perIp.set(ip, hits)
  // Keep the map from growing without bound.
  if (perIp.size > 5000) perIp.delete(perIp.keys().next().value!)
  return false
}

let day = ""
let sentToday = 0
const DAILY_MAX = Number(process.env.CONTACT_DAILY_LIMIT ?? 100)

/** Caps total sends per day, so a flood can't burn through the Resend quota. */
export function dailyCapReached() {
  const today = new Date().toISOString().slice(0, 10)
  if (today !== day) {
    day = today
    sentToday = 0
  }
  return sentToday >= DAILY_MAX
}

export function countSend() {
  sentToday++
}

// ── Duplicates ────────────────────────────────────────────────

const recentMessages = new Map<string, number>()
const DUPLICATE_WINDOW_MS = 60 * 60 * 1000

function fingerprint(email: string, message: string) {
  return createHash("sha256")
    .update(`${email.toLowerCase()}\n${message.toLowerCase().replace(/\s+/g, " ")}`)
    .digest("hex")
}

/** The same message from the same address within the hour. */
export function isDuplicate(email: string, message: string) {
  const now = Date.now()
  for (const [k, t] of recentMessages) if (now - t > DUPLICATE_WINDOW_MS) recentMessages.delete(k)
  return recentMessages.has(fingerprint(email, message))
}

export function rememberMessage(email: string, message: string) {
  recentMessages.set(fingerprint(email, message), Date.now())
}

// ── Content ───────────────────────────────────────────────────

/** Phrases that show up in bulk spam and almost never in a real note to a developer. */
const SPAM_PATTERNS = [
  /\bseo\b.{0,30}\b(service|agency|expert|ranking|package)/i,
  /\bback ?links?\b/i,
  /\bguest ?post/i,
  /\b(rank|ranking) your (website|site)\b/i,
  /\b(increase|boost|drive)\b.{0,20}\b(traffic|sales|leads)\b.{0,30}\b(website|site)\b/i,
  /\bcasino\b|\bbetting\b|\bgambl/i,
  /\bviagra\b|\bcialis\b|\bpharmacy\b/i,
  /\b(crypto|bitcoin|forex)\b.{0,30}\b(invest|profit|trading|signal|returns?)\b/i,
  /\bloan offer\b|\bpayday loan/i,
  /\bwork from home\b.{0,40}\$\d/i,
  /\bunsubscribe\b/i,
]

/** Links in any of the forms spammers use. Built fresh per use: global regexes carry state between calls. */
const urlRe = (flags: string) => new RegExp(String.raw`\bhttps?:\/\/|\bwww\.|\[url=|<a\s`, flags)

export type ContentVerdict = "ok" | "spam"

export function checkContent(name: string, message: string): ContentVerdict {
  const links = message.match(urlRe("gi"))?.length ?? 0
  if (links > 3) return "spam"
  // A link in the name field is a classic bot tell.
  if (urlRe("i").test(name)) return "spam"
  if (SPAM_PATTERNS.some((re) => re.test(message))) return "spam"
  // Mostly symbols or a single repeated character.
  const letters = message.replace(/[^\p{L}]/gu, "").length
  if (letters < message.length * 0.4) return "spam"
  if (/(.)\1{14,}/.test(message)) return "spam"
  return "ok"
}

// ── Email domain ──────────────────────────────────────────────

/** Throwaway inbox services: people who want a reply don't use these. */
const DISPOSABLE = new Set([
  "mailinator.com", "guerrillamail.com", "10minutemail.com", "tempmail.com", "temp-mail.org",
  "yopmail.com", "trashmail.com", "sharklasers.com", "getnada.com", "dispostable.com",
  "maildrop.cc", "throwawaymail.com", "fakeinbox.com", "mailnesia.com", "moakt.com",
])

const mxCache = new Map<string, boolean>()

/**
 * Whether the address's domain can receive mail at all. Unknown DNS failures (timeouts, resolver
 * hiccups) count as "yes" so a flaky network never blocks a real person.
 */
export async function emailDomainOk(email: string) {
  const domain = email.split("@")[1]?.toLowerCase()
  if (!domain) return false
  if (DISPOSABLE.has(domain)) return false
  if (mxCache.has(domain)) return mxCache.get(domain)!
  let ok = true
  try {
    const records = await Promise.race([
      resolveMx(domain),
      new Promise<null>((resolve) => setTimeout(() => resolve(null), 3000)),
    ])
    if (records !== null) ok = records.length > 0
  } catch (e) {
    const code = (e as NodeJS.ErrnoException).code
    if (code === "ENOTFOUND" || code === "ENODATA") ok = false
  }
  mxCache.set(domain, ok)
  return ok
}

// ── Cloudflare Turnstile (optional) ───────────────────────────

export const turnstileEnabled = () => !!process.env.TURNSTILE_SECRET_KEY

/** Verifies a Turnstile token. Only called when TURNSTILE_SECRET_KEY is set. */
export async function verifyTurnstile(token: string, ip: string) {
  if (!token) return false
  try {
    const body = new URLSearchParams({ secret: process.env.TURNSTILE_SECRET_KEY!, response: token })
    if (ip && ip !== "unknown") body.set("remoteip", ip)
    const res = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body,
      signal: AbortSignal.timeout(5000),
    })
    const data = (await res.json()) as { success?: boolean }
    return data.success === true
  } catch {
    return false
  }
}
