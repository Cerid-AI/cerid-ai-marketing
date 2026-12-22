import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

type Version = [number, number, number];
type Range = { package: string; ids: string[]; from: Version; below: Version };

// Affected windows, `from` inclusive and `below` exclusive. A package that is not installed is not affected.
const AFFECTED: Range[] = [
  { package: "cross-spawn", ids: ["GHSA-ghv9-86vm-4v8m", "GHSA-m6qr-m48x-3xhh", "GHSA-w3gc-668g-rf8f"], from: [7, 0, 0], below: [7, 1, 1] },
  { package: "hono", ids: ["GHSA-3gg2-335m-rxc6", "GHSA-fchq-xxfc-3c5m"], from: [0, 0, 0], below: [4, 13, 26] },
  { package: "@hono/node-server", ids: ["GHSA-jpvv-r467-5p4w"], from: [0, 0, 0], below: [2, 1, 6] },
  { package: "minimatch", ids: ["GHSA-g3hv-75wg-m249", "GHSA-c859-jr93-m5j4"], from: [7, 0, 0], below: [11, 0, 8] },
  { package: "glob", ids: ["GHSA-3g3m-2fjr-6pw4"], from: [9, 0, 0], below: [13, 0, 7] },
  { package: "glob", ids: ["GHSA-3g3m-2fjr-6pw4"], from: [14, 0, 0], below: [14, 0, 2] },
  { package: "glob", ids: ["GHSA-qxr8-q827-836c"], from: [13, 0, 5], below: [14, 0, 6] },
  { package: "postcss-selector-parser", ids: ["GHSA-67xj-gfww-g738"], from: [7, 0, 0], below: [7, 1, 8] },
  { package: "semver", ids: ["GHSA-rfgr-cjwv-66j6"], from: [6, 0, 0], below: [6, 3, 2] },
  { package: "semver", ids: ["GHSA-rfgr-cjwv-66j6"], from: [7, 0, 0], below: [7, 8, 6] },
  { package: "terser", ids: ["GHSA-6jpm-p5cq-9q44"], from: [5, 0, 0], below: [5, 51, 3] },
];

function parse(version: string): Version {
  const parts = version.split("-")[0].split(".").map(Number);
  assert.ok(parts.length === 3 && parts.every(Number.isInteger), `unreadable version ${version}`);
  return parts as Version;
}

function atLeast(version: Version, min: Version): boolean {
  for (let i = 0; i < 3; i++) if (version[i] !== min[i]) return version[i] > min[i];
  return true;
}

function affectedIds(name: string, version: string): string[] {
  const v = parse(version);
  return AFFECTED.filter((r) => r.package === name && atLeast(v, r.from) && !atLeast(v, r.below)).flatMap((r) => r.ids);
}

test("no locked package is inside a known advisory's range", () => {
  const lock = JSON.parse(readFileSync(new URL("../../package-lock.json", import.meta.url), "utf8")) as {
    packages: Record<string, { version?: string }>;
  };
  const names = new Set(AFFECTED.map((r) => r.package));
  let checked = 0;
  for (const [path, { version }] of Object.entries(lock.packages)) {
    const name = path.split("node_modules/").pop() ?? "";
    if (!names.has(name)) continue;
    assert.ok(version, `${path} has no version`);
    assert.deepEqual(affectedIds(name, version), [], `${path} is ${version}`);
    checked++;
  }
  assert.ok(checked > 0, "no listed package was found in package-lock.json");
});

test("the ranges include their lower bound and exclude the fix", () => {
  assert.deepEqual(affectedIds("semver", "6.3.1"), ["GHSA-rfgr-cjwv-66j6"]);
  assert.deepEqual(affectedIds("semver", "6.3.2"), []);
  assert.deepEqual(affectedIds("minimatch", "3.1.5"), []);
  assert.deepEqual(affectedIds("glob", "13.0.6"), ["GHSA-3g3m-2fjr-6pw4", "GHSA-qxr8-q827-836c"]);
});
