/**
 * Homepage cards. A short description of the public repository.
 */

export interface Feature {
  iconName: string
  title: string
  summary: string
  detail: string
  image: string
}

export const FEATURES: Feature[] = [
  {
    iconName: "ShieldCheck",
    title: "Know where answers come from",
    summary: "Every answer includes inline citations so you can see which document, and which passage, backs each claim.",
    detail: "Streaming claim verification with verified, partial, and refuted outcomes. Click a footnote for the source and the reasoning.",
    image: "/badge-verification.jpg",
  },
  {
    iconName: "Network",
    title: "Explore your knowledge as a map",
    summary: "Constellation shows entities and clusters you can zoom and drill into.",
    detail: "A force-layout map of the corpus: hubs, domains, and neighbors, with a wiki page behind a node.",
    image: "/badge-classrag.jpg",
  },
  {
    iconName: "BookOpen",
    title: "A wiki that accumulates",
    summary: "Readable entity pages grow from your sources. Browse by domain, open an article, return later.",
    detail: "Wiki entities with a summary, co-mentions, references, and a verification status. Pages refresh as sources update.",
    image: "/badge-agents.jpg",
  },
  {
    iconName: "Activity",
    title: "Disclosed TrustScore",
    summary: "A single score with the methodology in the open: the components, and what a drop means.",
    detail: "A straight mean of measured components, including retrieval, memory recall, verification coverage, and preservation health. No learned weights.",
    image: "/badge-zerotrust.jpg",
  },
  {
    iconName: "Layers",
    title: "Finds the right part of your documents",
    summary: "A question searches the relevant sections across your files, including when the answer spans more than one document.",
    detail: "Hybrid keyword and vector search, with a cross-encoder rerank. Retrieval depth follows the question.",
    image: "/badge-rag.jpg",
  },
  {
    iconName: "Bot",
    title: "Works with the model you choose",
    summary: "Use a hosted model, or run a local one. The corpus stays on the machine either way.",
    detail: "The pipeline can run against a local model. A hosted model is optional, and only the chosen context is sent.",
    image: "/badge-byom.jpg",
  },
  {
    iconName: "Lock",
    title: "Your knowledge stores stay on your device",
    summary: "Self-hosted by design. Telemetry is off unless you turn it on.",
    detail: "Docker stack with Chroma, Neo4j, and Redis on your machine. Optional encryption at rest. Source-available under FSL-1.1-ALv2.",
    image: "/badge-secure.jpg",
  },
]
