#!/usr/bin/env node
// Plugin Check ratchet. Reads the report of `wp plugin check profotograaf
// --format=json` on stdin (the wordpress.org build, see tests/e2e/plugin-check.sh).
//
//   - any ERROR                              -> FAIL
//   - a warning NOT in the baseline          -> FAIL (new)
//   - a baselined warning that is gone       -> FAIL (stale: remove it)
//
// The review team reads the same warnings, so the count only goes down. The
// baseline, scripts/plugin-check-baseline.txt, holds one `<file> <code>` line
// per warning, sorted; the line number is left out so an edit above a warning
// does not stale it.
//
//   node scripts/check-plugin-check.mjs < report.txt                    # check
//   node scripts/check-plugin-check.mjs --update-baseline < report.txt  # rewrite
//
// The gate is covered by scripts/check-plugin-check.test.mjs. Run from the repo root.

import fs from "node:fs";
import { fileURLToPath } from "node:url";

export const BASELINE_PATH = "scripts/plugin-check-baseline.txt";

// The report is `FILE: <path>` followed by one line of JSON findings. Container
// log lines around it (the compose output shares the stream) are skipped. The
// line after a FILE line must be JSON: a report that cannot be read fails the
// gate, because a skipped file would hide its findings.
export function parseReport(text) {
  const rows = [];
  const lines = text.split("\n");
  lines.forEach((line, i) => {
    if (!line.startsWith("FILE: ")) return;
    const file = line.slice(6).trim();
    const body = lines[i + 1] ?? "";
    let found;
    try {
      found = JSON.parse(body);
    } catch {
      throw new Error(`Plugin Check report: no JSON after "FILE: ${file}"`);
    }
    for (const r of found) rows.push({ file, type: r.type, code: r.code, message: r.message });
  });
  return rows;
}

export const keyOf = (r) => `${r.file} ${r.code}`;

export function warningKeys(rows) {
  return rows.filter((r) => r.type === "WARNING").map(keyOf).sort((a, b) => a.localeCompare(b));
}

export function parseBaseline(text) {
  return text.split("\n").map((l) => l.trim()).filter((l) => l && !l.startsWith("#"));
}

const tally = (keys) => keys.reduce((m, k) => m.set(k, (m.get(k) ?? 0) + 1), new Map());

export function compare(current, baseline) {
  const now = tally(current);
  const was = tally(baseline);
  const fresh = [];
  const stale = [];
  for (const [k, n] of now) for (let i = was.get(k) ?? 0; i < n; i++) fresh.push(k);
  for (const [k, n] of was) for (let i = now.get(k) ?? 0; i < n; i++) stale.push(k);
  return { fresh, stale };
}

export function check(report, baselineText) {
  const rows = parseReport(report);
  const errors = rows.filter((r) => r.type === "ERROR");
  const { fresh, stale } = compare(warningKeys(rows), parseBaseline(baselineText));
  const lines = [`Plugin Check errors: ${errors.length}`, `Plugin Check warnings: ${warningKeys(rows).length}`];
  for (const e of errors) lines.push(`ERROR ${keyOf(e)}: ${e.message}`);
  for (const k of fresh) lines.push(`NEW warning ${k}: fix it, or baseline it with a reason in docs/directory-submission.md`);
  for (const k of stale) lines.push(`STALE baseline entry ${k}: the warning is gone, run --update-baseline`);
  return { ok: errors.length === 0 && fresh.length === 0 && stale.length === 0, lines };
}

export function baselineText(report) {
  const head = "# Plugin Check warnings on the wordpress.org build. One `<file> <code>` per warning.\n# The list only shrinks. Refresh: node scripts/check-plugin-check.mjs --update-baseline < report\n";
  const keys = warningKeys(parseReport(report));
  return head + keys.map((k) => `${k}\n`).join("");
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const report = fs.readFileSync(0, "utf8");
  if (process.argv.includes("--update-baseline")) {
    fs.writeFileSync(BASELINE_PATH, baselineText(report));
    console.log(`wrote ${BASELINE_PATH}`);
  } else {
    const baseline = fs.existsSync(BASELINE_PATH) ? fs.readFileSync(BASELINE_PATH, "utf8") : "";
    const { ok, lines } = check(report, baseline);
    console.log(lines.join("\n"));
    process.exit(ok ? 0 : 1);
  }
}
