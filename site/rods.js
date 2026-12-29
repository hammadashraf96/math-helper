// Lays the rods on the pad and moves them from scene to scene. Each rod is on a spring; ones that are taken away slide off the pad.
import { writer } from "./solve.js";
const still = matchMedia("(prefers-reduced-motion: reduce)").matches, GAP = 18, BIG = 46;
/** tray: where the rods lie (inside .pad, whose squares are set to one unit). */
export function tray(host) {
  const pad = host.closest(".pad"), live = new Map(); let raf = 0, last = 0, data = null, scene = -1, unit = BIG, w = writer();
  const row = () => host.querySelector(".rod")?.offsetHeight || parseFloat(getComputedStyle(host).getPropertyValue("--h")) || 64, top = (r) => r * (row() + 30);
  function measure() { if (!data?.scenes) return; let reach = 1, gaps = 0; for (const s of data.scenes) for (const r of s.rows) for (const p of r) { reach = Math.max(reach, p.at + p.v); gaps = Math.max(gaps, p.gaps); } unit = Math.min(BIG, (host.clientWidth - 14 - gaps * GAP) / reach); if (reach < 4) unit = Math.min(unit, 90); pad.style.setProperty("--u", `${data.big || unit < 9 ? unit * 10 : unit}px`); pad.style.setProperty("--x", `${host.getBoundingClientRect().left - pad.getBoundingClientRect().left}px`); }
  function make(p) { const el = document.createElement("div"); el.innerHTML = `<span>${p.t === "x" || /\D/.test(p.label) ? `<span class="m">${w.html(p.label)}</span>` : p.label}</span>`; host.append(el); return { el, x: 0, y: 0, vx: 0, vy: 0, off: false }; }
  function dress(o, p, cover) { o.el.className = p.gone ? "lack" : `rod${p.paint ? ` c${p.paint}` : ""}`; if (p.gone && o.label !== `-${p.label}`) { o.el.firstChild.innerHTML = `<span class="m">−${w.html(p.label)}</span>`; o.label = `-${p.label}`; } else if (!p.gone && o.label !== p.label) { if (o.label !== undefined) o.el.firstChild.innerHTML = /\D/.test(p.label) ? `<span class="m">${w.html(p.label)}</span>` : p.label; o.label = p.label; } const wide = p.v * unit; o.el.style.width = `${wide}px`; const seen = p.gone ? wide : Math.min(wide, Math.max(0, (cover - p.at) * unit)); o.el.firstChild.style.visibility = seen < 12 + p.label.length * 5 ? "hidden" : ""; o.el.firstChild.style.transform = seen < wide ? `translateX(${(seen - wide) / 2}px)` : ""; o.el.style.setProperty("--gx", `${-(p.id * 137) % 512}px`); o.el.style.setProperty("--gy", `${-(p.id * 53) % 160}px`); }
  const set = (o) => { o.el.style.transform = `translate(${o.x.toFixed(2)}px, ${o.y.toFixed(2)}px)`; };
  function step(t) {
    const dt = Math.min((t - last) / 1000 || .016, .034); last = t; let busy = false;
    for (const [id, o] of live) { for (let k = 0; k < 4; k++) { const h = dt / 4; if (t < o.wait) continue; o.vx += ((o.tx - o.x) * 260 - o.vx * 25) * h; o.vy += ((o.ty - o.y) * 260 - o.vy * 25) * h; o.x += o.vx * h; o.y += o.vy * h; } if (Math.abs(o.tx - o.x) + Math.abs(o.ty - o.y) > .2 || Math.abs(o.vx) + Math.abs(o.vy) > 3 || t < o.wait) busy = true; else { o.x = o.tx; o.y = o.ty; o.vx = o.vy = 0; } if (o.off) { const far = Math.abs(o.y - o.from) / 120; o.el.style.opacity = Math.max(0, 1 - far); if (far >= .98) { o.el.remove(); live.delete(id); } } set(o); }
    raf = busy ? requestAnimationFrame(step) : 0;
  }
  const go = () => { if (still) { for (const [id, o] of live) { if (o.off) { o.el.remove(); live.delete(id); } else { o.x = o.tx; o.y = o.ty; set(o); } } } else if (!raf) { last = performance.now(); raf = requestAnimationFrame(step); } };
  function lay(k, jump) {
    if (!data?.scenes) return; const s = data.scenes[k], here = new Set(), before = data.scenes[scene]; scene = k;
    s.rows.forEach((pieces, r) => pieces.forEach((p, i) => {
      here.add(p.id); let o = live.get(p.id); const fresh = !o || o.off; if (fresh) { o?.el.remove(); o = make(p); live.set(p.id, o); } const painted = o.paint === 0 && p.paint && p.t === "x"; o.paint = p.paint; dress(o, p, Math.min(Infinity, ...pieces.filter((q) => q.gone).map((q) => q.at))); o.el.style.zIndex = p.gone ? 60 + i : i + r * 80; o.tx = p.at * unit + p.gaps * GAP; o.ty = top(r); o.mark = p.mark; o.wait = 0;
      if (fresh || jump) { o.x = o.tx; o.y = o.ty; o.vx = o.vy = 0; if (p.mark === "in" && !jump) { o.x += 90; o.y += r ? 150 : -150; } else if (!jump && !still && before) o.el.animate([{ translate: "0 -7px" }, { translate: "0 0" }], { duration: 240, easing: "cubic-bezier(.3,1.6,.6,1)" }); }
      if (painted && !still && !jump) o.el.animate([{ backgroundSize: "512px 160px, 0% 100%", translate: "0 0" }, { translate: "0 -10px", offset: .4 }, { translate: "0 0" }], { duration: 420 }); o.el.classList.toggle("lift", p.mark === "off"); if (p.mark === "paid") o.el.classList.add("paid"); set(o);
    }));
    for (const [id, o] of live) if (!here.has(id) && !o.off) { if (jump || o.mark !== "off") { o.el.remove(); live.delete(id); } else { o.off = true; o.from = o.ty; o.tx += 60; o.ty += o.ty > 10 ? 190 : -190; o.el.style.zIndex = 200; } } go();
  }
  new ResizeObserver(() => { if (data) { measure(); if (scene >= 0) lay(scene, true); } }).observe(host);
  return {
    /** new equation: { scenes, big } or { why } from layout.js, and its writer */
    load(d, write) { w = write; data = d; scene = -1; for (const o of live.values()) o.el.remove(); live.clear(); host.querySelector(".none")?.remove(); if (!d.scenes) { const p = document.createElement("p"); p.className = "none"; p.innerHTML = w.rich(d.why); host.append(p); return; } measure(); },
    lay, get scene() { return scene; },
  };
}
