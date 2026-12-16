import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// cross-spawn 7.0.0 - 7.1.0 is affected by GHSA-ghv9-86vm-4v8m,
// GHSA-m6qr-m48x-3xhh and GHSA-w3gc-668g-rf8f (critical).
const PATCHED_MIN = [7, 1, 1];

function parse(v: string): number[] {
  return v.split("-")[0].split(".").map(Number);
}

function atLeast(v: string, min: number[]): boolean {
  const p = parse(v);
  for (let i = 0; i < min.length; i++) {
    if (p[i] !== min[i]) return p[i] > min[i];
  }
  return true;
}

test("every cross-spawn in package-lock.json is at or above 7.1.1", () => {
  const lock = JSON.parse(
    readFileSync(new URL("../../package-lock.json", import.meta.url), "utf8"),
  ) as { packages: Record<string, { version?: string }> };
  const entries = Object.entries(lock.packages).filter(([path]) =>
    path.endsWith("node_modules/cross-spawn"),
  );
  assert.ok(entries.length > 0, "expected at least one cross-spawn entry");
  for (const [path, { version }] of entries) {
    assert.ok(version, `${path} has no version`);
    assert.ok(
      atLeast(version, PATCHED_MIN),
      `${path} is ${version}, below patched 7.1.1`,
    );
  }
});
