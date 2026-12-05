import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowRight } from "lucide-react"

import { WORK, workBySlug } from "@/lib/work"

type Props = {
  params: Promise<{ slug: string }>
}

export const dynamicParams = false

export function generateStaticParams() {
  return WORK.map((piece) => ({ slug: piece.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const piece = workBySlug(slug)
  if (!piece) return {}
  return {
    title: `${piece.title} — Cerid AI`,
    description: piece.sentences.join(" "),
  }
}

export default async function WorkPiecePage({ params }: Props) {
  const { slug } = await params
  const piece = workBySlug(slug)
  if (!piece) notFound()

  return (
    <>
      <section className="bg-circuit py-24 border-b divider-gold">
        <div className="mx-auto max-w-6xl px-6">
          <p className="text-sm text-brand">{piece.kicker}</p>
          <h1 className="mt-3 text-4xl font-bold tracking-tight sm:text-5xl">{piece.title}</h1>
          <div className="mt-6 max-w-2xl space-y-3 text-lg leading-relaxed text-muted-foreground">
            {piece.sentences.map((sentence) => (
              <p key={sentence}>{sentence}</p>
            ))}
          </div>
          <a
            href={piece.href}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-8 inline-flex h-11 items-center gap-2 rounded-lg bg-brand px-6 text-sm font-semibold text-brand-foreground shadow-lg shadow-brand/20 transition-all hover:bg-brand/90"
          >
            {piece.hrefLabel}
            <ArrowRight className="h-4 w-4" />
          </a>
        </div>
      </section>

      <section className="py-16">
        <div className="mx-auto max-w-3xl px-6">
          <p className="text-lg leading-relaxed">{piece.concrete}</p>
          <Link
            href="/work"
            className="mt-10 inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:text-brand/80"
          >
            All of the work
          </Link>
        </div>
      </section>
    </>
  )
}
