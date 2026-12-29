// The three tabs of the app: the rod you press is the screen you see.
const tabs = [...document.querySelectorAll("[role=tab]")], pages = tabs.map((t) => document.getElementById(t.getAttribute("aria-controls")));
function show(i, focus) { tabs.forEach((t, j) => { t.setAttribute("aria-selected", j === i); t.tabIndex = j === i ? 0 : -1; pages[j].hidden = j !== i; }); if (focus) tabs[i].focus(); }
tabs.forEach((t, i) => { t.addEventListener("click", () => { show(i); history.replaceState(null, "", `#${t.dataset.name}`); }); t.addEventListener("keydown", (e) => { const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]; if (d || e.key === "Home" || e.key === "End") { e.preventDefault(); show(e.key === "Home" ? 0 : e.key === "End" ? tabs.length - 1 : (i + d + tabs.length) % tabs.length, true); } }); });
document.querySelector(".tabs").hidden = false; show(Math.max(0, tabs.findIndex((t) => `#${t.dataset.name}` === location.hash)));
