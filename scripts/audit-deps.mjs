#!/usr/bin/env node
// Dependency-audit report. One JSON object on stdout. No network inside tests:
// the npm spawn is injected through createReport({ runNpm }).

import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from "node:url";

export const AUDIT_TIMEOUT_MS = 300_000;
export const AUDIT_ATTEMPTS = 3;
const BACKOFF_MS = [1000, 2000];
const GHSA_RE = /GHSA-[0-9a-z]{4}-[0-9a-z]{4}-[0-9a-z]{4}/i;
const CVE_RE = /\bCVE-\d{4}-\d{4,}\b/gi;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const TOOL_NAME = "npm audit";
const SUPPRESSION_REL = "security/accepted-advisories.json";

const SKIP_DIRS = new Set(["node_modules", ".next"]);

export function formatRanAt(date) {
  return date.toISOString().replace(/\.\d{3}Z$/, "Z");
}

export function formatToday(date) {
  return date.toISOString().slice(0, 10);
}

export function daysAfter(today, reeval) {
  const [y1, m1, d1] = today.split("-").map(Number);
  const [y2, m2, d2] = reeval.split("-").map(Number);
  const start = Date.UTC(y1, m1 - 1, d1);
  const end = Date.UTC(y2, m2 - 1, d2);
  return Math.round((end - start) / 86_400_000);
}

function isRealDate(value) {
  if (typeof value !== "string" || !DATE_RE.test(value)) return false;
  const [year, month, day] = value.split("-").map(Number);
  const date = new Date(Date.UTC(year, month - 1, day));
  return (
    date.getUTCFullYear() === year &&
    date.getUTCMonth() === month - 1 &&
    date.getUTCDate() === day
  );
}

export function mapSeverity(severity) {
  const value = String(severity ?? "").toLowerCase();
  if (value === "critical" || value === "high" || value === "medium" || value === "low") {
    return value;
  }
  if (value === "moderate") return "medium";
  if (value === "info") return "low";
  return "unknown";
}

export function advisoryId(via) {
  if (via && typeof via.url === "string") {
    const match = via.url.match(GHSA_RE);
    if (match) return match[0];
  }
  if (via && via.source !== undefined && via.source !== null) return String(via.source);
  return "unknown";
}

function walkCves(value, into) {
  if (typeof value === "string") {
    for (const match of value.matchAll(CVE_RE)) into.add(match[0].toUpperCase());
    return;
  }
  if (Array.isArray(value)) {
    for (const item of value) walkCves(item, into);
    return;
  }
  if (value && typeof value === "object") {
    for (const item of Object.values(value)) walkCves(item, into);
  }
}

export function collectCveAliases(via) {
  const found = new Set();
  walkCves(via, found);
  return [...found].sort();
}

function parseVer(version) {
  const match = String(version).match(
    /^v?(\d+)\.(\d+)\.(\d+)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/,
  );
  if (!match) return null;
  return {
    major: Number(match[1]),
    minor: Number(match[2]),
    patch: Number(match[3]),
    pre: match[4] ? match[4].split(".") : null,
  };
}

function cmpIdent(left, right) {
  const leftNum = /^\d+$/.test(left);
  const rightNum = /^\d+$/.test(right);
  if (leftNum && rightNum) return Math.sign(Number(left) - Number(right));
  if (leftNum) return -1;
  if (rightNum) return 1;
  if (left < right) return -1;
  if (left > right) return 1;
  return 0;
}

function cmpVer(left, right) {
  if (left.major !== right.major) return Math.sign(left.major - right.major);
  if (left.minor !== right.minor) return Math.sign(left.minor - right.minor);
  if (left.patch !== right.patch) return Math.sign(left.patch - right.patch);
  if (!left.pre && !right.pre) return 0;
  if (!left.pre) return 1;
  if (!right.pre) return -1;
  const length = Math.max(left.pre.length, right.pre.length);
  for (let i = 0; i < length; i += 1) {
    if (i >= left.pre.length) return -1;
    if (i >= right.pre.length) return 1;
    const cmp = cmpIdent(left.pre[i], right.pre[i]);
    if (cmp) return cmp;
  }
  return 0;
}

