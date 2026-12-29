// The handwriting reader on the website. Run with: node --test test/read.test.mjs
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { unpack, use, readInk, group } from "../site/read.js";
import { hand } from "../site/hand.js";
const { q, w } = JSON.parse(readFileSync(new URL("../site/ink.json", import.meta.url))); use(unpack(q, w));
let seed = 3; const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647, n = (a) => Math.floor(rnd() * a), pick = (l) => l[n(l.length)];
test("reads equations written stroke by stroke", () => {
  let right = 0, signs = 0, ok = 0; const wrong = {}; for (let k = 0; k < 300; k++) { const eq = pick([() => `${2 + n(8)}x${pick("+-")}${1 + n(30)}=${n(99)}`, () => `${2 + n(8)}(x${pick("+-")}${1 + n(9)})=${n(99)}`, () => `${n(99)}=${2 + n(8)}x${pick("+-")}${n(50)}`])(), got = readInk(hand(eq, rnd)).map((t) => t.picks[0]).join(""); if (got === eq) right++; else wrong[eq] = got; if (got.length === eq.length) for (let i = 0; i < eq.length; i++) { signs++; if (got[i] === eq[i]) ok++; } }
  assert.ok(right / 300 > .9, `${right} of 300 whole equations, ${ok} of ${signs} signs; ${JSON.stringify(Object.entries(wrong).slice(0, 14))}`); if (process.env.SAY) console.log(right, "of 300", ok, signs, JSON.stringify(Object.entries(wrong).slice(0, 10)));
});
const read = (strokes) => readInk(strokes).map((t) => t.picks[0]).join("");
test("dead straight strokes, as a mouse can draw them", () => { for (const eq of ["5x-4=26", "4x=28", "11x+14=47", "7(x+1)=49", "3x-10=80"]) assert.equal(read(hand(eq, () => .5)), eq); });
test("sloppier writing: slanted, uneven and shaky", () => {
  let right = 0; const wrong = []; for (let k = 0; k < 200; k++) { const eq = `${2 + n(8)}x${pick("+-")}${1 + n(30)}=${n(99)}`, sl = (rnd() - .5) * .5, wide = .85 + rnd() * .3, l = hand(eq, rnd).map((st) => { const dy = (rnd() - .5) * 9, w = rnd() * 6, f = 2 + rnd() * 3; return st.map(([x, y], i) => [x * wide + (125 - y) * sl * .5 + Math.sin(i / f) * w * .35, y + dy + Math.cos(i / f) * w * .35]); }), got = read(l); got === eq ? right++ : wrong.push([eq, got]); }
  if (process.env.SAY) console.log(right, "of 200 sloppy", JSON.stringify(wrong.slice(0, 12))); assert.ok(right > 150, `${right} of 200; ${JSON.stringify(wrong.slice(0, 12))}`);
});
test("two lines above each other are one sign, neighbours are not", () => { assert.equal(group(hand("=", rnd)).length, 1); assert.equal(group(hand("11=11", rnd)).length, 5); assert.equal(group([[[0, 0], [5, 5]], [[40, 0], [45, 5]]]).length, 2); });
