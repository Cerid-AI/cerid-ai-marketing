import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { describe, it } from "node:test";

import {
  createReport,
  findManifests,
  runSafely,
} from "./audit-deps.mjs";

const NOW = new Date("2026-12-12T10:00:00Z");
const SEVERITIES = new Set(["critical", "high", "medium", "low", "unknown"]);

function validateReport(report) {
  const errors = [];
  if (!report || typeof report !== "object" || Array.isArray(report)) {
    return ["report is not an object"];
  }
  for (const key of ["repo", "ran_at", "tool", "ok", "advisories"]) {
    if (!(key in report)) errors.push(`missing ${key}`);
  }
  if (typeof report.repo !== "string" || report.repo.trim() === "") errors.push("repo must be a non-empty string");
  if (typeof report.ran_at !== "string" || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/.test(report.ran_at)) {
    errors.push("ran_at must be a UTC timestamp without milliseconds");
  }
  if (!Array.isArray(report.tool) || report.tool.length === 0) {
    errors.push("tool must be a non-empty array");
  } else {
    for (const tool of report.tool) {
      if (!tool || typeof tool !== "object" || Array.isArray(tool)) {
        errors.push("tool entry must be an object");
        continue;
      }
      if (typeof tool.name !== "string" || tool.name.trim() === "") errors.push("tool.name must be a non-empty string");
      if (tool.name !== "npm audit") errors.push('tool.name must be "npm audit"');
      if (typeof tool.version !== "string" || tool.version.trim() === "") {
        errors.push("tool.version must be a non-empty string");
      }
    }
  }
  if (typeof report.ok !== "boolean") errors.push("ok must be a boolean");
  if (report.ok) {
    if ("reason" in report) errors.push("reason must be absent when ok is true");
  } else if (typeof report.reason !== "string" || report.reason.trim() === "") {
    errors.push("reason must be a non-empty string when ok is false");
  }
  if (!Array.isArray(report.advisories)) {
    errors.push("advisories must be an array");
  } else {
    for (const advisory of report.advisories) {
      if (!advisory || typeof advisory !== "object" || Array.isArray(advisory)) {
        errors.push("advisory must be an object");
        continue;
      }
      for (const key of ["id", "aliases", "package", "version", "severity", "fixed_in", "manifest"]) {
        if (!(key in advisory)) errors.push(`advisory missing ${key}`);
      }
      if (typeof advisory.id !== "string" || advisory.id.trim() === "") errors.push("advisory.id must be a non-empty string");
      if (!Array.isArray(advisory.aliases) || advisory.aliases.some((alias) => typeof alias !== "string")) {
        errors.push("advisory.aliases must be an array of strings");
      }
      if (typeof advisory.package !== "string") errors.push("advisory.package must be a string");
      if (typeof advisory.version !== "string") errors.push("advisory.version must be a string");
      if (!SEVERITIES.has(advisory.severity)) errors.push(`advisory.severity is not an enum value: ${advisory.severity}`);
      if (!Array.isArray(advisory.fixed_in) || advisory.fixed_in.some((version) => typeof version !== "string")) {
        errors.push("advisory.fixed_in must be an array of strings");
      }
      if (typeof advisory.manifest !== "string" || advisory.manifest.trim() === "") {
        errors.push("advisory.manifest must be a non-empty string");
      }
      if ("accepted" in advisory) {
        const accepted = advisory.accepted;
        if (!accepted || typeof accepted !== "object" || Array.isArray(accepted)) {
          errors.push("advisory.accepted must be an object");
        } else {
          if (typeof accepted.reason_ref !== "string" || accepted.reason_ref.trim() === "") {
            errors.push("advisory.accepted.reason_ref must be a non-empty string");
          }
          if (typeof accepted.reeval !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(accepted.reeval)) {
            errors.push("advisory.accepted.reeval must be YYYY-MM-DD");
          }
        }
      }
    }
  }
  return errors;
}

function assertValid(report) {
  assert.deepEqual(validateReport(report), []);
}

function npmResult(overrides) {
  return {
    stdout: "",
    stderr: "",
    code: 0,
    signal: null,
    error: null,
    timedOut: false,
    ...overrides,
  };
}

function manifest(lockfile = { packages: {} }) {
  return {
    manifest: "package-lock.json",
    dir: "/repo",
    lockfile,
  };
}

