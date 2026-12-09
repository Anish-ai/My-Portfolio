"use server"

import { headers } from "next/headers"
import { Resend } from "resend"
import { personalInfo } from "@/data/personal-info"
import { CONTACT_TOPICS, type ContactState } from "@/lib/contact"
import {
  checkContent,
  checkToken,
  countSend,
  dailyCapReached,
  emailDomainOk,
  ipThrottled,
  isDuplicate,
  issueToken,
  rememberMessage,
  turnstileEnabled,
  verifyTurnstile,
} from "@/lib/contact-guard"

/*
 * Sends the contact form to my inbox through Resend.
 * RESEND_API_KEY lives only on the server (.env.local locally, Vercel env vars in production).
 *
 * Until a domain is verified in Resend, mail must come from onboarding@resend.dev and can only
 * go to the Resend account's own address, so CONTACT_TO_EMAIL should be that address.
 */
const FROM = process.env.CONTACT_FROM_EMAIL ?? "Portfolio Contact <onboarding@resend.dev>"
const TO = process.env.CONTACT_TO_EMAIL ?? personalInfo.email

const LIMITS = { name: 80, email: 254, message: 4000 }
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/

function escapeHtml(s: string) {
  return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!)
}

/** Called when the form opens: a signed, timestamped token the submission must carry. */
export async function getContactToken() {
  return issueToken()
}

export async function sendContact(_prev: ContactState, form: FormData): Promise<ContactState> {
  const name = String(form.get("name") ?? "").trim()
  const email = String(form.get("email") ?? "").trim()
  const message = String(form.get("message") ?? "").trim()
  const topicRaw = String(form.get("topic") ?? "")
  const topic = (CONTACT_TOPICS as readonly string[]).includes(topicRaw) ? topicRaw : CONTACT_TOPICS[0]
  const values = { name, email, message, topic }

  // Bot trap: a hidden field only bots fill. Pretend it worked so they move on.
  if (form.get("fax_only")) {
    console.warn("[contact] dropped: honeypot checkbox was ticked")
    return { status: "sent" }
  }

  const fieldErrors: NonNullable<ContactState["fieldErrors"]> = {}
  if (!name) fieldErrors.name = "Tell me who you are."
  else if (name.length > LIMITS.name) fieldErrors.name = "That name is a bit long."
  if (!EMAIL_RE.test(email) || email.length > LIMITS.email) fieldErrors.email = "I'll need a valid email to reply."
  if (message.length < 10) fieldErrors.message = "Say a little more (at least 10 characters)."
  else if (message.length > LIMITS.message) fieldErrors.message = `Keep it under ${LIMITS.message} characters.`
  if (Object.keys(fieldErrors).length) return { status: "invalid", fieldErrors, values }

  // The form must carry a token this server issued: not forged, not instant, not stale.
  const token = checkToken(String(form.get("token") ?? ""))
  if (token === "too-fast") {
    // A complete message within seconds of opening the form is a bot.
    console.warn("[contact] dropped: submitted too soon after opening")
    return { status: "sent" }
  }
  if (token === "expired") {
    return { status: "error", error: "This form sat open a while and expired. Close it, reopen, and send again.", values }
  }
  if (token !== "ok") {
    console.warn(`[contact] rejected: form token ${token}`)
    return { status: "error", error: "Something went wrong with the form. Please reload the page and try again.", values }
  }

  const ip = (await headers()).get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown"

  if (turnstileEnabled() && !(await verifyTurnstile(String(form.get("cf-turnstile-response") ?? ""), ip))) {
    return { status: "error", error: "Couldn't confirm you're human. Please complete the check and try again.", values }
  }

  if (ipThrottled(ip)) {
    return { status: "error", error: "Too many messages from here. Try again in a few minutes.", values }
  }
  if (dailyCapReached()) {
    return { status: "error", error: "My inbox has had a busy day. Please email me directly instead.", values }
  }

  if (!(await emailDomainOk(email))) {
    return {
      status: "invalid",
      fieldErrors: { email: "That address can't receive email. Use one I can reply to." },
      values,
    }
  }

  // Spammy content and repeats are dropped quietly: telling a bot why only helps it adapt.
  if (checkContent(name, message) === "spam" || isDuplicate(email, message)) {
    console.warn("[contact] dropped: looked like spam or a duplicate")
    return { status: "sent" }
  }

  if (!process.env.RESEND_API_KEY) {
    console.error("[contact] RESEND_API_KEY is not set")
    return { status: "error", error: "The contact form isn't configured yet. Please email me directly.", values }
  }

  const resend = new Resend(process.env.RESEND_API_KEY)
  const safe = { name: escapeHtml(name), email: escapeHtml(email), topic: escapeHtml(topic), message: escapeHtml(message) }

  try {
    const { data, error } = await resend.emails.send({
      from: FROM,
      to: [TO],
      replyTo: email,
      subject: `[Portfolio] ${topic} · ${name}`,
      text: `${message}\n\n— ${name} <${email}>\nTopic: ${topic}\nSent from the contact form on ${personalInfo.website}`,
      html: `
        <div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:560px;color:#111">
          <p style="font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#888;margin:0 0 4px">${safe.topic}</p>
          <h2 style="margin:0 0 16px;font-size:20px">${safe.name} sent you a message</h2>
          <div style="white-space:pre-wrap;line-height:1.6;font-size:15px;padding:16px;background:#f6f6f7;border-radius:8px">${safe.message}</div>
          <p style="margin:16px 0 0;font-size:14px">Reply to this email to answer <a href="mailto:${safe.email}">${safe.email}</a> directly.</p>
          <p style="margin:24px 0 0;font-size:12px;color:#999">Sent from the contact form on your portfolio.</p>
        </div>`,
    })
    if (error) {
      console.error("[contact] Resend error:", error.name, error.message)
      return { status: "error", error: "Couldn't send right now. Please try again, or email me directly.", values }
    }
    console.info(`[contact] sent: Resend id ${data?.id}`)
    countSend()
    rememberMessage(email, message)
    return { status: "sent" }
  } catch (e) {
    console.error("[contact] send failed:", e)
    return { status: "error", error: "Network hiccup. Please try again in a moment.", values }
  }
}
