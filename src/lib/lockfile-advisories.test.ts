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

// fnd-6212a3d433dc84e22a692e43: @hono/node-server below 2.1.6 is affected by
// GHSA-jpvv-r467-5p4w. The parent range (@modelcontextprotocol/sdk) is
// ^1.19.9 || ^2.0.5, so the pin stays on 2.x.
test("fnd-6212a3d433dc84e22a692e43: every @hono/node-server is at or above 2.1.6 and below 3.0.0 (GHSA-jpvv-r467-5p4w)", () => {
  const lock = JSON.parse(
    readFileSync(new URL("../../package-lock.json", import.meta.url), "utf8"),
  ) as { packages: Record<string, { version?: string }> };
  const entries = Object.entries(lock.packages).filter(([path]) =>
    path.endsWith("node_modules/@hono/node-server"),
  );
  assert.ok(entries.length > 0, "expected at least one @hono/node-server entry");
  for (const [path, { version }] of entries) {
    assert.ok(version, `${path} has no version`);
    assert.ok(
      atLeast(version, [2, 1, 6]),
      `${path} is ${version}, below patched 2.1.6 (GHSA-jpvv-r467-5p4w)`,
    );
    assert.ok(parse(version)[0] < 3, `${path} is ${version}, not below 3.0.0`);
  }
});

// fnd-ddc2d3802270033d1888ccef: minimatch 7.4.0 to 11.0.7 is affected by
// GHSA-c859-jr93-m5j4; 11.0.8 is the only fix. Affected copies must be listed
// here and covered by a time-boxed entry in security/accepted-advisories.json.
const ACCEPTED_MINIMATCH_PATHS = [
  "node_modules/@ts-morph/common/node_modules/minimatch",
  "node_modules/@typescript-eslint/typescript-estree/node_modules/minimatch",
];

test("fnd-ddc2d3802270033d1888ccef: every affected minimatch is accepted and unexpired (GHSA-c859-jr93-m5j4)", () => {
  const lock = JSON.parse(
    readFileSync(new URL("../../package-lock.json", import.meta.url), "utf8"),
  ) as { packages: Record<string, { version?: string }> };
  const accepted = JSON.parse(
    readFileSync(
      new URL("../../security/accepted-advisories.json", import.meta.url),
      "utf8",
    ),
  ) as { entries: { id: string; package: string; reeval: string }[] };
  const entries = Object.entries(lock.packages).filter(([path]) =>
    path.endsWith("node_modules/minimatch"),
  );
  assert.ok(entries.length > 0, "expected at least one minimatch entry");
  const today = new Date().toISOString().slice(0, 10);
  for (const [path, { version }] of entries) {
    assert.ok(version, `${path} has no version`);
    const affected = atLeast(version, [7, 4, 0]) && !atLeast(version, [11, 0, 8]);
    if (!affected) continue;
    assert.ok(
      ACCEPTED_MINIMATCH_PATHS.includes(path),
      `${path} is ${version}, affected by GHSA-c859-jr93-m5j4 and not in ACCEPTED_MINIMATCH_PATHS`,
    );
    const entry = accepted.entries.find(
      (e) => e.id === "GHSA-c859-jr93-m5j4" && e.package === "minimatch",
    );
    assert.ok(
      entry,
      `${path} is ${version}: no GHSA-c859-jr93-m5j4 entry in security/accepted-advisories.json`,
    );
    assert.ok(
      entry.reeval >= today,
      `${path} is ${version}: GHSA-c859-jr93-m5j4 reeval ${entry.reeval} is before today ${today}`,
    );
  }
});

// fnd-99f7882683acc9200b386a82: glob is affected by GHSA-3g3m-2fjr-6pw4
// (9.0.0 to below 13.0.7, and 14.0.0 to below 14.0.2) and GHSA-qxr8-q827-836c
// (13.0.5 to below 14.0.6).
const AFFECTED_GLOB = [
  { id: "GHSA-3g3m-2fjr-6pw4", from: [9, 0, 0], below: [13, 0, 7] },
  { id: "GHSA-3g3m-2fjr-6pw4", from: [14, 0, 0], below: [14, 0, 2] },
  { id: "GHSA-qxr8-q827-836c", from: [13, 0, 5], below: [14, 0, 6] },
];

test("fnd-99f7882683acc9200b386a82: every node_modules/glob is outside GHSA-3g3m-2fjr-6pw4 and GHSA-qxr8-q827-836c", () => {
  const lock = JSON.parse(
    readFileSync(new URL("../../package-lock.json", import.meta.url), "utf8"),
  ) as { packages: Record<string, { version?: string }> };
  const entries = Object.entries(lock.packages).filter(([path]) =>
    path.endsWith("node_modules/glob"),
  );
  assert.ok(entries.length > 0, "expected at least one glob entry");
  for (const [path, { version }] of entries) {
    assert.ok(version, `${path} has no version`);
    const hits = AFFECTED_GLOB.filter(
      (r) => atLeast(version, r.from) && !atLeast(version, r.below),
    ).map((r) => r.id);
    assert.deepEqual(hits, [], `${path} is ${version}, affected by ${hits.join(", ")}`);
  }
});