function baseOptions(overrides) {
  return {
    repo: "marketing",
    now: NOW,
    npmVersion: "10.9.3",
    suppressionText: JSON.stringify({ entries: [] }),
    sleep: async () => {},
    manifests: [manifest()],
    runNpm: async () => npmResult({ stdout: JSON.stringify({ vulnerabilities: {} }) }),
    ...overrides,
  };
}

function suppression(entry) {
  return JSON.stringify({ entries: [entry] });
}

const REACH = "Imported by src/app/layout.tsx. Bounded to the build graph, not request input. Residual is a dev-time advisory only.";

describe("crashed tool", () => {
  it("reports ok:false when npm is missing", async () => {
    const report = await createReport(baseOptions({
      runNpm: async () => npmResult({
        code: null,
        error: Object.assign(new Error("spawn npm ENOENT"), { code: "ENOENT" }),
      }),
    }));
    assert.equal(report.ok, false);
    assert.match(report.reason, /ENOENT/);
    assert.equal(report.advisories.length, 0);
    assertValid(report);
  });

  it("reports ok:false when npm audit exits with a status other than 0 or 1", async () => {
    const report = await createReport(baseOptions({
      runNpm: async () => npmResult({ code: 2, stdout: "{}" }),
    }));
    assert.equal(report.ok, false);
    assert.match(report.reason, /status 2/);
    assertValid(report);
  });

  it("reports ok:false when npm audit stdout is not JSON", async () => {
    const report = await createReport(baseOptions({
      runNpm: async () => npmResult({ code: 1, stdout: "npm warn not json" }),
    }));
    assert.equal(report.ok, false);
    assert.match(report.reason, /not JSON/);
    assertValid(report);
  });

  it("retries an error object three times and then reports ok:false", async () => {
    let calls = 0;
    const report = await createReport(baseOptions({
      runNpm: async () => {
        calls += 1;
        return npmResult({
          code: 1,
          stdout: JSON.stringify({ error: { code: "EAI_AGAIN", summary: "registry down" } }),
        });
      },
    }));
    assert.equal(calls, 3);
    assert.equal(report.ok, false);
    assert.match(report.reason, /EAI_AGAIN/);
    assert.match(report.reason, /3 attempts/);
    assertValid(report);
  });

  it("keeps a finished audit when an earlier attempt was a registry error", async () => {
    let calls = 0;
    const report = await createReport(baseOptions({
      runNpm: async () => {
        calls += 1;
        if (calls < 3) {
          return npmResult({
            code: 1,
            stdout: JSON.stringify({ error: { code: "ECONNRESET" } }),
          });
        }
        return npmResult({
          code: 0,
          stdout: JSON.stringify({ vulnerabilities: {} }),
        });
      },
    }));
    assert.equal(calls, 3);
    assert.equal(report.ok, true);
    assert.equal("reason" in report, false);
    assertValid(report);
  });

  it("still returns one report when the script throws", async () => {
    const report = await runSafely(
      () => createReport(baseOptions({ now: new Date(NaN) })),
      "marketing",
    );
    assert.equal(report.ok, false);
    assert.match(report.reason, /crashed/);
    assert.equal(report.repo, "marketing");
    assertValid(report);
  });
});

