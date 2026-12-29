// The front page: type an equation, or watch the example being solved.
import { solve, writer, Trouble } from "./solve.js";
import { rods } from "./layout.js";
import { tray } from "./rods.js";
const $ = (id) => document.getElementById(id), still = matchMedia("(prefers-reduced-motion: reduce)").matches, board = tray($("tray"));
const MORE = ["2(x + 3) = 14", "2x - 3 = 7", "x/4 = 3", "5x + 2 = 2x + 11", "3x + 2 = 9", "10 - 2x = 4", "3x + 7 = 22"]; let next = 0, got, w, scenes, at = 0, timer = 0, playing = false; const wait = (ms) => new Promise((ok) => { timer = setTimeout(ok, ms); });
const count = () => got.steps.length, total = () => count() + (got.x && got.x !== "any" ? 1 : 0);
function words() {
  const st = got.steps[at - 1], end = at === total() && at > 0, eq = end && got.x?.d ? `${got.name} = ${w.num(got.x)}` : w.eq(st?.sides ?? got.first); $("now").innerHTML = `<span class="m">${w.html(eq)}</span>`;
  const say = at === 0 ? "Two rows, the same length" : end && got.x?.d ? `So \`${got.name}\` is \`${w.mixed(got.x)}\`` : st ? st.say : "", why = at === 0 ? `The bare rod is \`${got.name}\`. Nobody knows its length yet.` : end && got.x?.d ? `Put it back in: \`${check()}\`. Both sides match.` : st ? st.why : "", none = at === count() && (got.x === null || got.x === "any");
  $("say").innerHTML = w.rich(none ? (got.x ? "Every number works" : "No number works") : say); $("why").innerHTML = w.rich(none ? (got.x ? "Both sides are the same, whatever the unknown is." : "The unknown cancels out, and what is left isn’t true.") : why); $("count").textContent = at ? `Step ${at} of ${total()}` : `${total()} steps`; work(); $("back").disabled = at === 0; $("next").disabled = at >= total();
}
/** The working so far, one line for each step; press a line to go back to it. */
function work() { const rows = [[w.eq(got.first), "The equation"], ...got.steps.map((s) => [w.eq(s.sides), w.rich(s.say)])].slice(0, at + 1); $("work").replaceChildren(...rows.map(([eq, say], i) => { const li = document.createElement("li"), b = document.createElement("button"); b.type = "button"; b.innerHTML = `<span class="m">${w.html(eq)}</span><small>${say}</small>`; if (i === Math.min(at, count())) b.setAttribute("aria-current", "step"); b.addEventListener("click", () => { stop(); to(i, true); }); li.append(b); return li; })); if (at > count()) { const li = document.createElement("li"); li.className = "check"; li.innerHTML = `<span class="m">${w.html(check())}</span><small>Checked</small>`; $("work").append(li); } }
/** The first equation with the answer in place of the letter. */
function check() { const put = (q) => (q.t === "x" ? (q.c.n === q.c.d ? w.mixed(got.x) : `${w.num(q.c)} × ${w.mixed(got.x)}`) : null); return got.first.map((h) => h.map((q, i) => { const a = i && q.c.n < 0 ? { ...q, c: { ...q.c, n: -q.c.n } } : q, s = a.t === "x" ? put(a) : w.term(a).replace(got.name, w.mixed(got.x)); return i ? ` ${q.c.n < 0 ? "−" : "+"} ${s}` : s; }).join("")).join(" = "); }
async function to(n, jump) {
  clearTimeout(timer); at = Math.max(0, Math.min(total(), n)); words(); if (!scenes) return; const solved = scenes.findIndex((s) => s.solved), own = scenes.map((s, k) => k).filter((k) => (at === total() && total() > count() ? k === solved : scenes[k].step === at && !scenes[k].solved));
  if (jump || still) { board.lay(own.at(-1), true); return; } for (const [i, k] of own.entries()) { if (i) await wait(k === own.at(-1) ? 620 : 520); board.lay(k); }
}
function load(text) { const g = solve(text); got = g; w = writer(g); const r = rods(g); scenes = r.scenes; board.load(r, w); at = 0; to(0, true); }
function stop() { playing = false; clearTimeout(timer); $("play").textContent = "Play"; }
async function play() { playing = true; $("play").textContent = "Pause"; if (at >= total()) { to(0, true); await wait(900); } while (playing && at < total()) { await to(at + 1); await wait(still ? 2600 : 2300); if (!playing) return; } stop(); }
$("next").addEventListener("click", () => { stop(); to(at + 1); }); $("back").addEventListener("click", () => { stop(); to(at - 1, true); }); $("play").addEventListener("click", () => (playing ? stop() : play())); $("tray").addEventListener("click", () => { stop(); if (at < total()) to(at + 1); });
const tryIt = () => { stop(); try { load($("eq").value); $("trouble").textContent = ""; $("eq").removeAttribute("aria-invalid"); return true; } catch (e) { if (!(e instanceof Trouble)) throw e; $("trouble").textContent = e.message; $("eq").setAttribute("aria-invalid", "true"); return false; } };
$("form").addEventListener("submit", (e) => { e.preventDefault(); if (tryIt()) play(); }); $("other").addEventListener("click", () => { $("eq").value = MORE[next++ % MORE.length]; if (tryIt()) play(); });
for (const el of document.querySelectorAll("[data-js]")) el.hidden = false; const given = new URLSearchParams(location.search).get("eq"); if (given) $("eq").value = given.slice(0, 60); if (!tryIt()) { $("eq").value = "3x + 7 = 22"; const said = $("trouble").textContent; tryIt(); $("trouble").textContent = said; }
if (!still) new IntersectionObserver(([e], io) => { if (e.isIntersecting && !document.hidden) { io.disconnect(); setTimeout(() => { if (at === 0 && !playing) play(); }, 1100); } }, { threshold: .4 }).observe($("tray"));
