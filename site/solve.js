// Solves an equation with one unknown and explains each step. Exact fractions all the way, no page needed: tested in test/solve.test.mjs.
const gcd = (a, b) => { a = Math.abs(a); b = Math.abs(b); while (b) [a, b] = [b, a % b]; return a || 1; };
export const F = (n, d = 1) => { if (!d) throw new Trouble("Dividing by zero has no answer."); const g = gcd(n, d) * (d < 0 ? -1 : 1), f = { n: n / g || 0, d: d / g }; if (Math.abs(f.n) > 1e9 || f.d > 1e7) throw new Trouble("Those numbers are too big for this page."); return f; };
export const add = (a, b) => F(a.n * b.d + b.n * a.d, a.d * b.d), mul = (a, b) => F(a.n * b.n, a.d * b.d), neg = (a) => F(-a.n, a.d), val = (a) => a.n / a.d;
const ONE = F(1), ZERO = F(0), abs = (a) => F(Math.abs(a.n), a.d), is = (a, n) => a.n === n && a.d === 1, sum = (l) => l.reduce(add, ZERO), less = (a, b) => a.n * b.d < b.n * a.d;
export class Trouble extends Error {}

// ---- reading ----  A side is a list of terms: { t: "x", c }, { t: "n", c } or a bracket { t: "g", c, of: [terms] }
export function read(text) {
  const src = text.replace(/[−–—]/g, "-").replace(/[×·∙]/g, "*").replace(/[÷:]/g, "/").replace(/\s+/g, ""); if (!src) throw new Trouble("Type an equation, such as 3x + 7 = 22.");
  const odd = src.match(/[^0-9a-zA-Z.+\-*/()=^²³]/); if (odd) throw new Trouble(`This page can’t read “${odd[0]}”.`); if (/[\^²³]/.test(src)) throw new Trouble("Powers are too much for the rods. The app can solve those.");
  const names = [...new Set((src.match(/[a-z]/gi) || []))]; if (names.length > 1) throw new Trouble("Use one letter for the unknown. This has " + names.slice(0, 3).join(" and ") + "."); if (!names.length) throw new Trouble("There is no unknown in it. Try 3x + 7 = 22."); const halves = src.split("="); if (halves.length !== 2 || !halves[0] || !halves[1]) throw new Trouble("An equation needs one equals sign with something on each side.");
  let i = 0, s = ""; const peek = () => s[i], scale = (l, k) => l.map((q) => ({ ...q, c: mul(q.c, k) })), flat = (l) => l.flatMap((q) => (q.t === "g" ? scale(flat(q.of), q.c) : [q])), known = (l) => !flat(l).some((q) => q.t === "x" && q.c.n);
  const number = (l) => sum(flat(l).filter((q) => q.t === "n").map((q) => q.c));
  function times(a, b) { // one of the two has to be a plain number
    if (known(a) && known(b)) return [{ t: "n", c: mul(number(a), number(b)) }]; if (!known(a) && !known(b)) throw new Trouble("The unknown is multiplied by itself there. The app can solve that, the rods can’t."); const [k, l] = known(a) ? [number(a), b] : [number(b), a];
    return l.length > 1 ? [{ t: "g", c: k, of: flat(l) }] : scale(l, k);
  }
  function atom() {
    const c = peek(); if (c === "(") { i++; const l = expr(); if (peek() !== ")") throw new Trouble("A bracket is opened but never closed."); i++; return l; }
    const m = s.slice(i).match(/^(\d+\.?\d*|\.\d+)/); if (m) { i += m[0].length; const [a, b = ""] = m[0].split("."); if (a.length > 7 || b.length > 4) throw new Trouble("Those numbers are too big for this page."); return [{ t: "n", c: F(+(a + b), 10 ** b.length) }]; }
    if (/[a-z]/i.test(c || "")) { i++; return [{ t: "x", c: ONE }]; } if (c === "-") { i++; return scale(atom(), F(-1)); } throw new Trouble(c ? `“${c}” is in an odd place.` : "Something is missing at the end.");
  }
  function term() { let l = atom(); for (;;) { const c = peek(); if (c === "*") { i++; l = times(l, atom()); } else if (c === "/") { i++; const b = atom(); if (!known(b)) throw new Trouble("The unknown is under a fraction line there. The app can solve that, the rods can’t."); const k = number(b); l = times(l, [{ t: "n", c: F(k.d, k.n) }]); } else if (c === "(" || /[a-z0-9.]/i.test(c || "")) l = times(l, atom()); else return l; } }
  function expr() { let l = []; const first = peek(); if (first === "+") i++; l.push(...term()); while (peek() === "+" || peek() === "-") { const m = s[i++] === "-"; l.push(...(m ? scale(term(), F(-1)) : term())); } return l; }
  const side = (h) => { s = h; i = 0; const l = expr(); if (i < s.length) throw new Trouble(s[i] === ")" ? "There is a closing bracket too many." : `“${s[i]}” is in an odd place.`); const kept = l.filter((q) => q.c.n); return kept.length ? kept : [{ t: "n", c: ZERO }]; };
  return { sides: halves.map(side), name: names[0], dec: /\.\d/.test(src) };
}

