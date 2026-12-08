import { $, $$ } from "../core/utils.js";

/**
 * A playable, clearly-labelled simulation of the release + monitoring workflow
 * the studio runs for clients. "Deploy a release" runs the pipeline on demand;
 * "Simulate an outage" fails a health check and shows the automatic rollback.
 * No fabricated metrics: every line describes a process, not a number.
 */

const DEPLOY = [
  { stage: 0, lines: [
    ["t-dim", "$ git push origin main"],
    ["", "→ webhook received · {sha}"],
    ["t-cy", "› pipeline queued · {label}"],
  ] },
  { stage: 1, lines: [
    ["", "› installing dependencies (cached)"],
    ["t-vi", "› docker build -t {app}:{ver} ."],
    ["t-ok", "✓ image built"],
  ] },
  { stage: 2, lines: [
    ["", "› unit tests ✓  integration ✓"],
    ["", "› e2e · chrome · safari · android ✓"],
    ["t-ok", "✓ security scan clean"],
  ] },
  { stage: 3, lines: [
    ["", "› rolling update · zero-downtime strategy"],
    ["", "› health checks ✓ ✓ ✓"],
    ["t-ok", "✓ released {ver}"],
  ] },
  { stage: 4, lines: [
    ["", "› uptime probes armed"],
    ["t-ok", "● production healthy · monitoring armed"],
  ] },
];

const SEED = [
  ["t-dim", "── previous run · v1.4.0 ──"],
  ["t-dim", "$ git push origin main"],
  ["t-dim", "› docker build -t app:v1.4.0 ."],
  ["t-dim", "✓ image built"],
  ["t-dim", "› unit tests ✓  integration ✓"],
  ["t-dim", "› e2e · chrome · safari · android ✓"],
  ["t-dim", "✓ security scan clean"],
  ["t-dim", "› rolling update · zero-downtime strategy"],
  ["t-dim", "✓ released v1.4.0"],
  ["t-dim", "● production healthy · monitoring armed"],
  ["t-cy", "› waiting · press Deploy a release"],
];

export function initDevops(onPulse) {
  const term = $("#term"), verEl = $("#termVer"), status = $("#opsStatus");
  const stages = $$(".stage"), conns = $$(".conn");
  const deployBtn = $("#opsDeploy"), breakBtn = $("#opsBreak"), monOk = $("#monOk"), alerts = $("#mAlerts");
  let minor = 4, patch = 0, busy = false, auto = false;
  const chart = initChart();

  const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
  const sha = () => Math.random().toString(16).slice(2, 9);
  const ver = () => `v1.${minor}.${patch}`;

  const print = (cls, text) => {
    const d = document.createElement("div");
    if (cls) d.className = cls;
    d.textContent = text;
    term.appendChild(d);
    while (term.children.length > 14) term.firstChild.remove();
  };
  SEED.forEach(([c, t]) => print(c, t));

  const setStage = (i, state) => {
    const s = stages[i];
    s.classList.remove("is-running", "is-done", "is-fail", "is-rollback");
    if (state) s.classList.add(`is-${state === "recovered" ? "done" : state === "rollingback" ? "rollback" : state}`);
    s.querySelector(".stage__state").textContent = { running: "running", done: "passed", fail: "failing", rollback: "rolled back", rollingback: "rolling back", recovered: "recovered" }[state] || "idle";
  };
  const pulse = (v) => onPulse?.(v);
  const setStatus = (txt, cls) => { status.textContent = txt; status.className = `ops-status mono ${cls || ""}`; };
  const lock = (on) => { busy = on; deployBtn.disabled = on; breakBtn.disabled = on; };

  async function deploy(byUser) {
    if (busy) return;
    lock(true);
    patch += 1; if (patch > 9) { patch = 0; minor += 1; }
    verEl.textContent = ver();
    stages.forEach((_, i) => setStage(i, null));
    conns.forEach((c) => c.classList.remove("is-flow"));
    setStatus(`◌ Deploying ${ver()}…`, "is-run");
    const vars = { sha: sha(), ver: ver(), app: "app", label: "main" };
    print("t-dim", " ");
    for (const step of DEPLOY) {
      setStage(step.stage, "running");
      for (const [cls, raw] of step.lines) {
        print(cls, raw.replace(/\{(\w+)\}/g, (_, k) => vars[k]));
        await sleep(260 + Math.random() * 260);
      }
      setStage(step.stage, "done");
      conns[step.stage]?.classList.add("is-flow");
      pulse(0.12);
      await sleep(180);
    }
    if (byUser) print("t-cy", `★ ${ver()} shipped by you`);
    setStatus("● Production healthy", "is-ok");
    pulse(0.3);
    lock(false);
  }

  async function outage() {
    if (busy) return;
    lock(true);
    const bad = ver();
    print("t-dim", " ");
    setStage(4, "fail");
    monOk.classList.add("is-bad"); monOk.lastChild.textContent = "Incident detected";
    alerts.textContent = "Firing";
    setStatus("▲ Incident · health checks failing", "is-bad");
    chart.incident(true);
    print("t-warn", `▲ alert: health check failing on ${bad}`);
    await sleep(700);
    print("", "› paging on-call · opening incident");
    await sleep(700);
    print("t-cy", "› auto-rollback to last healthy release");
    setStage(3, "rollingback");
    await sleep(1100);
    patch = Math.max(0, patch - 1);
    verEl.textContent = ver();
    print("t-ok", `✓ rolled back to ${ver()} · traffic restored`);
    setStage(3, "rollback");
    chart.incident(false);
    await sleep(700);
    setStage(4, "recovered");
    monOk.classList.remove("is-bad"); monOk.lastChild.textContent = "All systems normal";
    alerts.textContent = "Armed";
    print("t-ok", "● incident resolved · post-mortem logged");
    setStatus("● Recovered · production healthy", "is-ok");
    pulse(0.3);
    lock(false);
  }

  const reveal = () => {
    const c = $(".console").getBoundingClientRect();
    if (c.bottom > innerHeight + 40) $(".ops").scrollIntoView({ behavior: "smooth", block: "start" });
  };
  let autoTimer = null;
  deployBtn.addEventListener("click", () => { clearTimeout(autoTimer); auto = true; reveal(); deploy(true); });
  breakBtn.addEventListener("click", () => { clearTimeout(autoTimer); auto = true; reveal(); outage(); });

  // one automatic run the first time the section is reached, so it's never a dead panel
  // give the visitor a moment to press a button themselves before the demo self-runs
  const io = new IntersectionObserver(([e]) => {
    if (!e.isIntersecting) return;
    io.disconnect();
    if (!auto) autoTimer = setTimeout(() => { if (!auto) { auto = true; deploy(false); } }, 3000);
  }, { threshold: 0.4 });
  io.observe($("#pipeline"));
}

