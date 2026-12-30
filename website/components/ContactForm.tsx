"use client";

import { useState, type FormEvent } from "react";

/** Opens the visitor's own email app with the message filled in, so the site stores nothing. */
export function ContactForm({ email }: { email: string }) {
  const [sent, setSent] = useState(false);
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const subject = `${form.get("topic")} from ${form.get("name")}`;
    window.location.href = `mailto:${email}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(String(form.get("message")))}`;
    setSent(true);
  };
  return (
    <form className="contact-form" onSubmit={submit}>
      <label htmlFor="name">Your name</label>
      <input id="name" name="name" autoComplete="name" required />
      <label htmlFor="topic">What is it about?</label>
      <select id="topic" name="topic">
        <option>Coaching question</option>
        <option>Plan or payment question</option>
        <option>Help with the app</option>
        <option>Privacy request</option>
        <option>Business enquiry</option>
      </select>
      <label htmlFor="message">Message</label>
      <textarea id="message" name="message" rows={6} required />
      <button className="btn dark" type="submit">
        Write the email
      </button>
      <p className="small" role="status">
        {sent ? `Your email app should now be open. If it isn't, write to ${email}.` : "This opens your email app with the message ready to send."}
      </p>
    </form>
  );
}