describe("suppressions", () => {
  const via = {
    source: 1,
    name: "left-pad",
    url: "https://github.com/advisories/GHSA-aaaa-bbbb-cccc",
    severity: "high",
    range: "<1.4.0",
  };
  const optionsFor = (entry, extra = {}) => baseOptions({
    suppressionText: suppression(entry),
    manifests: [manifest({ packages: { "node_modules/left-pad": { version: "1.3.0" } } })],
    runNpm: async () => npmResult({
      code: 1,
      stdout: JSON.stringify({
        vulnerabilities: {
          "left-pad": { name: "left-pad", severity: "high", via: [via], fixAvailable: false },
        },
      }),
    }),
    ...extra,
  });

  it("keeps a lapsed accepted entry on its advisory", async () => {
    const report = await createReport(optionsFor({
      id: "GHSA-aaaa-bbbb-cccc",
      package: "Left-Pad",
      reach_case: REACH,
      reeval: "2020-01-15",
      reason_ref: "security/accepted-advisories.json#GHSA-aaaa-bbbb-cccc",
    }));
    assert.equal(report.ok, true);
    assert.equal("reason" in report, false);
    assert.equal(report.advisories.length, 1);
    assert.deepEqual(report.advisories[0].accepted, {
      reason_ref: "security/accepted-advisories.json#GHSA-aaaa-bbbb-cccc",
      reeval: "2020-01-15",
    });
    assertValid(report);
  });

  it("rejects an entry whose reeval is more than 90 days out and keeps the finding", async () => {
    const report = await createReport(optionsFor({
      id: "GHSA-aaaa-bbbb-cccc",
      package: "left-pad",
      reach_case: REACH,
      reeval: "2027-03-13",
      reason_ref: "security/accepted-advisories.json#GHSA-aaaa-bbbb-cccc",
    }));
    assert.equal(report.ok, false);
    assert.match(report.reason, /GHSA-aaaa-bbbb-cccc/);
    assert.match(report.reason, /more than 90 days/);
    assert.equal(report.advisories.length, 1);
    assert.equal("accepted" in report.advisories[0], false);
    assert.equal(report.advisories[0].severity, "high");
    assertValid(report);
  });

  it("accepts an entry whose reeval is exactly 90 days out", async () => {
    const report = await createReport(optionsFor({
      id: "GHSA-aaaa-bbbb-cccc",
      package: "left-pad",
      reach_case: REACH,
      reeval: "2027-03-12",
      reason_ref: "security/accepted-advisories.json#GHSA-aaaa-bbbb-cccc",
    }));
    assert.equal(report.ok, true);
    assert.equal(report.advisories[0].accepted.reeval, "2027-03-12");
    assertValid(report);
  });

  it("fails closed when the suppression file is missing and keeps findings", async () => {
    const report = await createReport(optionsFor(null, { suppressionText: null }));
    assert.equal(report.ok, false);
    assert.match(report.reason, /missing/);
    assert.equal(report.advisories.length, 1);
    assertValid(report);
  });

  it("fails closed when the suppression file is unparseable", async () => {
    const report = await createReport(optionsFor(null, { suppressionText: "{" }));
    assert.equal(report.ok, false);
    assert.match(report.reason, /unparseable/);
    assertValid(report);
  });
});