/* ───────────── Response-time sparkline (canvas 2D, DPR-aware, purely illustrative) ───────────── */
function initChart() {
  const cv = $("#monChart"), ctx = cv.getContext("2d");
  const N = 80;
  const series = Array.from({ length: N }, (_, i) => 80 + Math.sin(i / 6) * 10 + Math.random() * 8);
  let w = 0, h = 0, on = false, offset = 0, last = 0, raf, bad = false, badMix = 0;

  const size = () => {
    const dpr = Math.min(devicePixelRatio || 1, 2);
    w = cv.clientWidth; h = cv.clientHeight;
    cv.width = w * dpr; cv.height = h * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  new ResizeObserver(size).observe(cv);

  const Y = (v) => h - (v / 160) * (h - 16) - 8;
  const path = (step) => {
    ctx.beginPath();
    for (let i = 0; i < N; i++) {
      const x = (i - offset) * step, y = Y(series[i]);
      if (!i) ctx.moveTo(x, y);
      else { const px = (i - 1 - offset) * step, py = Y(series[i - 1]); ctx.bezierCurveTo((px + x) / 2, py, (px + x) / 2, y, x, y); }
    }
  };

  const draw = (t) => {
    if (!on) return;
    raf = requestAnimationFrame(draw);
    const dt = Math.min(64, t - (last || t)); last = t;
    offset += dt / 700;
    badMix += ((bad ? 1 : 0) - badMix) * 0.06;
    if (offset >= 1) {
      offset -= 1;
      series.shift();
      const prev = series[N - 2];
      const target = bad ? 140 : 82;
      series.push(Math.max(50, Math.min(155, prev + (Math.random() - 0.5) * (bad ? 24 : 10) + (target - prev) * (bad ? 0.35 : 0.12))));
    }
    const step = w / (N - 2);
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(233,238,251,0.06)"; ctx.lineWidth = 1;
    for (let i = 1; i < 4; i++) { const y = (h / 4) * i; ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }

    const r = Math.round(143 + (255 - 143) * badMix), g = Math.round(211 - 120 * badMix), b = Math.round(255 - 140 * badMix);
    path(step);
    ctx.strokeStyle = `rgb(${r},${g},${b})`; ctx.lineWidth = 2;
    ctx.shadowColor = `rgba(${r},${g},${b},0.7)`; ctx.shadowBlur = 10; ctx.stroke(); ctx.shadowBlur = 0;
    ctx.lineTo(w + step, h); ctx.lineTo(-step, h); ctx.closePath();
    const grad = ctx.createLinearGradient(0, 0, 0, h);
    grad.addColorStop(0, `rgba(${r},${g},${b},0.28)`); grad.addColorStop(1, `rgba(${r},${g},${b},0)`);
    ctx.fillStyle = grad; ctx.fill();
    const lx = Math.min((N - 1 - offset) * step, w - 4);
    ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(lx, Y(series[N - 1]), 3, 0, Math.PI * 2); ctx.fill();
  };

  new IntersectionObserver(([e]) => {
    on = e.isIntersecting;
    if (on) { last = 0; size(); cancelAnimationFrame(raf); raf = requestAnimationFrame(draw); } else cancelAnimationFrame(raf);
  }).observe(cv);
  return {
    incident(v) {
      bad = v;
      if (v) for (let k = 0; k < 18; k++) { const i = N - 18 + k; series[i] = Math.max(series[i], 70 + (k / 17) * 82 + Math.random() * 6); }
    },
  };
}
