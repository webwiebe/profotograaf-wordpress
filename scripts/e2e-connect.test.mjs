// A spec that pairs the site by hand leaves the pairing pending when an approval
// is missed, and every later spec then fails too. Specs connect and disconnect
// through tests/e2e/connect.js, which starts from a clean state.
import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const dir = fileURLToPath(new URL("../tests/e2e/", import.meta.url));
// settings.spec.js tests the Connect and Disconnect buttons themselves.
const specs = readdirSync(dir).filter((name) => name.endsWith(".spec.js") && name !== "settings.spec.js");
const clicks = /name: '(?:Connect to Profotograaf|Disconnect)' \} \)\.click\(\)/;

test("specs pair the site only through connect.js", () => {
  const byHand = specs.filter((name) => clicks.test(readFileSync(dir + name, "utf8")));
  assert.deepEqual(byHand, []);
});
