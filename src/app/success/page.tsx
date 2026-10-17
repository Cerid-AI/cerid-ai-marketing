import type { Metadata } from "next"
import Link from "next/link"

import { HELLO_EMAIL } from "@/lib/contact"

export const metadata: Metadata = {
  title: "Cerid AI",
  description: "Subscriptions are not offered.",
  robots: { index: false, follow: false },
}

export default function SuccessPage() {
  return (
    <section className="bg-circuit py-24">
      <div className="mx-auto max-w-2xl px-6">
        <h1 className="text-4xl font-bold tracking-tight">No license key is issued</h1>
        <p className="mt-6 text-lg leading-relaxed text-muted-foreground">
          This address used to follow a checkout. Cerid does not offer a subscription, and this page does not mint a key.
        </p>
        <p className="mt-4 text-lg leading-relaxed text-muted-foreground">
          If you believe a charge was made, write to{" "}
          <a href={`mailto:${HELLO_EMAIL}`} className="font-medium text-foreground">
            {HELLO_EMAIL}
          </a>
          .
        </p>
        <div className="mt-8">
          <Link href="/contact" className="text-sm font-medium text-brand hover:text-brand/80">
            Contact
          </Link>
        </div>
      </div>
    </section>
  )
}
