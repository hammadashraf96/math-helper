// The rods on the website. Run with: node --test test/layout.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { solve } from "../site/solve.js";
import { rods } from "../site/layout.js";
const net = (r) => r.reduce((s, p) => s + (p.gone && p.mark !== "paid" ? -p.v : p.gone ? 0 : p.v), 0), show = (t) => rods(solve(t)), names = (r) => r.map((p) => (p.gone ? "-" : "") + p.label).join(" ");
test("the front page example, scene by scene", () => { assert.deepEqual(show("3x + 7 = 22").scenes.map((s) => s.rows.map(names).join(" = ")), ["x x x 7 = 10 10 2", "x x x 7 = 10 5 7", "x x x = 10 5", "x x x = 5 5 5", "x = 5", "5 = 5"]); });
test("a subtraction is a missing piece that gets paid back", () => { assert.deepEqual(show("2x - 3 = 7").scenes.map((s) => s.rows.map(names).join(" = ")), ["x x -3 = 7", "x x -3 = 7 3", "x x = 10", "x x = 5 5", "x = 5", "5 = 5"]); });
test("both rows are the same length in every scene", () => {
  let seed = 5, seen = 0; const r = (n) => (seed = (seed * 48271) % 2147483647) % n;
  for (let k = 0; k < 3000; k++) { const part = () => [`${1 + r(9)}x`, `${1 + r(20)}`, `${2 + r(3)}(x + ${1 + r(6)})`, `x/${2 + r(3)}`, `${2 + r(3)}(x - ${1 + r(3)})`][r(5)], side = () => [part(), ...Array.from({ length: r(3) }, () => (r(3) ? "+ " : "- ") + part())].join(" "), t = `${side()} = ${side()}`; if (!/x/.test(t)) continue; const l = show(t); if (!l.scenes) { assert.ok(l.why); continue; } seen++;
    for (const s of l.scenes) { const [a, b] = s.rows.map(net); assert.ok(Math.abs(a - b) < 1e-6, `${t}: ${s.rows.map(names).join(" = ")}`); for (const row of s.rows) { assert.equal(new Set(row.map((p) => p.id)).size, row.length, t); assert.ok(row.every((p) => p.v > 0 && p.at > -1e-6), t); } } }
  assert.ok(seen > 700, seen);
});
test("says why when rods can't show it", () => { assert.match(show("x + 9 = 2").why, /below zero/); assert.match(show("x + 1 = x").why, /No rod fits/); assert.match(show("x = 0").why, /zero/); });