// ---- working ----
const of = (side, t) => sum(side.filter((q) => q.t === t).map((q) => q.c)), tidy = (x, n) => { const l = []; if (x.n) l.push({ t: "x", c: x }); if (n.n || !x.n) l.push({ t: "n", c: n }); return l; };
const messy = (side) => side.filter((q) => q.t === "x").length > 1 || side.filter((q) => q.t === "n").length > 1;
const flatten = (side) => side.flatMap((q) => (q.t === "g" ? q.of.map((r) => ({ ...r, c: mul(r.c, q.c) })) : [q]));
/** Text → { first, steps: [{ op, by, kind, say, why, sides }], x, name, dec }. x is null when no number works, "any" when every number does. */
export function solve(text) {
  const { sides: first, name, dec } = read(text), steps = [], w = writer({ name, dec }); let s = first; const step = (op, say, why, next, more) => { s = next; steps.push({ op, say, why, sides: s, ...more }); };
  if (s.some((h) => h.some((q) => q.t === "g"))) step("open", s.flat().filter((q) => q.t === "g").length > 1 ? "Open the brackets" : "Open the bracket", "The number outside multiplies everything inside.", s.map(flatten));
  if (s.some(messy)) step("join", "Put like parts together", `Count every \`${name}\`, then count the plain numbers.`, s.map((h) => tidy(of(h, "x"), of(h, "n"))));
  const both = (kind, k) => s.map((h) => tidy(kind === "x" ? add(of(h, "x"), neg(k)) : of(h, "x"), kind === "n" ? add(of(h, "n"), neg(k)) : of(h, "n")));
  const move = (kind, k) => step(k.n > 0 ? "take" : "add", k.n > 0 ? `Take \`${w.term({ t: kind, c: k })}\` from both sides` : `Add \`${w.term({ t: kind, c: abs(k) })}\` to both sides`, k.n > 0 ? "Equal rows stay equal when both lose the same piece." : "That fills the gap, and equal rows stay equal when both gain the same piece.", both(kind, k), { kind, by: abs(k) });
  const cs = s.map((h) => of(h, "x")); if (cs.every((c) => c.n) || cs.some((c) => c.n < 0)) move("x", less(cs[0], cs[1]) ? cs[0] : cs[1]);
  const at = s.findIndex((h) => of(h, "x").n); if (at < 0) { const same = is(add(of(s[0], "n"), neg(of(s[1], "n"))), 0); return { first, steps, x: same ? "any" : null, name, dec }; }
  const k = of(s[at], "n"); if (k.n) move("n", k); const c = of(s[at], "x"), rest = of(s[1 - at], "n");
  const put = (x, n) => (at ? [tidy(ZERO, n), tidy(x, ZERO)] : [tidy(x, ZERO), tidy(ZERO, n)]);
  if (c.d > 1) step("times", `Take ${c.d} of each side`, `${c.d} parts of \`1/${c.d}\` make a whole.`, put(F(c.n), mul(rest, F(c.d))), { by: F(c.d) });
  const x = mul(rest, F(c.d, c.n)); if (c.n > 1) step("share", `Share both sides into ${c.n} equal parts`, `\`${c.n}${name}\` makes \`${w.num(mul(rest, F(c.d)))}\`, so one \`${name}\` is one part.`, put(ONE, x), { by: F(c.n) });
  return { first, steps, x, name, dec };
}
/** What a side comes to when the unknown is x. */
export const worth = (side, x) => sum(flatten(side).map((q) => (q.t === "x" ? mul(q.c, x) : q.c)));

// ---- writing ----
export function writer({ name = "x", dec = false } = {}) {
  const num = (f) => { if (f.d === 1) return `${f.n}`.replace("-", "−"); if (dec) { let d = f.d; while (d % 2 === 0) d /= 2; while (d % 5 === 0) d /= 5; if (d === 1) return `${+val(f).toFixed(7)}`.replace("-", "−"); } return `${f.n}/${f.d}`.replace("-", "−"); };
  const term = (q, lead = true) => { const a = lead ? q.c : abs(q.c); if (q.t === "n") return num(a); if (q.t === "g") return `${is(a, 1) ? "" : is(a, -1) ? "−" : a.d > 1 && !dec ? `${num(a)} × ` : num(a)}(${line(q.of)})`; if (a.d > 1 && !num(a).includes(".")) return `${a.n === 1 ? "" : a.n === -1 ? "−" : `${a.n}`.replace("-", "−")}${name}/${a.d}`; return `${is(a, 1) ? "" : is(a, -1) ? "−" : num(a)}${name}`; };
  const line = (side) => side.map((q, i) => (i ? ` ${q.c.n < 0 ? "−" : "+"} ${term(q, false)}` : term(q))).join("");
  const eq = (sides) => sides.map(line).join(" = ");
  /** Maths as HTML: slanted letters and stacked fractions. Only ever given text written above. */
  const html = (text) => text.replace(/(\d+|[a-z])\/(\d+)|[a-z]/gi, (all, top, under) => (under ? `<span class="frac"><span>${/\d/.test(top) ? top : `<i>${top}</i>`}</span><span>${under}</span></span>` : `<i>${all}</i>`));
  /** A sentence with maths between backticks, as HTML. */
  const rich = (say) => say.replace(/`([^`]*)`/g, (_, m) => `<span class="m">${html(m)}</span>`);
  const mixed = (f) => (f.d > 1 && Math.abs(f.n) > f.d && !num(f).includes(".") ? `${f.n < 0 ? "−" : ""}${Math.trunc(Math.abs(f.n) / f.d)} ${Math.abs(f.n) % f.d}/${f.d}` : num(f));
  return { num, term, line, eq, html, rich, mixed };
}
