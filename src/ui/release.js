import { $, $$ } from "../core/utils.js";

/* ───────── Release planner: which rights open when (illustrative) ─────────
   The ruler runs from 10 weeks before release to 20 weeks after it. Bars are
   positioned in percent, so the timeline is fluid at every width. */
const FROM = -10, TO = 20, SPAN = TO - FROM;
const pct = (w) => ((w - FROM) / SPAN) * 100;
const weeks = (n) => `${n} week${n === 1 ? "" : "s"}`;

export function initRelease() {
  const root = $("#planner"), range = $("#relGap"), out = $("#relGapOut"), text = $("#relText"), add = $("#relAdd"), gapRow = $("#relGapRow");
  const formats = $$("[data-format]", root), toggles = $$("[data-track]", root);
  const MOVIE_ONLY = ["theatre", "satellite"], TV_AFTER = 4; // TV follows streaming
  const on = { theatre: true, ott: true, satellite: true, audio: true, marketing: true };
  let format = "movie", added = false;
  const subs = [];

  $("#relRuler").innerHTML = [-8, -4, 0, 4, 8, 12, 16].map((w) => `<span style="left:${pct(w)}%"${w === 0 ? ' class="is-zero"' : ""}>${w === 0 ? "Release" : `${w > 0 ? "+" : "−"}${Math.abs(w)}w`}</span>`).join("");

  const plan = () => {
    const theatre = on.theatre && format === "movie", satellite = on.satellite && format === "movie", gap = +range.value;
    const bars = {};
    if (on.marketing) bars.marketing = [-8, 2, "Campaign"];
    if (on.audio) bars.audio = [-5, TO, "Soundtrack"];
    if (theatre) bars.theatre = [0, on.ott ? gap : 8, "Cinemas"];
    if (on.ott) bars.ott = [theatre ? gap : 0, TO, format === "movie" ? "Streaming" : "Episodes"];
    if (satellite) bars.satellite = [on.ott ? bars.ott[0] + TV_AFTER : theatre ? 8 : 0, TO, "TV premiere"];
    return { theatre, satellite, gap, bars };
  };
  const names = () => {
    const { theatre, satellite } = plan();
    return [theatre && "theatre", on.ott && "OTT", satellite && "satellite", on.audio && "audio", on.marketing && "marketing"].filter(Boolean);
  };
  const line = () => {
    const { theatre, gap } = plan(), n = names();
    return `Release plan: ${format === "movie" ? "movie" : "web series"}, ${n.join(" + ")}${theatre && on.ott ? `, OTT ${weeks(gap)} after theatres` : ""}.`;
  };
  const describe = () => {
    const { theatre, satellite, gap, bars } = plan();
    if (!Object.keys(bars).length) return "Switch on at least one track to see a plan.";
    const s = [];
    if (theatre && on.ott) s.push(`Theatres first, then streaming ${weeks(gap)} later.`);
    else if (theatre) s.push(satellite ? "Theatres first." : "A theatre-only release.");
    else if (on.ott) s.push(format === "movie" ? "Straight to streaming on release day." : "Episodes go live on release day.");
    if (satellite) s.push(on.ott ? `The TV premiere follows ${weeks(TV_AFTER)} after streaming starts.` : theatre ? "The TV premiere follows 8 weeks later." : "A TV premiere on release day.");
    if (on.audio) s.push(theatre || on.ott || satellite ? "Music comes out 5 weeks before release." : "A music-only release.");
    if (on.marketing) s.push("Marketing starts 8 weeks before release.");
    return s.join(" ");
  };

  const render = () => {
    const { theatre, gap, bars } = plan(), any = Object.keys(bars).length > 0;
    formats.forEach((b) => { const k = b.dataset.format === format; b.classList.toggle("is-active", k); b.setAttribute("aria-checked", String(k)); b.tabIndex = k ? 0 : -1; });
    toggles.forEach((b) => {
      const k = b.dataset.track, off = MOVIE_ONLY.includes(k) && format === "series";
      b.disabled = off; b.setAttribute("aria-pressed", String(on[k] && !off));
    });
    $$(".lane", root).forEach((l) => {
      const b = bars[l.dataset.lane], el = $("i", l);
      l.classList.toggle("is-off", !b);
      if (!b) return;
      el.style.left = `${pct(b[0])}%`; el.style.width = `${pct(b[1]) - pct(b[0])}%`;
      el.classList.toggle("is-open", b[1] === TO);
      $("span", el).textContent = b[2];
    });
    const live = theatre && on.ott;
    range.disabled = !live; gapRow.classList.toggle("is-off", !live);
    range.style.setProperty("--p", `${((gap - range.min) / (range.max - range.min)) * 100}%`);
    out.textContent = live ? weeks(gap) : "not needed";
    text.textContent = describe();
    add.disabled = !any;
    add.textContent = added ? "Added to your brief ✓" : "Add this plan to my brief →";
  };
  const change = () => { if (added && !names().length) added = false; render(); subs.forEach((f) => f()); };

  formats.forEach((b, i) => {
    b.addEventListener("click", () => { format = b.dataset.format; change(); });
    b.addEventListener("keydown", (e) => {
      if (!["ArrowRight", "ArrowLeft", "ArrowUp", "ArrowDown"].includes(e.key)) return;
      e.preventDefault(); const n = formats[(i + 1) % formats.length]; n.focus(); n.click();
    });
  });
  toggles.forEach((b) => b.addEventListener("click", () => { on[b.dataset.track] = !on[b.dataset.track]; change(); }));
  range.addEventListener("input", change);
  render();

  return {
    /** the plan as one line of the WhatsApp brief, once the visitor has added it */
    get line() { return added ? line() : ""; },
    /** the matching "I need help with" options */
    get needs() {
      const { theatre, satellite } = plan();
      return [theatre && "Theatre distribution", on.ott && (format === "movie" ? "Movie OTT distribution" : "Web series OTT distribution"), satellite && "Satellite rights", on.audio && "Audio rights", on.marketing && "Movie marketing"].filter(Boolean);
    },
    onChange: (f) => subs.push(f),
    onAdd: (f) => add.addEventListener("click", () => { added = true; render(); subs.forEach((s) => s()); f(); }),
  };
}
