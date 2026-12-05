import Link from "next/link"
import { ArrowRight } from "lucide-react"

import { WORK } from "@/lib/work"

export function WorkStrip() {
  return (
    <section className="border-t divider-gold py-20">
      <div className="mx-auto max-w-6xl px-6">
        <div className="gold-line mb-6 w-16" />
        <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">Also in the open</h2>
        <p className="mt-4 max-w-xl text-lg text-muted-foreground">
          Three pieces a stranger can open.
        </p>

        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3">
          {WORK.map((piece) => (
            <Link
              key={piece.slug}
              href={`/work/${piece.slug}`}
              className="rounded-xl border border-border bg-card p-6 transition-colors hover:bg-accent"
            >
              <p className="text-sm text-brand">{piece.kicker}</p>
              <h3 className="mt-2 text-base font-semibold">{piece.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{piece.sentences[0]}</p>
              <span className="mt-4 inline-flex items-center gap-1.5 text-sm font-medium text-brand">
                Read the note
                <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          ))}
        </div>

        <Link
          href="/work"
          className="mt-8 inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:text-brand/80"
        >
          All of the work
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </section>
  )
}
