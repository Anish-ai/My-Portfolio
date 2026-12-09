/** Shared between the contact form and its server action. */

export const CONTACT_TOPICS = [
  "Job opportunity",
  "Freelance / collaboration",
  "Game recommendation",
  "Just saying hi",
] as const

export type ContactTopic = (typeof CONTACT_TOPICS)[number]

export type ContactState = {
  status: "idle" | "sent" | "invalid" | "error"
  error?: string
  fieldErrors?: Partial<Record<"name" | "email" | "message", string>>
  /** What was typed, so a failed send doesn't wipe the form. */
  values?: { name: string; email: string; message: string; topic: string }
}

/** Opens the contact panel from anywhere, optionally with a topic already chosen. */
export function openContact(topic?: ContactTopic) {
  window.dispatchEvent(new CustomEvent("contact:open", { detail: { topic } }))
}