function parseComparators(clause) {
  const parts = clause.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return null;
  const comps = [];
  for (const part of parts) {
    const match = part.match(
      /^(<=|>=|<|>|=)?v?(\d+\.\d+\.\d+(?:-[0-9A-Za-z.]+)?)(?:\+[0-9A-Za-z.-]+)?$/,
    );
    if (!match) return null;
    comps.push({ op: match[1] || "=", version: match[2] });
  }
  return comps;
}

function satisfiesComparator(version, comp) {
  const bound = parseVer(comp.version);
  if (!bound) return false;
  const cmp = cmpVer(version, bound);
  if (comp.op === "<") return cmp < 0;
  if (comp.op === "<=") return cmp <= 0;
  if (comp.op === ">") return cmp > 0;
  if (comp.op === ">=") return cmp >= 0;
  return cmp === 0;
}

function satisfiesRange(version, range) {
  const parsed = parseVer(version);
  if (!parsed) return false;
  const clauses = range.split("||").map((clause) => clause.trim()).filter(Boolean);
  return clauses.some((clause) => {
    const comps = parseComparators(clause);
    if (!comps) return false;
    return comps.every((comp) => satisfiesComparator(parsed, comp));
  });
}

// The patched release is the lowest `<` bound that sits outside the vulnerable
// union. `<=` has no unique successor, so that range is not derivable and the
// caller falls back to fixAvailable.
export function deriveFixedIn(range) {
  if (typeof range !== "string" || !range.trim()) return null;
  const clauses = range.split("||").map((clause) => clause.trim()).filter(Boolean);
  if (clauses.length === 0) return null;
  const candidates = [];
  for (const clause of clauses) {
    const comps = parseComparators(clause);
    if (!comps) return null;
    if (comps.some((comp) => comp.op === "<=")) return null;
    const uppers = comps.filter((comp) => comp.op === "<");
    if (uppers.length === 0) return null;
    uppers.sort((a, b) => cmpVer(parseVer(a.version), parseVer(b.version)));
    candidates.push(uppers[0].version);
  }
  const unique = [];
  for (const candidate of candidates) {
    if (!unique.includes(candidate)) unique.push(candidate);
  }
  unique.sort((a, b) => cmpVer(parseVer(a), parseVer(b)));
  for (const candidate of unique) {
    if (!satisfiesRange(candidate, range)) return [candidate];
  }
  return null;
}

export function resolveFixedIn(range, fixAvailable, packageName) {
  const derived = deriveFixedIn(range);
  if (derived && derived.length > 0) return derived;
  if (
    fixAvailable &&
    typeof fixAvailable === "object" &&
    !Array.isArray(fixAvailable) &&
    fixAvailable.name === packageName &&
    typeof fixAvailable.version === "string" &&
    fixAvailable.version
  ) {
    return [fixAvailable.version];
  }
  return [];
}

export function installedVersion(lockfile, packageName, range) {
  const packages = lockfile && lockfile.packages;
  const entry = packages && packages[`node_modules/${packageName}`];
  if (entry && typeof entry.version === "string" && entry.version) return entry.version;
  if (typeof range === "string" && range) return range;
  return "";
}

function dedupeAdvisories(rows) {
  const seen = new Set();
  const out = [];
  for (const row of rows) {
    const key = [row.manifest, row.package, row.version, row.id].join("\0");
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(row);
  }
  out.sort(
    (a, b) =>
      a.manifest.localeCompare(b.manifest) ||
      a.package.localeCompare(b.package) ||
      a.id.localeCompare(b.id),
  );
  return out;
}

export function parseNpmAudit(auditJson, { manifest, lockfile }) {
  const vulns = auditJson && auditJson.vulnerabilities;
  const rows = [];
  if (!vulns || typeof vulns !== "object") return rows;
  for (const vuln of Object.values(vulns)) {
    if (!vuln || typeof vuln !== "object") continue;
    const vias = Array.isArray(vuln.via) ? vuln.via : [];
    for (const via of vias) {
      if (!via || typeof via !== "object" || Array.isArray(via)) continue;
      const packageName = typeof via.name === "string" ? via.name : "";
      const range = typeof via.range === "string" ? via.range : "";
      rows.push({
        id: advisoryId(via),
        aliases: collectCveAliases(via),
        package: packageName,
        version: installedVersion(lockfile, packageName, range),
        severity: mapSeverity(via.severity ?? vuln.severity),
        fixed_in: resolveFixedIn(range, vuln.fixAvailable, packageName),
        manifest,
      });
    }
  }
  return dedupeAdvisories(rows);
}

