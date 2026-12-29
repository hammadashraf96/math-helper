// Turns a solved equation into rods: two rows that are always the same length, and what happens to them in each step.
// A scene is two rows of pieces { id, t, v, label, paint, gone, mark, at, gaps }. "gone" pieces are lengths taken off the end of a row. No page needed, so it can be tested.
import { F, add, mul, neg, val, worth, writer } from "./solve.js";
export const paint = (v) => (v <= 0 ? 0 : ((Math.ceil(v) - 1) % 10) + 1);
const MOST = 44, plus = (a) => a.n > 0, of = (side, t) => side.filter((q) => q.t === t).map((q) => q.c).reduce(add, F(0)), flat = (side) => side.flatMap((q) => (q.t === "g" ? q.of.map((r) => ({ ...r, c: mul(r.c, q.c) })) : [q]));
/** solved → { scenes: [{ step, rows, big }] } or { why } when rods can't show it. step 0 is the equation as it was given. */
export function rods(solved) {
  const { x, name } = solved, w = writer(solved); if (x === null || x === "any") return { why: x ? "Both rows are the same whatever length the unknown rod has." : "No rod fits: one row is always longer." };
  const states = [solved.first, ...solved.steps.map((s) => s.sides)]; if (!plus(x)) return { why: `\`${name}\` is ${x.n ? "below zero" : "zero"} here, and there is no rod for that. The steps still hold.` };
  const nets = states.flatMap((s) => s.map((h) => val(worth(h, x)))); if (nets.some((v) => v < 0)) return { why: "Both sides are below zero along the way, and there are no rods for that. The steps still hold." };
  const reach = (h) => flat(h).filter((q) => plus(q.c)).reduce((s, q) => s + val(q.c) * (q.t === "x" ? val(x) : 1), 0), big = Math.max(...states.flat().map(reach)) > 60; let made = 0;
  const piece = (t, len, label, more) => ({ id: ++made, t, v: val(len), label, paint: t === "x" ? 0 : paint(val(len)), ...more });
  /** A number as rods: tens first, then what is left. */
  const numbers = (f, more) => { const out = []; let r = f; if (!big) while (val(r) > 10) { out.push(piece("n", F(10), "10", more)); r = add(r, F(-10)); } if (r.n) out.push(piece("n", r, w.num(r), more)); return out; };
  const unknowns = (c, more) => { const whole = Math.floor(val(c)), rest = add(c, F(-whole)); return [...(whole > 12 ? [piece("x", mul(F(whole), x), `${whole}${name}`, more)] : Array.from({ length: whole }, () => piece("x", x, name, more))), ...Array.from({ length: rest.n }, () => piece("x", mul(x, F(1, rest.d)), `${name}/${rest.d}`, more))]; };
  const parts = (t, c, more) => (!c.n ? [] : t === "x" ? unknowns(c, more) : numbers(c, more)), term = (q) => (plus(q.c) ? parts(q.t, q.c) : parts(q.t, neg(q.c), { gone: true }));
  const plain = (h) => ["x", "n"].flatMap((t) => { const c = of(flat(h), t); return c.n ? term({ t, c }) : []; });
  const start = (h) => h.flatMap((q) => (q.t !== "g" ? term(q) : q.c.d === 1 && plus(q.c) && q.c.n < 9 && q.of.every((r) => plus(r.c)) ? Array.from({ length: q.c.n }, () => q.of.flatMap(term).map((p, k) => ({ ...p, open: !k }))).flat() : flat([q]).flatMap(term)));
  /** target pieces, keeping the ones that are already lying there */
  const become = (now, target) => { const left = [...now]; return target.map((p) => { const k = left.findIndex((q) => q.t === p.t && q.label === p.label && !q.gone === !p.gone && Math.abs(q.v - p.v) < 1e-9); return k < 0 ? p : { ...p, id: left.splice(k, 1)[0].id }; }); };
  const scenes = []; let rows = solved.first.map(start);
  const show = (step, next) => { rows = next; scenes.push({ step, rows: rows.map((r) => { let end = 0, gaps = 0; const put = r.filter((p) => !p.gone).map((p) => { if (p.gap) gaps++; const q = { ...p, at: end, gaps }; end += p.v; return q; }); let back = end; return [...put, ...r.filter((p) => p.gone).map((p) => { back -= p.v; return { ...p, at: back, gaps }; })]; }) }); };
  const bare = (r) => r.map(({ mark, gap, open, ...p }) => p), last = (l, more) => l.map((p, k) => ({ ...p, ...more, gap: !k }));
  show(0, rows);
  solved.steps.forEach((s, i) => {
    const step = i + 1, end = s.sides.map(plain), done = () => show(step, rows.map((r, h) => bare(become(bare(r.filter((p) => p.mark !== "off")), end[h]))));
    if (s.op === "open" || s.op === "join") { const to = s.op === "open" ? s.sides.map((h) => h.flatMap(term)) : end; show(step, rows.map((r) => bare([...r.filter((p) => p.t === "x"), ...r.filter((p) => p.t === "n")]))); show(step, rows.map((r, h) => become(r, s.op === "open" && s.sides[h].length > 2 ? to[h] : end[h]))); }
    if (s.op === "take") { show(step, rows.map((r, h) => { const all = r.filter((p) => p.t === s.kind && !p.gone), c = of(flat(states[i][h]), s.kind), cut = become(all, [...parts(s.kind, add(c, neg(s.by))), ...last(parts(s.kind, s.by), { mark: "off" })]); return [...(s.kind === "n" ? r.filter((p) => p.t === "x" && !p.gone) : []), ...cut, ...(s.kind === "x" ? r.filter((p) => p.t === "n" && !p.gone) : []), ...r.filter((p) => p.gone)]; })); done(); }
    if (s.op === "add") { show(step, rows.map((r, h) => { const owed = r.filter((p) => p.gone && p.t === s.kind); return owed.length ? r.map((p) => (owed.includes(p) ? { ...p, mark: "paid" } : p)) : [...r, ...last(parts(s.kind, s.by), { mark: "in" })]; })); done(); }
    if (s.op === "times") { const m = s.by.n; show(step, rows.map((r) => [...r, ...Array.from({ length: m - 1 }, () => last(r.map((p) => ({ ...p, id: ++made })), { mark: "in" })).flat()])); done(); }
    if (s.op === "share") { const m = s.by.n; show(step, rows.map((r) => { const xs = r[0].t === "x", l = Array.from({ length: m }, () => (xs ? unknowns(F(1)) : numbers(x))); return become(r, l.flatMap((g, k) => (k ? last(g, { mark: "off" }) : g))); })); done(); }
  });
  // the unknown gets the paint of its length
  scenes.push({ step: solved.steps.length, solved: true, rows: scenes.at(-1).rows.map((r) => r.map((p) => (p.t === "x" ? { ...p, paint: paint(p.v), label: w.num(x) } : p))) });
  return scenes.some((s) => s.rows.some((r) => r.length > MOST)) ? { why: "That takes more rods than fit on this page. The steps still hold." } : { scenes, big };
}
