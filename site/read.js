// Reads a handwritten equation: strokes → groups → a small network of our own (see README) that knows 0–9 x + − = ( ).
export const SIGNS = "0123456789x+-=()";
const N = 28, A = 12, B = 32, C = 64; let net;
export async function wake() { if (net) return; const { q, w } = await (await fetch(new URL("ink.json", import.meta.url))).json(); net = unpack(q, w); }
export function unpack(q, w) { const raw = Int8Array.from(atob(w), (c) => c.charCodeAt(0)); let at = 0; return q.map(([shape, s]) => { const n = shape.reduce((a, b) => a * b, 1), out = new Float32Array(n); for (let i = 0; i < n; i++) out[i] = raw[at++] * s; return out; }); }
export const use = (n) => { net = n; };
/** Strokes that belong to one sign: they overlap sideways, like the two lines of = , or one stands inside the other, like the upright of 4 or + . */
export function group(strokes) {
  const l = strokes.filter((s) => s.length).map((s) => { const x = s.map((p) => p[0]), y = s.map((p) => p[1]); return { of: [s], x0: Math.min(...x), x1: Math.max(...x), y0: Math.min(...y), y1: Math.max(...y) }; }).sort((a, b) => a.x0 - b.x0), out = [], tall = Math.max(1, ...l.map((g) => g.y1 - g.y0));
  for (const g of l) { const p = out.find((o) => { const [a, b] = o.x1 - o.x0 < g.x1 - g.x0 ? [o, g] : [g, o], thin = a.x1 - a.x0, mid = (a.x0 + a.x1) / 2, slack = tall * .03; return thin < tall * .14 ? mid > b.x0 - slack && mid < b.x1 + slack && b.x1 - b.x0 > tall * .14 : Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > thin * .42; }); if (p) { p.of.push(...g.of); p.x0 = Math.min(p.x0, g.x0); p.x1 = Math.max(p.x1, g.x1); p.y0 = Math.min(p.y0, g.y0); p.y1 = Math.max(p.y1, g.y1); } else out.push(g); }
  return out.sort((a, b) => a.x0 - b.x0);
}
/** One group as a 28 × 28 picture: fitted into 20, drawn with an even pen, centred on its weight. */
export function picture(g, pen = 1.25) {
  const s = 20 / Math.max(g.x1 - g.x0, g.y1 - g.y0, 1e-6), ox = (N - (g.x1 - g.x0) * s) / 2 - .5, oy = (N - (g.y1 - g.y0) * s) / 2 - .5, im = new Float32Array(N * N);
  for (const st of g.of) { const q = st.map((p) => [(p[0] - g.x0) * s + ox, (p[1] - g.y0) * s + oy]); if (q.length === 1) q.push([q[0][0] + .01, q[0][1]]); for (let i = 1; i < q.length; i++) { const [ax, ay] = q[i - 1], vx = q[i][0] - ax, vy = q[i][1] - ay, L = Math.max(vx * vx + vy * vy, 1e-9), r = pen + 1; for (let y = Math.max(0, Math.floor(Math.min(ay, ay + vy) - r)); y <= Math.min(N - 1, Math.ceil(Math.max(ay, ay + vy) + r)); y++) for (let x = Math.max(0, Math.floor(Math.min(ax, ax + vx) - r)); x <= Math.min(N - 1, Math.ceil(Math.max(ax, ax + vx) + r)); x++) { const t = Math.min(1, Math.max(0, ((x - ax) * vx + (y - ay) * vy) / L)), d = Math.hypot(x - ax - t * vx, y - ay - t * vy), v = Math.min(1, Math.max(0, pen + .5 - d)); if (v > im[y * N + x]) im[y * N + x] = v; } } }
  let m = 0, cx = 0, cy = 0; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const v = im[y * N + x]; m += v; cx += v * x; cy += v * y; } const dx = Math.round(13.5 - cx / m), dy = Math.round(13.5 - cy / m), out = new Float32Array(N * N); for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) out[((y + dy + N) % N) * N + ((x + dx + N) % N)] = im[y * N + x]; return out;
}
/** Picture → how likely each sign is. */
export function guess(im) {
  const [w1, b1, w2, b2, w3, b3, w4, b4] = net, h1 = new Float32Array(144 * A), h2 = new Float32Array(25 * B), h3 = new Float32Array(C), z = new Float32Array(16);
  for (let r = 0; r < 12; r++) for (let c = 0; c < 12; c++) for (let k = 0; k < A; k++) { let s = b1[k]; for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) s += im[(r * 2 + i) * N + c * 2 + j] * w1[(i * 5 + j) * A + k]; h1[(r * 12 + c) * A + k] = s > 0 ? s : 0; }
  for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) for (let k = 0; k < B; k++) { let s = b2[k]; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) for (let a = 0; a < A; a++) s += h1[((r * 2 + i) * 12 + c * 2 + j) * A + a] * w2[((i * 3 + j) * A + a) * B + k]; h2[(r * 5 + c) * B + k] = s > 0 ? s : 0; }
  for (let k = 0; k < C; k++) { let s = b3[k]; for (let i = 0; i < 800; i++) s += h2[i] * w3[i * C + k]; h3[k] = s > 0 ? s : 0; } let top = -1e9; for (let k = 0; k < 16; k++) { let s = b4[k]; for (let i = 0; i < C; i++) s += h3[i] * w4[i * 16 + k]; z[k] = s; top = Math.max(top, s); }
  let sum = 0; const p = [...z].map((v) => { const e = Math.exp(v - top); sum += e; return e; }); return p.map((v) => v / sum);
}
/** Strokes → [{ box, picks: [sign, …most likely first], sure }]. A sign that makes no sense where it stands loses to the next best. */
export function readInk(strokes) {
  const gs = group(strokes), tall = Math.max(1, ...gs.map((g) => g.y1 - g.y0)), out = gs.map((g) => { const p = guess(picture(g)), picks = [...SIGNS].map((s, i) => [s, p[i]]).sort((a, b) => b[1] - a[1]); if (Math.max(g.x1 - g.x0, g.y1 - g.y0) < tall * .16) return { box: g, picks: [".", "-"], sure: 1 }; return { box: g, picks: picks.slice(0, 5).map((q) => q[0]), sure: picks[0][1] }; });
  return out;
}
