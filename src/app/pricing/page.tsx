import type { Metadata } from "next"

import { ContactPanel } from "@/components/contact-panel"

export const metadata: Metadata = {
  title: "Public project — Cerid AI",
  description:
    "Cerid is a personal project. The public code is on GitHub. There is no subscription.",
}

// /pro is a permanent redirect to this URL from released desktop builds.
// The page stays so that redirect does not land on a card form.
export default function PricingPage() {
  return (
    <section className="bg-circuit py-24">
      <div className="mx-auto max-w-6xl px-6">
        <div className="gold-line mb-6 w-16" />
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Public project</h1>
        <div className="mt-8">
          <ContactPanel />
        </div>
      </div>
    </section>
  )
}
