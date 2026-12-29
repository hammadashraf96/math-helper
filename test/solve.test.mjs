// The website's equation solver. Run with: node --test test/solve.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { solve, worth, writer, F, val, Trouble } from "../site/solve.js";
const run = (t) => { const r = solve(t), w = writer(r); return { ...r, line: r.steps.map((s) => w.eq(s.sides)), start: w.eq(r.first) }; };
test("the example on the front page", () => { const r = run("3x + 7 = 22"); assert.deepEqual(r.line, ["3x = 15", "x = 5"]); assert.deepEqual(r.steps.map((s) => s.say), ["Take `7` from both sides", "Share both sides into 3 equal parts"]); });
test("brackets, like parts and the unknown on both sides", () => {
  assert.deepEqual(run("2(x + 3) = 14").line, ["2x + 6 = 14", "2x = 8", "x = 4"]); assert.deepEqual(run("2x+3+x+4=19").line, ["3x + 7 = 19", "3x = 12", "x = 4"]);
  assert.deepEqual(run("5x + 2 = 2x + 11").line, ["3x + 2 = 11", "3x = 9", "x = 3"]); assert.deepEqual(run("10 - 2x = 4").line, ["10 = 2x + 4", "6 = 2x", "3 = x"]); assert.deepEqual(run("x/4 = 3").line, ["x = 12"]); assert.deepEqual(run("2x/3 + 1 = 5").line, ["2x/3 = 4", "2x = 12", "x = 6"]);
});
test("fractions stay exact and decimals stay decimals", () => { assert.equal(writer().num(run("3x + 2 = 9").x), "7/3"); assert.equal(writer().mixed(F(7, 3)), "2 1/3"); const r = run("0.5x + 1.2 = 3.7"); assert.equal(val(r.x), 5); assert.equal(r.start, "0.5x + 1.2 = 3.7"); });
test("no answer, or every answer", () => { assert.equal(run("x + 1 = x + 2").x, null); assert.equal(run("2(x+1) = 2x + 2").x, "any"); });
test("what it can't do is said plainly", () => { for (const [t, m] of [["", /Type an equation/], ["3 + 4 = 7", /no unknown/], ["3x + 7", /equals sign/], ["x^2 = 9", /Powers/], ["x*x = 9", /multiplied by itself/], ["2/x = 1", /under a fraction/], ["3x + y = 2", /one letter/], ["(x + 1 = 2", /never closed/], ["x + 1) = 2", /too many/], ["3x + = 2", /missing/], ["x/0 = 2", /zero/], ["x $ 2 = 3", /can’t read/]]) assert.throws(() => solve(t), (e) => e instanceof Trouble && m.test(e.message), t); });
test("2,000 random equations: every step keeps the same answer", () => {
  let seed = 11; const r = (n) => (seed = (seed * 48271) % 2147483647) % n, num = () => r(19) - 9 || 4, part = () => ["x", num(), `${num()}x`, `${2 + r(3)}(x ${r(2) ? "+" : "-"} ${1 + r(8)})`, `x/${2 + r(4)}`, `(x + ${1 + r(5)})/${2 + r(3)}`][r(6)];
  for (let k = 0; k < 2000; k++) { const side = () => Array.from({ length: 1 + r(3) }, part).join(" + ").replace(/\+ -/g, "- "), t = `${side()} = ${side()}`; if (!/x/.test(t)) continue; const s = run(t); if (s.x === null || s.x === "any") continue; for (const st of [{ sides: s.first }, ...s.steps]) { const [a, b] = st.sides.map((h) => worth(h, s.x)); assert.deepEqual(a, b, `${t} → ${writer(s).eq(st.sides)}`); } const last = s.steps.at(-1)?.sides ?? s.first; assert.ok(writer(s).eq(last).match(/^(x = \S+|\S+ = x)$/), t + " ends as " + writer(s).eq(last)); assert.ok(s.steps.length <= 6, t); const back = solve(writer(s).eq(s.first)); assert.deepEqual(back.x, s.x, "reads its own writing: " + writer(s).eq(s.first)); }
});
test("maths becomes tidy HTML", () => { const w = writer(); assert.equal(w.html("2x/3 + 1 = 7/3"), '2<span class="frac"><span><i>x</i></span><span>3</span></span> + 1 = <span class="frac"><span>7</span><span>3</span></span>'); assert.equal(w.rich("Take `2x` from both sides"), 'Take <span class="m">2<i>x</i></span> from both sides'); });