describe("recorded npm audit fixture", () => {
  const fixture = {
    auditReportVersion: 2,
    vulnerabilities: {
      semver: {
        name: "semver",
        severity: "high",
        via: [
          {
            source: 1097683,
            name: "semver",
            dependency: "semver",
            title: "semver vulnerable to Regular Expression Denial of Service (CVE-2022-25883)",
            url: "https://github.com/advisories/GHSA-c2qf-rxjj-qqgw",
            severity: "moderate",
            range: "<7.5.2",
          },
          "transitive-pointer",
        ],
        fixAvailable: { name: "semver", version: "7.5.2", isSemVerMajor: false },
      },
      "nested-parent": {
        name: "nested-parent",
        severity: "high",
        via: [
          {
            source: 1097683,
            name: "semver",
            title: "CVE-2022-25883 again",
            url: "https://github.com/advisories/GHSA-c2qf-rxjj-qqgw",
            severity: "moderate",
            range: "<7.5.2",
          },
        ],
        fixAvailable: false,
      },
      "left-pad": {
        name: "left-pad",
        severity: "critical",
        via: [
          {
            source: 999001,
            name: "left-pad",
            title: "Prototype pollution",
            url: "https://example.com/advisory/999001",
            severity: "critical",
            range: "<=1.3.0",
            cves: ["CVE-2099-0001"],
          },
        ],
        fixAvailable: { name: "left-pad", version: "1.4.0", isSemVerMajor: true },
      },
      mystery: {
        name: "mystery",
        severity: "critical",
        via: [
          {
            source: 42,
            name: "mystery",
            url: "not-a-ghsa",
            severity: "info",
            range: "<0.0.1",
          },
        ],
        fixAvailable: true,
      },
      weird: {
        name: "weird",
        severity: "low",
        via: [
          {
            source: "GHSA-not-from-url",
            name: "weird",
            severity: "whatever",
            range: "*",
          },
        ],
        fixAvailable: { name: "other-pkg", version: "9.9.9" },
      },
      "only-nested": {
        name: "only-nested",
        severity: "low",
        via: [
          {
            source: 7,
            name: "not-hoisted",
            url: "https://github.com/advisories/GHSA-aaaa-bbbb-cccc",
            severity: "low",
            range: "<3.0.0",
          },
        ],
        fixAvailable: { name: "not-hoisted", version: "3.0.0" },
      },
    },
  };

  const lockfile = {
    packages: {
      "": { name: "marketing", version: "0.1.0" },
      "node_modules/semver": { version: "7.5.1" },
      "node_modules/left-pad": { version: "1.3.0" },
      "node_modules/mystery": { version: "0.0.0" },
      "node_modules/weird": { version: "1.0.0" },
    },
  };

  it("validates a report built from a recorded audit, including exit code 1", async () => {
    const report = await createReport(baseOptions({
      manifests: [manifest(lockfile)],
      runNpm: async () => npmResult({ code: 1, stdout: JSON.stringify(fixture) }),
    }));
    assert.equal(report.ok, true);
    assert.equal(report.repo, "marketing");
    assert.equal(report.ran_at, "2026-12-12T10:00:00Z");
    assert.deepEqual(report.tool, [{ name: "npm audit", version: "10.9.3" }]);
    assert.equal(report.advisories.length, 5);
    assert.deepEqual(
      report.advisories.map((advisory) => advisory.package),
      ["left-pad", "mystery", "not-hoisted", "semver", "weird"],
    );
    const semver = report.advisories.find((advisory) => advisory.package === "semver");
    assert.equal(semver.id, "GHSA-c2qf-rxjj-qqgw");
    assert.deepEqual(semver.aliases, ["CVE-2022-25883"]);
    assert.equal(semver.version, "7.5.1");
    assert.equal(semver.severity, "medium");
    assert.deepEqual(semver.fixed_in, ["7.5.2"]);
    assert.equal(semver.manifest, "package-lock.json");

    const leftPad = report.advisories.find((advisory) => advisory.package === "left-pad");
    assert.equal(leftPad.id, "999001");
    assert.deepEqual(leftPad.aliases, ["CVE-2099-0001"]);
    assert.equal(leftPad.severity, "critical");
    assert.deepEqual(leftPad.fixed_in, ["1.4.0"]);

    const mystery = report.advisories.find((advisory) => advisory.package === "mystery");
    assert.equal(mystery.id, "42");
    assert.equal(mystery.severity, "low");
    assert.deepEqual(mystery.fixed_in, ["0.0.1"]);
    assert.deepEqual(mystery.aliases, []);

    const weird = report.advisories.find((advisory) => advisory.package === "weird");
    assert.equal(weird.id, "GHSA-not-from-url");
    assert.equal(weird.severity, "unknown");
    assert.deepEqual(weird.fixed_in, []);

    const nested = report.advisories.find((advisory) => advisory.package === "not-hoisted");
    assert.equal(nested.version, "<3.0.0");
    assert.equal(nested.id, "GHSA-aaaa-bbbb-cccc");
    assert.deepEqual(nested.fixed_in, ["3.0.0"]);

    assert.equal(
      report.advisories.some((advisory) => advisory.package === "transitive-pointer"),
      false,
    );
    assertValid(report);
  });

  it("validates the crash reports from a missing tool, a bad exit, non-JSON, and a registry error", async () => {
    const crashed = [
      await createReport(baseOptions({
        runNpm: async () => npmResult({
          code: null,
          error: Object.assign(new Error("spawn npm ENOENT"), { code: "ENOENT" }),
        }),
      })),
      await createReport(baseOptions({
        runNpm: async () => npmResult({ code: 127, stdout: "" }),
      })),
      await createReport(baseOptions({
        runNpm: async () => npmResult({ code: 1, stdout: "nope" }),
      })),
      await createReport(baseOptions({
        runNpm: async () => npmResult({
          code: 1,
          stdout: JSON.stringify({ error: { code: "ENOTFOUND" } }),
        }),
      })),
      await runSafely(() => createReport(baseOptions({ now: new Date(NaN) })), "marketing"),
    ];
    for (const report of crashed) {
      assert.equal(report.ok, false);
      assertValid(report);
    }
  });
});

describe("manifest discovery", () => {
  it("reads every package-lock.json outside node_modules and .next", () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), "audit-deps-"));
    try {
      fs.mkdirSync(path.join(root, "node_modules", "pkg"), { recursive: true });
      fs.writeFileSync(path.join(root, "node_modules", "pkg", "package-lock.json"), "{}");
      fs.mkdirSync(path.join(root, ".next"), { recursive: true });
      fs.writeFileSync(path.join(root, ".next", "package-lock.json"), "{}");
      fs.mkdirSync(path.join(root, "apps", "web"), { recursive: true });
      fs.writeFileSync(path.join(root, "package-lock.json"), "{\"packages\":{}}");
      fs.writeFileSync(path.join(root, "apps", "web", "package-lock.json"), "{\"packages\":{}}");
      const found = findManifests(root).map((item) => item.manifest);
      assert.deepEqual(found, ["apps/web/package-lock.json", "package-lock.json"]);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
});
