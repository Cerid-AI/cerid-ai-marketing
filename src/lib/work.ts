/**
 * The public shelf. A piece appears here only when a stranger can already
 * open it. Private repositories stay off this list.
 */

export interface WorkPiece {
  slug: string
  title: string
  kicker: string
  sentences: readonly [string, string, string]
  concrete: string
  href: string
  hrefLabel: string
  /** Public git URL. Null when the source stays unpublished. */
  source: string | null
}

export const WORK = [
  {
    slug: "cerid",
    title: "Cerid",
    kicker: "Knowledge companion",
    sentences: [
      "Cerid is a self-hosted knowledge companion for files you keep.",
      "An answer comes back with the passage behind each claim.",
      "The public repository is source-available under FSL-1.1-ALv2.",
    ],
    concrete: "Clone the repository and run the setup script. There is no account.",
    href: "https://github.com/Cerid-AI/cerid-ai",
    hrefLabel: "View the repository",
    source: "https://github.com/Cerid-AI/cerid-ai",
  },
  {
    slug: "quenchforge",
    title: "Quenchforge",
    kicker: "Local inference",
    sentences: [
      "Quenchforge is one signed binary for local chat, embeddings, reranking, and speech on a Mac.",
      "It serves the Ollama and OpenAI HTTP APIs on port 11434.",
      "The public repository is Apache-2.0.",
    ],
    concrete:
      "On Intel Macs with AMD discrete GPUs, Quenchforge gates the llama.cpp kernels that otherwise emit wrong tokens.",
    href: "https://github.com/Cerid-AI/quenchforge",
    hrefLabel: "View the repository",
    source: "https://github.com/Cerid-AI/quenchforge",
  },
  {
    slug: "finance",
    title: "Finance",
    kicker: "Synthetic book",
    sentences: [
      "The finance demo is a dashboard of cash, holdings, and a budget.",
      "Every figure on it is synthetic.",
      "The code behind the demo stays unpublished.",
    ],
    concrete: "The demo runs on synthetic data, and it does not connect to a bank.",
    href: "https://finance.cerid.ai",
    hrefLabel: "Open the demo",
    source: null,
  },
] as const satisfies readonly WorkPiece[]

export function workBySlug(slug: string): WorkPiece | undefined {
  return WORK.find((piece) => piece.slug === slug)
}
