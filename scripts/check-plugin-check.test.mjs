// The Plugin Check ratchet's own test. It proves the gate can fail: an error
// fails, a warning missing from the baseline fails, and a baselined warning
// that is gone fails as stale. Container log lines around the report are ignored.

import test from "node:test";
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { baselineText, check, compare, parseReport } from "./check-plugin-check.mjs";

const script = fileURLToPath(new URL("./check-plugin-check.mjs", import.meta.url));

const finding = (type, code, line = 1) => ({ type, code, line, message: `${code} message` });
const report = (byFile) =>
  ` Container x-db-1 Running\n` +
  Object.entries(byFile).map(([f, rows]) => `FILE: ${f}\n${JSON.stringify(rows)}\n`).join("\n");

test("parseReport reads each file's findings and skips container log lines", () => {
  const rows = parseReport(report({ "a.php": [finding("WARNING", "w1"), finding("ERROR", "e1")], "readme.txt": [finding("WARNING", "w2")] }));
  assert.deepEqual(rows.map((r) => `${r.file} ${r.type} ${r.code}`), ["a.php WARNING w1", "a.php ERROR e1", "readme.txt WARNING w2"]);
});

test("a FILE line without JSON after it fails instead of hiding the file", () => {
  assert.throws(() => parseReport("FILE: a.php\nnot json\n"), /no JSON after "FILE: a.php"/);
});

test("a clean report with an empty baseline passes", () => {
  const out = check("Success: Checks complete. No errors found.\n", "");
  assert.equal(out.ok, true);
  assert.match(out.lines[0], /errors: 0/);
});

test("an error fails even when it looks baselined", () => {
  const r = report({ "readme.txt": [finding("ERROR", "outdated_tested_upto_header")] });
  const out = check(r, "readme.txt outdated_tested_upto_header\n");
  assert.equal(out.ok, false);
  assert.match(out.lines.join("\n"), /ERROR readme.txt outdated_tested_upto_header/);
});

test("a warning missing from the baseline fails and is named", () => {
  const out = check(report({ "a.php": [finding("WARNING", "w1")] }), "");
  assert.equal(out.ok, false);
  assert.match(out.lines.join("\n"), /NEW warning a.php w1/);
});

test("a second warning of a baselined kind in the same file is new", () => {
  const r = report({ "a.php": [finding("WARNING", "w1", 3), finding("WARNING", "w1", 9)] });
  assert.deepEqual(compare(["a.php w1", "a.php w1"], ["a.php w1"]), { fresh: ["a.php w1"], stale: [] });
  assert.equal(check(r, "a.php w1\n").ok, false);
});

test("a warning that moved to another line stays baselined", () => {
  assert.equal(check(report({ "a.php": [finding("WARNING", "w1", 99)] }), "# comment\na.php w1\n").ok, true);
});

test("a baselined warning that is gone fails as stale", () => {
  const out = check(report({}), "a.php w1\n");
  assert.equal(out.ok, false);
  assert.match(out.lines.join("\n"), /STALE baseline entry a.php w1/);
});

test("--update-baseline writes the sorted warnings and the script then passes", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "plugin-check-"));
  fs.mkdirSync(path.join(root, "scripts"));
  const r = report({ "b.php": [finding("WARNING", "w2")], "a.php": [finding("WARNING", "w1"), finding("ERROR", "e1")] });
  const run = (...args) => spawnSync("node", [script, ...args], { cwd: root, input: r, encoding: "utf8" });
  assert.equal(run("--update-baseline").status, 0);
  const written = fs.readFileSync(path.join(root, "scripts/plugin-check-baseline.txt"), "utf8");
  assert.equal(written, baselineText(r));
  assert.match(written, /a\.php w1\nb\.php w2\n$/);
  const failing = run();
  assert.equal(failing.status, 1, "the error still fails");
  const clean = spawnSync("node", [script], { cwd: root, input: report({ "b.php": [finding("WARNING", "w2")], "a.php": [finding("WARNING", "w1")] }), encoding: "utf8" });
  assert.equal(clean.status, 0, clean.stdout);
});
