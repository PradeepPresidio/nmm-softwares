import { $, $$, inr } from "../core/utils.js";

/* ───────── Engagement model + EMI calculator (illustrative split) ───────── */
export function initEngage() {
  const models = $$(".model");
  let model = models[0].dataset.model;
  const touched = { model: false, budget: false };
  const subs = [];
  const emit = () => subs.forEach((f) => f());

  const pick = (m) => {
    models.forEach((x) => { const on = x === m; x.classList.toggle("is-active", on); x.setAttribute("aria-checked", String(on)); x.tabIndex = on ? 0 : -1; });
    model = m.dataset.model; touched.model = true; emit();
  };
  models.forEach((m, i) => { m.tabIndex = i ? -1 : 0; m.addEventListener("click", () => pick(m)); });
  $(".models").addEventListener("keydown", (e) => {
    const i = models.indexOf(document.activeElement);
    const d = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (i < 0 || !d) return;
    e.preventDefault();
    const n = models[(i + d + models.length) % models.length]; n.focus(); pick(n);
  });

  const range = $("#emiAmount"), amt = $("#emiAmountOut"), out = $("#emiOut"), bars = $("#emiBars");
  const tenures = $$(".seg button");
  let months = 6, shown = 0, raf = 0;
  const animateTo = (v) => {
    cancelAnimationFrame(raf);
    const from = shown, t0 = performance.now();
    const step = (now) => {
      const k = Math.min(1, (now - t0) / 450), e = 1 - Math.pow(1 - k, 3);
      shown = from + (v - from) * e;
      out.textContent = `₹${inr.format(Math.round(shown / 10) * 10)}`;
      if (k < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  };
  const update = () => {
    const v = +range.value;
    range.style.setProperty("--p", `${((v - range.min) / (range.max - range.min)) * 100}%`);
    amt.textContent = `₹${inr.format(v)}`;
    bars.innerHTML = "<i></i>".repeat(months);
    animateTo(v / months);
  };
  range.addEventListener("input", () => { touched.budget = true; update(); emit(); });
  tenures.forEach((b) => b.addEventListener("click", () => {
    tenures.forEach((x) => { const on = x === b; x.classList.toggle("is-active", on); x.setAttribute("aria-checked", String(on)); });
    months = +b.dataset.m; touched.budget = true; update(); emit();
  }));
  update();

  return { get model() { return model; }, get budget() { return +range.value; }, get months() { return months; }, touched, onChange: (f) => subs.push(f) };
}

/* ───────── Brief → live WhatsApp preview → wa.me ───────── */
export function initBrief(engage, release) {
  const form = $("#brief"), err = $("#briefErr"), text = $("#waText"), ticks = $("#waTicks"), state = $("#waState"), scope = $("#waScope");
  const compose = () => {
    const name = form.name.value.trim();
    const needs = $$('input[name="need"]:checked', form).map((x) => x.value);
    const msg = form.msg.value.trim();
    const lines = [`Hi NMM Softwares${name ? `, I'm ${name}` : ""}.`];
    if (needs.length) lines.push(`I need help with: ${needs.join(", ")}.`);
    if (engage.touched.model) lines.push(`Preferred engagement: ${engage.model}.`);
    if (engage.touched.budget) lines.push(`Indicative budget: ₹${inr.format(engage.budget)} (EMI over ${engage.months} months).`);
    if (release.line) lines.push(release.line);
    if (msg) lines.push("", msg);
    return { name, needs, msg, body: lines.join("\n") };
  };
  const render = () => {
    text.textContent = compose().body;
    ticks.textContent = ""; ticks.classList.remove("is-read"); state.textContent = "preview";
    const parts = [engage.touched.model && engage.model, engage.touched.budget && `₹${inr.format(engage.budget)} / ${engage.months} mo`].filter(Boolean);
    scope.textContent = parts.length ? `${parts.join(" · ")} · change ↑` : "+ add engagement model & budget";
  };
  form.addEventListener("input", render);
  form.addEventListener("change", render);
  engage.onChange(render);
  release.onChange(render);
  render();
  form.addEventListener("submit", (e) => {
    e.preventDefault();
    const { name, needs, msg, body } = compose();
    if (!name) { err.textContent = "Please tell us your name."; form.name.focus(); return; }
    if (!needs.length && !msg) { err.textContent = "Pick a service or describe your idea."; return; }
    err.textContent = "";
    state.textContent = "sent"; ticks.textContent = "✓✓"; ticks.classList.add("is-read");
    setTimeout(() => window.open(`https://wa.me/916380148971?text=${encodeURIComponent(body)}`, "_blank", "noopener"), 400);
  });

  return {
    /** tick options in the brief on the visitor's behalf */
    need(values) {
      $$('input[name="need"]', form).forEach((x) => { if (values.includes(x.value)) x.checked = true; });
      render();
    },
  };
}
