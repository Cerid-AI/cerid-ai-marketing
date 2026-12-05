import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { WORK, workBySlug } from "./work.ts"

const PUBLIC_REPOS = {
  cerid: "https://github.com/Cerid-AI/cerid-ai",
  quenchforge: "https://github.com/Cerid-AI/quenchforge",
} as const

const ALLOWED_HREFS = new Set<string>([
  PUBLIC_REPOS.cerid,
  PUBLIC_REPOS.quenchforge,
  "https://finance.cerid.ai",
])

const LEAK_MARKERS = ["stripe", "pricing", "/Users/", "sunrunner"]

describe("public work shelf", () => {
  it("lists only the three pieces a stranger can already open", () => {
    assert.deepEqual(
      WORK.map((piece) => piece.slug),
      ["cerid", "quenchforge", "finance"],
    )
  })

  it("points repositories at the public GitHub trees and the book at the demo", () => {
    const cerid = workBySlug("cerid")
    const quenchforge = workBySlug("quenchforge")
    const finance = workBySlug("finance")
    assert.ok(cerid)
    assert.ok(quenchforge)
    assert.ok(finance)

    assert.equal(cerid.href, PUBLIC_REPOS.cerid)
    assert.equal(cerid.hrefLabel, "View the repository")
    assert.equal(quenchforge.href, PUBLIC_REPOS.quenchforge)
    assert.equal(quenchforge.hrefLabel, "View the repository")
    assert.equal(finance.href, "https://finance.cerid.ai")
    assert.equal(finance.hrefLabel, "Open the demo")
    assert.equal(finance.source, null)
  })

  it("gives each piece three sentences and one concrete note", () => {
    for (const piece of WORK) {
      assert.equal(piece.sentences.length, 3)
      for (const sentence of piece.sentences) {
        assert.equal(sentence.endsWith("."), true, piece.slug)
        assert.ok(sentence.length > 20, piece.slug)
      }
      assert.equal(piece.concrete.endsWith("."), true, piece.slug)
      assert.ok(piece.concrete.length > 20, piece.slug)
    }
  })

  it("allows only the three public links, and no price or household path", () => {
    for (const piece of WORK) {
      assert.equal(ALLOWED_HREFS.has(piece.href), true, piece.slug)
      if (piece.source !== null) {
        assert.equal(piece.source, piece.href)
        assert.equal(piece.source.startsWith("https://github.com/Cerid-AI/"), true)
      }
    }
    const blob = JSON.stringify(WORK).toLowerCase()
    for (const marker of LEAK_MARKERS) {
      assert.equal(blob.includes(marker.toLowerCase()), false, marker)
    }
    assert.deepEqual(
      WORK.filter((piece) => piece.source === null).map((piece) => piece.slug),
      ["finance"],
    )
  })
})
