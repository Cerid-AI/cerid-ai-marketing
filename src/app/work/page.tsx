import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight } from "lucide-react"

import { WORK } from "@/lib/work"

export const metadata: Metadata = {
  title: "Work — Cerid AI",
  description:
    "Public work: the Cerid repository, Quenchforge, and a synthetic finance demo.",
}

export default function WorkPage() {
  return (
    <section className="bg-circuit py-24 border-b divider-gold">
      <div className="mx-auto max-w-6xl px-6">
        <div className="gold-line mb-6 w-16" />
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">Work</h1>
        <p className="mt-4 max-w-2xl text-lg text-muted-foreground">
          Three pieces a stranger can open. Each note is short, and each one ends in a single link.
        </p>

        <div className="mt-12 grid grid-cols-1 gap-4 md:grid-cols-3">
          {WORK.map((piece) => (
            <Link
              key={piece.slug}
              href={`/work/${piece.slug}`}
              className="flex flex-col rounded-xl border border-border bg-card p-6 transition-colors hover:bg-accent"
            >
              <p className="text-sm text-brand">{piece.kicker}</p>
              <h2 className="mt-2 text-xl font-semibold">{piece.title}</h2>
              <p className="mt-3 flex-1 text-sm leading-relaxed text-muted-foreground">
                {piece.sentences[0]}
              </p>
              <span className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-brand">
                Read the note
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
