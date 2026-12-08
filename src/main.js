import "@fontsource-variable/inter-tight";
import "@fontsource-variable/jetbrains-mono";
import "./styles/app.css";

import { $, $$ } from "./core/utils.js";
import { SERVICES, DOMAINS, ICONS } from "./data.js";
import { initDevops } from "./ui/devops.js";
import { initEngage, initBrief } from "./ui/engage.js";


/* ───────── services: tabs ↔ 3D showcase ───────── */
const svc = { showcase: null, cur: 0 };
function initServices() {
  const tabs = $("#svcTabs");
  tabs.innerHTML = SERVICES.map((s, i) => `
    <button class="svc__tab" role="tab" id="svc-tab-${i}" aria-controls="svcPanel" aria-selected="${i === 0}" tabindex="${i ? -1 : 0}">
      <span class="mono">${String(i + 1).padStart(2, "0")}</span><b>${s.t.replace("Complete ", "").replace(" & Post-Production DevOps", " & DevOps")}</b><small>${s.lede.split(".")[0]}.</small>
    </button>`).join("");
  const btns = $$(".svc__tab", tabs);
  const title = $("#svcTitle"), lede = $("#svcLede"), list = $("#svcList"), hud = $("#svcHud"), panel = $("#svcPanel");
  let cur = -1;
  const select = (i, focus = false) => {
    if (i === cur) return;
    cur = svc.cur = i;
    btns.forEach((b, k) => { const on = k === i; b.setAttribute("aria-selected", String(on)); b.tabIndex = on ? 0 : -1; });
    if (focus) btns[i].focus();
    const s = SERVICES[i];
    title.textContent = s.t; lede.textContent = s.lede;
    list.innerHTML = s.items.map((x) => `<li>${x}</li>`).join("");
    hud.textContent = `${String(i + 1).padStart(2, "0")} / 06 · ${s.tag}`;
    panel.setAttribute("aria-labelledby", `svc-tab-${i}`);
    svc.showcase?.show(i);
  };
  btns.forEach((b, i) => b.addEventListener("click", () => select(i)));
  tabs.addEventListener("keydown", (e) => {
    const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
    if (d === undefined) return;
    e.preventDefault(); select((cur + d + 6) % 6, true);
  });
  select(0);
  return select;
}

/* ───────── industries ───────── */
function renderIndustries() {
  const wide = new Set([0, 1]);
  $("#inds").innerHTML = DOMAINS.map((d, i) => `
    <article class="ind${wide.has(i) ? " ind--wide" : ""}" style="--c:${d.g[2]}">
      <div class="ind__top"><span class="ind__ic"><svg viewBox="0 0 64 64">${ICONS[d.icon]}</svg></span><h3>${d.t}</h3><span class="ind__n mono">${String(d.items.length).padStart(2, "0")}</span></div>
      <ul>${d.items.map(([t, s]) => `<li>${t}${s ? `<small>${s}</small>` : ""}</li>`).join("")}</ul>
    </article>`).join("");
}

/* ───────── nav: scrolled state, active link, mobile menu ───────── */
function initNav() {
  const nav = $("#nav"), burger = $("#burger"), menu = $("#menu");
  const onScroll = () => nav.classList.toggle("is-scrolled", scrollY > 8);
  addEventListener("scroll", onScroll, { passive: true }); onScroll();
  const links = $$(".nav__links a");
  const io = new IntersectionObserver((entries) => entries.forEach((e) => {
    if (!e.isIntersecting) return;
    links.forEach((a) => a.classList.toggle("is-active", a.hash === `#${e.target.id}`));
  }), { rootMargin: "-45% 0px -50% 0px" });
  $$("main section[id]").forEach((s) => io.observe(s));
  const close = () => { menu.classList.remove("is-open"); burger.setAttribute("aria-expanded", "false"); };
  burger.addEventListener("click", () => { const open = !menu.classList.contains("is-open"); menu.classList.toggle("is-open", open); burger.setAttribute("aria-expanded", String(open)); });
  $$("a", menu).forEach((a) => a.addEventListener("click", close));
}

function initClock() {
  const fmt = new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Kolkata", hour: "2-digit", minute: "2-digit", hour12: false });
  const tick = () => { $("#clock").textContent = fmt.format(new Date()); };
  tick(); setInterval(tick, 15000);
  $("#year").textContent = new Date().getFullYear();
}

/* ───────── boot: UI first, then the 3D stages (lazy, so text is interactive immediately) ───────── */
initNav();
renderIndustries();
initClock();
const engage = initEngage();
initBrief(engage);
$$("#heroChips button").forEach((b) => b.addEventListener("click", () => { selectService(+b.dataset.i); $("#services").scrollIntoView({ behavior: "smooth" }); }));
$("#waScope").addEventListener("click", (e) => { e.preventDefault(); $("#hire").scrollIntoView({ behavior: "smooth" }); });

const selectService = initServices();
let heroStage = null;
initDevops((v) => heroStage?.pulse?.(v));

const webgl = (() => { try { return !!document.createElement("canvas").getContext("webgl2"); } catch { return false; } })();
if (webgl) {
  Promise.all([import("./gl/hero.js"), import("./gl/showcase.js"), import("./gl/wave.js")]).then(([h, s, w]) => {
    const showcase = s.initShowcase($("#svcGL"));
    svc.showcase = showcase; showcase.show(svc.cur);
    heroStage = h.initHeroScene($("#heroGL"), {
      hud: $("#heroHud"),
      onSelect: (i) => { selectService(i); $("#services").scrollIntoView({ behavior: "smooth" }); },
    });
    w.initWave($("#waveGL"));
  });
} else {
  document.documentElement.classList.add("no-webgl");
}

