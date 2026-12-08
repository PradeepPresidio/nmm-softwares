import "@fontsource-variable/inter-tight";
import "@fontsource-variable/jetbrains-mono";
import "./styles/app.css";

import { $, $$ } from "./core/utils.js";
import { SERVICES, DOMAINS, ICONS } from "./data.js";
import { initDevops } from "./ui/devops.js";
import { initEngage, initBrief } from "./ui/engage.js";


/* ───────── what we do: one row per service ───────── */
function renderServices() {
  $("#srows").innerHTML = SERVICES.map((s, i) => {
    const n = String(i + 1).padStart(2, "0");
    return `
    <article class="srow${s.items.length > 6 ? " srow--long" : ""}" id="svc-${i}">
      <div class="viewport srow__viz">
        <canvas aria-label="Live 3D model for ${s.t}. Drag to turn it." role="img"></canvas>
        <div class="hud hud--tl mono">${n} · ${s.tag}</div>
        <div class="hud hud--br mono">drag to turn</div>
      </div>
      <div class="srow__body">
        <span class="srow__n mono">${n} / 06 · ${s.tag.toUpperCase()}</span>
        <h3>${s.t}</h3>
        <p>${s.lede}</p>
        <ul class="ticks">${s.items.map((x) => `<li>${x}</li>`).join("")}</ul>
      </div>
    </article>`;
  }).join("");
}
const goService = (i) => $(`#svc-${i}`).scrollIntoView({ behavior: "smooth", block: "start" });

/* ───────── industries ───────── */
function renderIndustries() {
  const wide = new Set([0, 1]);
  $("#inds").innerHTML = DOMAINS.map((d, i) => `
    <article class="ind${wide.has(i) ? " ind--wide" : ""}" style="--c:${d.g[2]}">
      <div class="viewport ind__viz"><canvas role="img" aria-label="3D illustration: ${d.t}"></canvas></div>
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
renderServices();
renderIndustries();
initClock();
const engage = initEngage();
initBrief(engage);
$$("#heroChips button").forEach((b) => b.addEventListener("click", () => goService(+b.dataset.i)));
$("#waScope").addEventListener("click", (e) => { e.preventDefault(); $("#hire").scrollIntoView({ behavior: "smooth" }); });

let heroStage = null;
initDevops((v) => heroStage?.pulse?.(v));

const webgl = (() => { try { return !!document.createElement("canvas").getContext("webgl2"); } catch { return false; } })();
if (webgl) {
  // build each 3D view only when it comes near the screen: fast first load, low memory on phones
  const whenNear = (el, fn) => {
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { io.disconnect(); fn(); } }, { rootMargin: "600px 0px" });
    io.observe(el);
  };
  import("./gl/hero.js").then((h) => {
    heroStage = h.initHeroScene($("#heroGL"), { hud: $("#heroHud"), onSelect: goService });
  });
  $$(".srow__viz canvas").forEach((c, i) => whenNear(c.parentElement, () => import("./gl/showcase.js").then((s) => s.initServiceView(c, i))));
  $$(".ind__viz canvas").forEach((c, i) => whenNear(c.parentElement, () => import("./gl/usecases.js").then((u) => u.initUseCaseView(c, DOMAINS[i]))));
  whenNear($("#waveGL").parentElement, () => import("./gl/wave.js").then((w) => w.initWave($("#waveGL"))));
} else {
  document.documentElement.classList.add("no-webgl");
}