function entryName(entry, index) {
  if (entry && typeof entry.id === "string" && entry.id.trim()) return entry.id.trim();
  return String(index);
}

function validateSuppressionEntry(entry, today, index) {
  const name = entryName(entry, index);
  if (!entry || typeof entry !== "object" || Array.isArray(entry)) {
    return `suppression entry ${name} is invalid: entry must be an object`;
  }
  for (const field of ["id", "package", "reach_case", "reeval", "reason_ref"]) {
    if (typeof entry[field] !== "string" || entry[field].trim() === "") {
      return `suppression entry ${name} is invalid: ${field} is required and must be non-empty`;
    }
  }
  if (!isRealDate(entry.reeval)) {
    return `suppression entry ${entry.id} is invalid: reeval ${entry.reeval} is not a YYYY-MM-DD date`;
  }
  if (!isRealDate(today)) {
    return `suppression entry ${entry.id} is invalid: could not read today's date`;
  }
  const days = daysAfter(today, entry.reeval);
  if (days > 90) {
    return `suppression entry ${entry.id} is invalid: reeval ${entry.reeval} is more than 90 days after ${today}`;
  }
  return null;
}

export function loadSuppressions(text, today) {
  if (typeof text !== "string") {
    return { ok: false, reason: `suppression file is missing: ${SUPPRESSION_REL}`, entries: [] };
  }
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return { ok: false, reason: "suppression file is unparseable", entries: [] };
  }
  if (!data || typeof data !== "object" || Array.isArray(data) || !Array.isArray(data.entries)) {
    return {
      ok: false,
      reason: "suppression file is unparseable: expected an object with an entries array",
      entries: [],
    };
  }
  const entries = [];
  for (let i = 0; i < data.entries.length; i += 1) {
    const problem = validateSuppressionEntry(data.entries[i], today, i);
    if (problem) return { ok: false, reason: problem, entries: [] };
    const entry = data.entries[i];
    entries.push({
      id: entry.id.trim(),
      package: entry.package.trim(),
      reach_case: entry.reach_case.trim(),
      reeval: entry.reeval.trim(),
      reason_ref: entry.reason_ref.trim(),
    });
  }
  return { ok: true, entries };
}

export function applySuppressions(advisories, entries) {
  return advisories.map((advisory) => {
    const match = entries.find(
      (entry) =>
        entry.id === advisory.id &&
        entry.package.toLowerCase() === advisory.package.toLowerCase(),
    );
    if (!match) return advisory;
    return {
      ...advisory,
      accepted: { reason_ref: match.reason_ref, reeval: match.reeval },
    };
  });
}

export function buildReport({ repo, ranAt, npmVersion, advisories, reasons }) {
  const report = {
    repo,
    ran_at: ranAt,
    tool: [{ name: TOOL_NAME, version: npmVersion }],
    ok: reasons.length === 0,
    advisories,
  };
  if (reasons.length > 0) report.reason = reasons.join("; ");
  return report;
}

function errorDetail(error) {
  if (error && typeof error.code === "string" && error.code.trim()) return error.code.trim();
  if (error && typeof error.summary === "string" && error.summary.trim()) return error.summary.trim();
  return "registry lookup failure";
}

