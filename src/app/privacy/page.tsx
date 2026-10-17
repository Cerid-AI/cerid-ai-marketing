import type { Metadata } from "next"
import Link from "next/link"

import { HELLO_EMAIL } from "@/lib/contact"

export const metadata: Metadata = {
  title: "Privacy — Cerid AI",
  description:
    "How Cerid handles data: the self-hosted app keeps your knowledge local, and this website does not take payment.",
}

const EFFECTIVE = "October 16, 2026"

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-semibold tracking-tight">{title}</h2>
      <div className="space-y-3 text-sm leading-relaxed text-muted-foreground">{children}</div>
    </section>
  )
}

export default function PrivacyPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-20">
      <h1 className="text-4xl font-bold tracking-tight">Privacy</h1>
      <p className="mt-3 text-sm text-muted-foreground">Effective {EFFECTIVE}</p>

      <p className="mt-6 text-sm leading-relaxed text-muted-foreground">
        Cerid is self-hosted. Your knowledge stays on your infrastructure. This page says what this website collects, and what the app does not send here.
      </p>

      <div className="mt-10 space-y-10">
        <Section title="The self-hosted app">
          <p>
            Cerid runs on your own machine. Your documents, embeddings, knowledge graph, memory, and metadata stay there. They are not sent to this website. When you run a query, only the context you choose is sent to the model provider you configure, or nothing leaves the machine if you run a local model.
          </p>
          <p>
            This website does not receive the contents of your knowledge base. You hold the data, the model-provider keys, and the retention settings.
          </p>
        </Section>

        <Section title="This website">
          <p>
            cerid.ai collects little. Sentry may record an error trace and the browser details needed to read it. The site does not sell personal data, and it does not take a card.
          </p>
        </Section>

        <Section title="Mail">
          <p>
            If you write to {HELLO_EMAIL}, that message is ordinary email. It is not stored by this website.
          </p>
        </Section>

        <Section title="Third parties">
          <p>
            This website is hosted on Vercel. Sentry receives error reports. A model provider you connect from your own install is your choice, under that provider&apos;s terms.
          </p>
        </Section>

        <Section title="Your data">
          <p>
            Knowledge-base data lives on your install. You export or delete it there. A question about this website goes to{" "}
            <a href={`mailto:${HELLO_EMAIL}`} className="text-primary hover:underline">
              {HELLO_EMAIL}
            </a>
            .
          </p>
        </Section>

        <Section title="Changes">
          <p>
            A material change to this page updates the effective date above.
          </p>
        </Section>

        <Section title="Contact">
          <p>
            Privacy questions go to{" "}
            <a href={`mailto:${HELLO_EMAIL}`} className="text-primary hover:underline">
              {HELLO_EMAIL}
            </a>
            . See also{" "}
            <Link href="/security" className="text-primary hover:underline">
              security
            </Link>
            .
          </p>
        </Section>
      </div>
    </main>
  )
}
