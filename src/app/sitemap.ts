import type { MetadataRoute } from "next"

import { WORK } from "@/lib/work"

const BASE_URL = "https://cerid.ai"

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    { url: BASE_URL, lastModified: new Date(), changeFrequency: "yearly", priority: 1.0 },
    { url: `${BASE_URL}/work`, lastModified: new Date(), changeFrequency: "yearly", priority: 0.7 },
    ...WORK.map((piece) => ({
      url: `${BASE_URL}/work/${piece.slug}`,
      lastModified: new Date(),
      changeFrequency: "yearly" as const,
      priority: 0.5,
    })),
    { url: `${BASE_URL}/features`, lastModified: new Date(), changeFrequency: "yearly", priority: 0.6 },
    { url: `${BASE_URL}/contact`, lastModified: new Date(), changeFrequency: "yearly", priority: 0.8 },
    { url: `${BASE_URL}/security`, lastModified: new Date(), changeFrequency: "yearly", priority: 0.4 },
    { url: `${BASE_URL}/changelog`, lastModified: new Date(), changeFrequency: "yearly", priority: 0.3 },
  ]
}
