import { HELLO_EMAIL, REPO_URL, SECURITY_EMAIL } from "@/lib/contact"

export function ContactPanel() {
  return (
    <div className="mx-auto max-w-2xl">
      <p className="text-lg leading-relaxed text-muted-foreground">
        Cerid is a personal project. The public excerpt is the{" "}
        <a
          href={REPO_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="font-medium text-foreground underline underline-offset-4"
        >
          repository
        </a>
        , under FSL-1.1-ALv2. There is no subscription, no license for sale, and no enterprise tier.
      </p>
      <p className="mt-6 text-lg leading-relaxed text-muted-foreground">
        Mail about the project goes to{" "}
        <a href={`mailto:${HELLO_EMAIL}`} className="font-medium text-foreground">
          {HELLO_EMAIL}
        </a>
        . That includes a note about the work, or an offer to acquire the intellectual property.
      </p>
      <div className="mt-8">
        <a
          href={`mailto:${HELLO_EMAIL}`}
          className="inline-flex h-12 items-center rounded-lg bg-brand px-7 text-sm font-semibold text-brand-foreground shadow-lg shadow-brand/20 transition-all hover:bg-brand/90"
        >
          {HELLO_EMAIL}
        </a>
      </div>
      <p className="mt-8 text-sm leading-relaxed text-muted-foreground">
        A vulnerability report goes to{" "}
        <a href={`mailto:${SECURITY_EMAIL}`} className="underline underline-offset-4 hover:text-foreground">
          {SECURITY_EMAIL}
        </a>
        .
      </p>
    </div>
  )
}
