import type { Metadata } from "next"
import Link from "next/link"

import { HELLO_EMAIL } from "@/lib/contact"

export const metadata: Metadata = {
  title: "Terms — Cerid AI",
  description:
    "Terms for the public Cerid repository and this website. No subscription is offered.",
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

export default function TermsPage() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-20">
      <h1 className="text-4xl font-bold tracking-tight">Terms</h1>
      <p className="mt-3 text-sm text-muted-foreground">Effective {EFFECTIVE}</p>

      <p className="mt-6 text-sm leading-relaxed text-muted-foreground">
        These terms cover the public Cerid source and this website. By using either, you agree to them.
      </p>

      <div className="mt-10 space-y-10">
        <Section title="The software">
          <p>
            The public source is distributed under the FSL-1.1-ALv2 license. Each release becomes Apache-2.0 two years after publication. Your use of the source is governed by that license. Cerid is self-hosted: you run it on your own infrastructure and you are responsible for your deployment, your data, and any model-provider keys you configure.
          </p>
        </Section>

        <Section title="No subscription">
          <p>
            Cerid does not offer a paid subscription, a trial, or a license key. This website does not take payment. There is no enterprise tier.
          </p>
          <p>
            If you believe a charge was made in error, write to{" "}
            <a href={`mailto:${HELLO_EMAIL}`} className="text-primary hover:underline">
              {HELLO_EMAIL}
            </a>
            .
          </p>
        </Section>

        <Section title="Acceptable use">
          <p>
            Do not use Cerid to break the law or to infringe someone else&apos;s rights. You are responsible for the content you ingest and the model providers you connect.
          </p>
        </Section>

        <Section title="Disclaimers">
          <p>
            Cerid is provided as is, without warranties of any kind to the maximum extent permitted by law. Model output can be wrong. Verify anything that matters.
          </p>
        </Section>

        <Section title="Changes">
          <p>
            These terms may change. A material change updates the effective date above.
          </p>
        </Section>

        <Section title="Contact">
          <p>
            Write to{" "}
            <a href={`mailto:${HELLO_EMAIL}`} className="text-primary hover:underline">
              {HELLO_EMAIL}
            </a>
            , including about the work or an offer for the intellectual property. See also the{" "}
            <Link href="/privacy" className="text-primary hover:underline">
              privacy notes
            </Link>
            .
          </p>
        </Section>
      </div>
    </main>
  )
}