export function interpretNpmResult(result) {
  if (!result || typeof result !== "object") {
    return { kind: "fail", reason: "npm audit failed: no result" };
  }
  if (result.error && result.error.code === "ENOENT") {
    return { kind: "fail", reason: "npm is missing (spawn ENOENT)" };
  }
  if (result.error && result.error.code !== "ENOENT") {
    const message = result.error.message ? result.error.message : String(result.error);
    return { kind: "fail", reason: `npm audit failed to start: ${message}` };
  }
  if (result.timedOut) {
    return { kind: "fail", reason: "npm audit timed out after 300s" };
  }
  if (result.signal) {
    return { kind: "fail", reason: `npm audit was killed (${result.signal})` };
  }
  if (result.code !== 0 && result.code !== 1) {
    return { kind: "fail", reason: `npm audit exited with status ${result.code}` };
  }
  let json;
  try {
    json = JSON.parse(result.stdout);
  } catch {
    return { kind: "fail", reason: "npm audit stdout is not JSON" };
  }
  if (json && typeof json === "object" && json.error && typeof json.error === "object" && !Array.isArray(json.error)) {
    return {
      kind: "retry",
      reason: `npm audit registry lookup failed (${errorDetail(json.error)})`,
    };
  }
  if (
    !json ||
    typeof json !== "object" ||
    Array.isArray(json) ||
    !json.vulnerabilities ||
    typeof json.vulnerabilities !== "object" ||
    Array.isArray(json.vulnerabilities)
  ) {
    return { kind: "fail", reason: "npm audit JSON lacks a vulnerabilities object" };
  }
  return { kind: "ok", json };
}

async function auditManifest(manifest, { runNpm, sleep }) {
  let retryReason = "npm audit registry lookup failed (registry lookup failure)";
  for (let attempt = 1; attempt <= AUDIT_ATTEMPTS; attempt += 1) {
    let result;
    try {
      result = await runNpm(manifest);
    } catch (err) {
      if (err && err.code === "ENOENT") {
        return { advisories: [], reason: "npm is missing (spawn ENOENT)" };
      }
      const message = err && err.message ? err.message : String(err);
      return { advisories: [], reason: `npm audit failed to start: ${message}` };
    }
    const interpreted = interpretNpmResult(result);
    if (interpreted.kind === "ok") {
      return {
        advisories: parseNpmAudit(interpreted.json, manifest),
        reason: null,
      };
    }
    if (interpreted.kind === "retry") {
      retryReason = interpreted.reason;
      if (attempt < AUDIT_ATTEMPTS) {
        await sleep(BACKOFF_MS[attempt - 1]);
        continue;
      }
      return { advisories: [], reason: `${retryReason} after ${AUDIT_ATTEMPTS} attempts` };
    }
    return { advisories: [], reason: interpreted.reason };
  }
  return { advisories: [], reason: `${retryReason} after ${AUDIT_ATTEMPTS} attempts` };
}

export async function createReport(options) {
  const opts = options || {};
  const now = opts.now instanceof Date ? opts.now : new Date();
  const ranAt = formatRanAt(now);
  const today = formatToday(now);
  const npmVersion = typeof opts.npmVersion === "string" && opts.npmVersion.trim()
    ? opts.npmVersion.trim()
    : "unknown";
  const repo = typeof opts.repo === "string" && opts.repo.trim() ? opts.repo.trim() : "unknown";
  const sleep = typeof opts.sleep === "function" ? opts.sleep : defaultSleep;
  const runNpm = opts.runNpm;
  const reasons = [];
  let advisories = [];

  const manifests = Array.isArray(opts.manifests) ? opts.manifests : [];
  if (manifests.length === 0) {
    reasons.push("no package-lock.json manifest found");
  } else if (typeof runNpm !== "function") {
    reasons.push("npm audit runner is missing");
  } else {
    for (const manifest of manifests) {
      const label = manifest && manifest.manifest ? manifest.manifest : "package-lock.json";
      const outcome = await auditManifest(manifest, { runNpm, sleep });
      if (outcome.advisories && outcome.advisories.length > 0) {
        advisories.push(...outcome.advisories);
      }
      if (outcome.reason) reasons.push(`${label}: ${outcome.reason}`);
    }
  }

  const loaded = loadSuppressions(opts.suppressionText, today);
  if (!loaded.ok) {
    reasons.push(loaded.reason);
  } else {
    advisories = applySuppressions(advisories, loaded.entries);
  }
  advisories = dedupeAdvisories(advisories);

  return buildReport({ repo, ranAt, npmVersion, advisories, reasons });
}

export function crashReport(err, repoHint) {
  const message = err instanceof Error ? err.message : String(err);
  const repo = typeof repoHint === "string" && repoHint.trim() ? repoHint.trim() : detectRepo(process.cwd());
  return {
    repo,
    ran_at: formatRanAt(new Date()),
    tool: [{ name: TOOL_NAME, version: "unknown" }],
    ok: false,
    reason: `audit script crashed: ${message}`,
    advisories: [],
  };
}

