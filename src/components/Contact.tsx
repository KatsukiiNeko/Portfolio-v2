import { useState, type FormEvent } from "react"
import emailjs from "@emailjs/browser"
import Reveal from "./Reveal"
import { profile, socials } from "../data/profile"

const SERVICE = "service_r8x6wci"
const TEMPLATE = "template_kfgnjuq"
const PUBLIC_KEY = "CYnilZhs-1QRVzITw"

type Status = "idle" | "sending" | "sent" | "error"

export default function Contact() {
  const [status, setStatus] = useState<Status>("idle")

  const onSubmit = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const form = e.currentTarget
    const time = form.elements.namedItem("time") as HTMLInputElement
    time.value = new Date().toLocaleString()

    setStatus("sending")
    try {
      await emailjs.sendForm(SERVICE, TEMPLATE, form, { publicKey: PUBLIC_KEY })
      setStatus("sent")
      form.reset()
    } catch {
      setStatus("error")
    }
  }

  return (
    <section id="contact" aria-labelledby="contact-title">
      <Reveal className="wrap section split">
        <div className="split-main">
          <div className="beam" aria-hidden="true">
            <span />
            <span />
          </div>
          <h2 id="contact-title">{profile.contactHeading}</h2>
          <p className="muted">{profile.contactIntro}</p>
          <div className="links">
            {socials.map(social => (
              <a
                key={social.label}
                className="link"
                href={social.href}
                target="_blank"
                rel="noopener noreferrer"
              >
                {social.label}
              </a>
            ))}
          </div>
        </div>

        <div className="split-side">
          {status === "sent" ? (
            <div aria-live="polite" className="panel">
              <h3>Message sent!</h3>
              <p className="muted">Thank you. I&apos;ll get back to you soon.</p>
              <button
                type="button"
                className="link link-accent"
                onClick={() => setStatus("idle")}
              >
                Send another message
              </button>
            </div>
          ) : (
            <form className="form" onSubmit={onSubmit} noValidate={false}>
              <input type="hidden" name="time" />
              <div className="field-row">
                <label className="field">
                  Your name
                  <input type="text" name="name" autoComplete="name" required />
                </label>
                <label className="field">
                  Your email
                  <input type="email" name="email" autoComplete="email" required />
                </label>
              </div>
              <label className="field">
                Subject
                <input type="text" name="title" autoComplete="off" required />
              </label>
              <label className="field">
                Your message
                <textarea name="message" rows={6} required />
              </label>
              <div aria-live="polite">
                {status === "error" && (
                  <p className="form-error">Failed to send. Please try again later.</p>
                )}
              </div>
              <button
                type="submit"
                className="btn btn-primary"
                disabled={status === "sending"}
              >
                {status === "sending" ? "Sending…" : "Send message"}
              </button>
            </form>
          )}
        </div>
      </Reveal>
    </section>
  )
}
