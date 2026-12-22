import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

// fnd-7cea3b838f6129718f4f64c8: next below 16.4.5 is affected by
// GHSA-7qx7-33qx-rqx2, GHSA-f3mh-rxg3-f5g2, GHSA-mfr8-8qww-v76h,
// GHSA-pc58-hwjq-p385, GHSA-rhh4-g77r-r9qj, GHSA-vc7v-qv4w-wrv8 and
// GHSA-vvgp-ww4w-46vf.
const PATCHED_MIN = [16, 4, 5];

function parse(v: string): number[] {
  return v.split("-")[0].split(".").map(Number);
}

function atLeast(v: string, min: number[]): boolean {
  const p = parse(v);
  for (let i = 0; i < min.length; i++) {
    if (p[i] !== min[i]) return p[i] > min[i];
  }
  // A prerelease of the minimum sorts below it.
  return !v.includes("-");
}

test("fnd-7cea3b838f6129718f4f64c8: every next in package-lock.json is at or above 16.4.5 and below 17.0.0", () => {
  const lock = JSON.parse(
    readFileSync(new URL("../../package-lock.json", import.meta.url), "utf8"),
  ) as { packages: Record<string, { version?: string }> };
  const entries = Object.entries(lock.packages).filter(
    ([path]) =>
      path === "node_modules/next" || path.endsWith("/node_modules/next"),
  );
  assert.ok(entries.length > 0, "expected at least one next entry");
  for (const [path, { version }] of entries) {
    assert.ok(version, `${path} has no version`);
    assert.ok(
      atLeast(version, PATCHED_MIN),
      `${path} is ${version}, below patched 16.4.5`,
    );
    assert.ok(parse(version)[0] < 17, `${path} is ${version}, not below 17.0.0`);
  }
});