export async function runSafely(work, repoHint) {
  try {
    return await work();
  } catch (err) {
    return crashReport(err, repoHint);
  }
}

export function findManifests(root) {
  const found = [];
  function walk(dir) {
    let entries;
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const entry of entries) {
      if (SKIP_DIRS.has(entry.name)) continue;
      const full = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(full);
      } else if (entry.isFile() && entry.name === "package-lock.json") {
        const manifest = path.relative(root, full).split(path.sep).join("/");
        found.push({
          manifest,
          dir,
          lockText: fs.readFileSync(full, "utf8"),
        });
      }
    }
  }
  walk(root);
  found.sort((a, b) => a.manifest.localeCompare(b.manifest));
  return found;
}

export function readLockfile(text) {
  try {
    const data = JSON.parse(text);
    if (data && typeof data === "object" && data.packages && typeof data.packages === "object") {
      return data;
    }
  } catch {
    // Fall back to ranges when the lockfile cannot be read.
  }
  return { packages: {} };
}

export function detectRepo(root) {
  try {
    const pkg = JSON.parse(fs.readFileSync(path.join(root, "package.json"), "utf8"));
    if (pkg && typeof pkg.name === "string" && pkg.name.trim()) return pkg.name.trim();
  } catch {
    // Use the directory name when package.json cannot be read.
  }
  return path.basename(root);
}

export function defaultSleep(ms) {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}

export function capture(command, args, { cwd, timeoutMs } = {}) {
  return new Promise((resolve) => {
    const child = spawn(command, args, {
      cwd,
      env: process.env,
      stdio: ["ignore", "pipe", "pipe"],
    });
    let stdout = "";
    let stderr = "";
    let settled = false;
    let timedOut = false;
    const finish = (result) => {
      if (settled) return;
      settled = true;
      if (timer) clearTimeout(timer);
      resolve(result);
    };
    const timer = timeoutMs
      ? setTimeout(() => {
          timedOut = true;
          child.kill("SIGKILL");
        }, timeoutMs)
      : null;
    if (child.stdout) {
      child.stdout.setEncoding("utf8");
      child.stdout.on("data", (chunk) => {
        stdout += chunk;
      });
    }
    if (child.stderr) {
      child.stderr.setEncoding("utf8");
      child.stderr.on("data", (chunk) => {
        stderr += chunk;
      });
    }
    child.on("error", (error) => {
      finish({ stdout, stderr, code: null, signal: null, error, timedOut });
    });
    child.on("close", (code, signal) => {
      finish({ stdout, stderr, code, signal, error: null, timedOut });
    });
  });
}

function readSuppressionText(root) {
  try {
    return fs.readFileSync(path.join(root, SUPPRESSION_REL), "utf8");
  } catch {
    return null;
  }
}

export async function collectOptions(root) {
  const npm = await capture("npm", ["--version"]);
  let npmVersion = "unknown";
  if (!npm.error && npm.code === 0) {
    const version = npm.stdout.trim();
    if (version) npmVersion = version;
  }
  const manifests = findManifests(root).map((found) => ({
    manifest: found.manifest,
    dir: found.dir,
    lockfile: readLockfile(found.lockText),
  }));
  return {
    repo: detectRepo(root),
    npmVersion,
    manifests,
    suppressionText: readSuppressionText(root),
    runNpm: (manifest) =>
      capture("npm", ["audit", "--json"], { cwd: manifest.dir, timeoutMs: AUDIT_TIMEOUT_MS }),
    sleep: defaultSleep,
    now: new Date(),
  };
}

async function cli() {
  let repoHint;
  try {
    repoHint = detectRepo(process.cwd());
    const options = await collectOptions(process.cwd());
    repoHint = options.repo;
    const report = await runSafely(() => createReport(options), repoHint);
    process.stdout.write(`${JSON.stringify(report, null, 2)}\n`);
  } catch (err) {
    process.stdout.write(`${JSON.stringify(crashReport(err, repoHint))}\n`);
  }
}

const invokedDirectly =
  process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (invokedDirectly) {
  await cli();
}
