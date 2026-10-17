import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight } from "lucide-react"

import { DemoVideo } from "@/components/demo-video"
import { REPO_URL } from "@/lib/contact"

export const metadata: Metadata = {
  title: "The repository — Cerid AI",
  description:
    "The public Cerid repository: a self-hosted knowledge companion with citations, a knowledge map, and a wiki. Source-available under FSL-1.1-ALv2.",
}

const POINTS = [
  {
    title: "Cited answers",
    body: "A question over your own files comes back with the passage that supports each claim.",
  },
  {
    title: "A map and a wiki",
    body: "What you have read can be browsed as a map and as pages that accumulate.",
  },
  {
    title: "On your machine",
    body: "The knowledge store is self-hosted. A local model can answer without sending the corpus out.",
  },
  {
    title: "Source-available",
    body: "FSL-1.1-ALv2. Each release becomes Apache-2.0 two years after publication.",
  },
]

export default function FeaturesPage() {
  return (
    <>
      <section className="bg-circuit py-24 border-b divider-gold">
        <div className="mx-auto max-w-6xl px-6">
          <div className="gold-line mb-6 w-16" />
          <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">The public repository</h1>
          <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
            A short description of what the public tree contains. It is a portfolio excerpt, not a product line.
          </p>
          <Link
            href={REPO_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-8 inline-flex h-11 items-center gap-2 rounded-lg bg-brand px-6 text-sm font-semibold text-brand-foreground shadow-lg shadow-brand/20 transition-all hover:bg-brand/90"
          >
            View the repository
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      <section className="py-16">
        <div className="mx-auto grid max-w-5xl grid-cols-1 gap-4 px-6 sm:grid-cols-2">
          {POINTS.map((point) => (
            <div key={point.title} className="rounded-xl border border-border bg-card p-6">
              <h2 className="text-base font-semibold">{point.title}</h2>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{point.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="demo" className="border-t divider-gold bg-muted/10 py-16">
        <div className="mx-auto max-w-5xl px-6">
          <h2 className="text-center text-2xl font-bold tracking-tight">A short tour</h2>
          <p className="mx-auto mt-3 max-w-2xl text-center text-muted-foreground">
            Claim verification, the knowledge map, the wiki, and local sources.
          </p>
          <div className="mx-auto mt-8 max-w-[960px]">
            <DemoVideo defaultCut="90s" showBlurb={false} />
          </div>
        </div>
      </section>
    </>
  )
}
