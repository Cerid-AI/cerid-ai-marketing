import type { Metadata } from "next"

import { ContactPanel } from "@/components/contact-panel"

export const metadata: Metadata = {
  title: "Contact — Cerid AI",
  description:
    "Write to hello@cerid.ai about the project, including an offer for the work. There is no subscription.",
}

export default function ContactPage() {
  return (
    <section className="bg-circuit py-24">
      <div className="mx-auto max-w-6xl px-6">
        <div className="gold-line mb-6 w-16" />
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Contact</h1>
        <div className="mt-8">
          <ContactPanel />
        </div>
      </div>
    </section>
  )
}
