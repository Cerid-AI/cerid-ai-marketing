import Link from "next/link"
import {
  Brain,
  Lock,
  Search,
  ShieldCheck,
  Sparkles,
  ArrowRight,
  FolderOpen,
  Eye,
  CheckCircle,
  Cpu,
  Zap,
  HardDrive,
  KeyRound,
  Github,
} from "lucide-react"
import { BrandShield } from "@/components/brand-shield"
import { DemoVideo } from "@/components/demo-video"
import { ExpandableCard } from "@/components/expandable-card"
import { WorkStrip } from "@/components/work-strip"
import { FEATURES } from "@/lib/content"
import { REPO_URL } from "@/lib/contact"

export default function Home() {
  return (
    <>
      <section className="py-12 text-center">
        <div className="mx-auto max-w-3xl px-6">
          <p className="text-lg leading-relaxed text-muted-foreground">
            A personal project for asking questions of your own files, with the passage behind each claim.
          </p>
        </div>
      </section>

      <section className="relative overflow-hidden py-20 md:py-36 bg-circuit">
        <div className="pointer-events-none absolute inset-0 bg-hero-glow" />

        <div className="relative mx-auto max-w-6xl px-6">
          <div className="grid grid-cols-1 items-center gap-16 md:grid-cols-2">
            <div className="text-center md:text-left">
              <div className="inline-flex items-center gap-2 rounded-full border border-brand/20 bg-brand/5 px-4 py-1.5 text-sm text-brand">
                <Sparkles className="h-3.5 w-3.5" />
                Source-available &middot; Self-hosted &middot; Personal project
              </div>

              <h1 className="mt-8 text-4xl font-bold tracking-tight leading-[1.08] sm:text-5xl lg:text-6xl">
                Your Private AI
                <br />
                <span className="text-brand-gradient">Knowledge Companion</span>
              </h1>

              <p className="mt-6 max-w-lg text-lg leading-relaxed text-muted-foreground md:text-xl">
                Ask about your documents. See the source of each claim. The knowledge store stays on your machine.
              </p>

              <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row md:justify-start">
                <Link
                  href={REPO_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex h-12 items-center gap-2 rounded-lg bg-brand px-7 text-sm font-semibold text-brand-foreground shadow-lg shadow-brand/20 transition-all hover:bg-brand/90 hover:shadow-brand/30"
                >
                  View the repository
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link href="/contact" className="inline-flex h-12 items-center rounded-lg border border-border px-7 text-sm font-medium transition-colors hover:bg-accent">
                  Contact
                </Link>
              </div>

              <p className="mt-8 max-w-lg text-sm leading-relaxed text-muted-foreground">
                Source-available under FSL-1.1-ALv2. Each release becomes Apache-2.0 two years after publication.
              </p>
            </div>

            <div className="flex justify-center">
              <div className="glow-teal rounded-2xl">
                <img src="/hero-shield.jpg" alt="Cerid — gold shield with glowing teal C" className="float w-64 rounded-2xl md:w-72 lg:w-80" />
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="demo" className="py-16 border-t border-border bg-muted/10">
        <div className="mx-auto max-w-5xl px-6">
          <div className="mb-8 text-center">
            <div className="gold-line mx-auto mb-6 w-16" />
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">A short tour</h2>
            <p className="mx-auto mt-4 max-w-2xl text-muted-foreground">
              Claim verification, the knowledge map, the wiki, and local sources.
            </p>
          </div>
          <div className="mx-auto max-w-[960px]">
            <DemoVideo defaultCut="90s" />
          </div>
        </div>
      </section>

      <section className="py-20 border-t divider-gold">
        <div className="mx-auto max-w-6xl px-6">
          <div className="text-center">
            <div className="gold-line mx-auto w-16 mb-6" />
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">How it works</h2>
            <p className="mt-4 text-muted-foreground">Import files, ask a question, read the citation.</p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-px overflow-hidden rounded-xl border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
            {[
              { n: "1", icon: FolderOpen, title: "Import your files", desc: "Drop a folder or upload files. Cerid parses PDFs, docs, code, emails, and archives." },
              { n: "2", icon: Search, title: "Ask a question", desc: "A question searches the knowledge you imported." },
              { n: "3", icon: Eye, title: "See which documents answered", desc: "Each claim points at the passage it came from." },
              { n: "4", icon: Brain, title: "The record accumulates", desc: "Facts, decisions, and preferences stay in the store and can be forgotten." },
            ].map((s) => (
              <div key={s.n} className="flex flex-col bg-card p-7">
                <div className="flex items-center gap-3">
                  <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand/15 text-sm font-bold text-brand text-glow-brand">{s.n}</span>
                  <s.icon className="h-5 w-5 text-muted-foreground" />
                </div>
                <h3 className="mt-5 text-base font-semibold">{s.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{s.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 bg-circuit">
        <div className="mx-auto max-w-6xl px-6">
          <div className="text-center">
            <div className="gold-line mx-auto w-16 mb-6" />
            <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">What the repository does</h2>
            <p className="mx-auto mt-4 max-w-xl text-lg text-muted-foreground">
              The public tree. Tap a card for a longer note.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map((f) => (
              <ExpandableCard key={f.title} iconName={f.iconName} title={f.title} summary={f.summary} detail={f.detail} image={f.image} />
            ))}
          </div>
        </div>
      </section>

      <section className="py-20 border-t divider-gold bg-muted/20">
        <div className="mx-auto max-w-6xl px-6">
          <div className="grid grid-cols-1 items-center gap-16 md:grid-cols-2">
            <div>
              <div className="gold-line w-16 mb-6" />
              <h2 className="text-3xl font-bold tracking-tight">Privacy by design</h2>
              <p className="mt-4 text-lg text-muted-foreground">
                The knowledge base stays on your machine. Telemetry is off unless you turn it on.
              </p>
              <ul className="mt-8 space-y-5">
                {[
                  { icon: Lock, text: "Knowledge stores stay on your machine" },
                  { icon: ShieldCheck, text: "Credentials can be encrypted at rest" },
                  { icon: Cpu, text: "A local model can answer with nothing sent out" },
                  { icon: CheckCircle, text: "Source-available under FSL-1.1-ALv2" },
                  { icon: Zap, text: "A hosted model is optional" },
                ].map((item) => (
                  <li key={item.text} className="flex items-start gap-3">
                    <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-brand/10">
                      <item.icon className="h-4 w-4 text-brand" />
                    </div>
                    <span className="text-sm leading-relaxed text-muted-foreground">{item.text}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex justify-center">
              <img src="/privacy.jpg" alt="Privacy-First" className="float w-full max-w-md rounded-xl border border-border/30 shadow-xl" loading="lazy" />
            </div>
          </div>
        </div>
      </section>

      <section className="py-16 border-t border-border">
        <div className="mx-auto max-w-6xl px-6">
          <div className="grid grid-cols-1 gap-6 md:grid-cols-3">
            <div className="rounded-xl border border-border bg-card p-6 text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-brand/10 text-brand mb-4">
                <HardDrive className="h-5 w-5" />
              </div>
              <h3 className="text-base font-semibold">Stored locally</h3>
              <p className="mt-2 text-sm text-muted-foreground">Documents, embeddings, and metadata stay on your machine.</p>
            </div>
            <div className="rounded-xl border border-border bg-card p-6 text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-brand/10 text-brand mb-4">
                <KeyRound className="h-5 w-5" />
              </div>
              <h3 className="text-base font-semibold">Encrypted at rest</h3>
              <p className="mt-2 text-sm text-muted-foreground">API keys and credentials can be protected with Fernet encryption.</p>
            </div>
            <div className="rounded-xl border border-border bg-card p-6 text-center">
              <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-xl bg-brand/10 text-brand mb-4">
                <Github className="h-5 w-5" />
              </div>
              <h3 className="text-base font-semibold">Source-available</h3>
              <p className="mt-2 text-sm text-muted-foreground">FSL-1.1-ALv2. Each release converts to Apache-2.0 after two years.</p>
            </div>
          </div>
          <div className="mt-6 text-center">
            <Link href="/security" className="inline-flex items-center gap-1.5 text-sm font-medium text-brand hover:text-brand/80 transition-colors">
              Security notes <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>
      </section>

      <WorkStrip />

      <section className="py-20 bg-circuit">
        <div className="mx-auto max-w-3xl px-6 text-center">
          <BrandShield variant="vault" size={56} animate className="mx-auto mb-8" />
          <h2 className="text-3xl font-bold tracking-tight sm:text-4xl">The repository</h2>
          <p className="mx-auto mt-4 max-w-xl text-lg text-muted-foreground">
            Clone it and run the setup script. There is no account and no subscription.
          </p>

          <div className="mx-auto mt-8 max-w-lg overflow-hidden rounded-lg border border-border bg-card">
            <div className="flex items-center gap-1.5 border-b border-border px-4 py-2">
              <span className="h-2.5 w-2.5 rounded-full bg-red-500/60" />
              <span className="h-2.5 w-2.5 rounded-full bg-yellow-500/60" />
              <span className="h-2.5 w-2.5 rounded-full bg-green-500/60" />
              <span className="ml-2 text-[10px] text-muted-foreground">Terminal</span>
            </div>
            <div className="px-4 py-3 text-left font-mono text-sm text-muted-foreground">
              <span className="text-brand">$</span> git clone https://github.com/Cerid-AI/cerid-ai.git
              <br />
              <span className="text-brand">$</span> cd cerid-ai && ./scripts/start-cerid.sh
            </div>
          </div>

          <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row sm:justify-center">
            <Link
              href={REPO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-12 items-center gap-2 rounded-lg bg-brand px-7 text-sm font-semibold text-brand-foreground shadow-lg shadow-brand/20 transition-all hover:bg-brand/90"
            >
              View the repository <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/contact" className="inline-flex h-12 items-center rounded-lg border border-border px-7 text-sm font-medium transition-colors hover:bg-accent">
              Contact
            </Link>
          </div>
        </div>
      </section>
    </>
  )
}
