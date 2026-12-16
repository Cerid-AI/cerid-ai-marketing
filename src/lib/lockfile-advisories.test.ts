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

// fnd-106ed65e0c4ffdc5a6be90fb: hono below 4.13.16 is affected by
// GHSA-3gg2-335m-rxc6, GHSA-46wx-v44x-9hh2, GHSA-4h7h-rv7c-7m2v,
// GHSA-4m76-xfj5-7975 and GHSA-h7mg-cq63-vhpq.
test("fnd-106ed65e0c4ffdc5a6be90fb: node_modules/hono is at or above 4.13.16 and below 5.0.0", () => {
  const lock = JSON.parse(
    readFileSync(new URL("../../package-lock.json", import.meta.url), "utf8"),
  ) as { packages: Record<string, { version?: string }> };
  const version = lock.packages["node_modules/hono"]?.version;
  assert.ok(version, "node_modules/hono has no version");
  assert.ok(
    atLeast(version, [4, 13, 16]),
    `node_modules/hono is ${version}, below patched 4.13.16`,
  );
  assert.ok(parse(version)[0] < 5, `node_modules/hono is ${version}, not below 5.0.0`);
});
