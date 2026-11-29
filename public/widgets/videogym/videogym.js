/* Synced from VideoGym/site/static/js/videogym.js by scripts/sync-videogym-widgets.mjs — do not edit here. */
/* VideoGym project page — charts, diagrams and interactive demos.
   No dependencies besides KaTeX (optional). All numbers are taken from the paper;
   anything illustrative is labelled as such on the page.
   Bilingual: <html lang="zh-CN"> switches visible strings via t(en, zh).
   Model inputs/outputs (questions, think/action text) stay in English on purpose. */
(() => {
  "use strict";

  /* ---------------------------------------------------------------- config */
  // Fill these in when the artifacts are public. Empty → rendered as "soon".
  const LINKS = {
    paper: "",   // e.g. "static/VideoGym.pdf" or the arXiv PDF
    arxiv: "",   // e.g. "https://arxiv.org/abs/XXXX.XXXXX"
    code: "",    // e.g. "https://github.com/<org>/VideoGym"
    models: "",  // e.g. Hugging Face model page
    data: "",    // e.g. Hugging Face dataset page
  };

  const ZH = (document.documentElement.lang || "").toLowerCase().startsWith("zh");
  const t = (en, zh) => (ZH ? zh : en);

  /* ---------------------------------------------------------------- helpers */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const SVGNS = "http://www.w3.org/2000/svg";
  const STYLE_KEYS = new Set(["fill", "stroke", "stroke-dasharray", "stroke-width", "opacity", "font-weight", "font-size", "font-style"]);
  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function S(tag, attrs, parent) {
    const n = document.createElementNS(SVGNS, tag);
    if (attrs) for (const k in attrs) {
      const v = attrs[k];
      if (v == null) continue;
      if (k === "text") n.textContent = v;
      else if (STYLE_KEYS.has(k)) n.style.setProperty(k, v);
      else n.setAttribute(k, v);
    }
    if (parent) parent.appendChild(n);
    return n;
  }
  function H(tag, attrs, parent) {
    const n = document.createElement(tag);
    if (attrs) for (const k in attrs) {
      const v = attrs[k];
      if (v == null) continue;
      if (k === "text") n.textContent = v;
      else if (k === "html") n.innerHTML = v; // only for static strings authored in this file
      else if (k === "class") n.className = v;
      else if (k === "style") n.style.cssText = v;
      else n.setAttribute(k, v);
    }
    if (parent) parent.appendChild(n);
    return n;
  }
  const f1 = (v) => (Math.round(v * 10) / 10).toFixed(1);
  const sgn = (v, d = 1) => (v > 0 ? "+" : v < 0 ? "−" : "±") + Math.abs(v).toFixed(d);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const ease = (x) => 1 - Math.pow(1 - x, 3);

  // horizontal bar: square at baseline (x0), 4px rounded data end
  function hbar(x0, x1, y, h, r = 4) {
    const w = x1 - x0;
    if (w <= 0.5) return `M${x0},${y}H${x0 + 0.5}V${y + h}H${x0}Z`;
    r = Math.min(r, w, h / 2);
    return `M${x0},${y}H${x1 - r}Q${x1},${y} ${x1},${y + r}V${y + h - r}Q${x1},${y + h} ${x1 - r},${y + h}H${x0}Z`;
  }
  // vertical bar from baseline y0 to y1 (y1 may be above or below baseline)
  function vbar(x, w, y0, y1, r = 4) {
    const up = y1 < y0, hgt = Math.abs(y0 - y1);
    if (hgt < 0.5) return `M${x},${y0 - 1}H${x + w}V${y0 + 1}H${x}Z`;
    r = Math.min(r, hgt, w / 2);
    if (up) return `M${x},${y0}V${y1 + r}Q${x},${y1} ${x + r},${y1}H${x + w - r}Q${x + w},${y1} ${x + w},${y1 + r}V${y0}Z`;
    return `M${x},${y0}V${y1 - r}Q${x},${y1} ${x + r},${y1}H${x + w - r}Q${x + w},${y1} ${x + w},${y1 - r}V${y0}Z`;
  }

  /* ---------------------------------------------------------------- tooltip */
  const tip = $("#tip");
  function fillTip(spec) {
    tip.replaceChildren();
    if (spec.value != null) H("div", { class: "tv", text: spec.value }, tip);
    if (spec.label) H("div", { class: "tl", text: spec.label }, tip);
    (spec.rows || []).forEach(([k, v]) => {
      const r = H("div", { class: "row" }, tip);
      H("span", { class: "tl", text: k }, r);
      H("b", { text: v }, r);
    });
    if (spec.note) H("div", { class: "tl", text: spec.note, style: "margin-top:4px;font-size:11.5px" }, tip);
  }
  function placeTip(e) {
    let x, y;
    if (e && e.clientX != null && e.type && e.type.indexOf("pointer") === 0) { x = e.clientX; y = e.clientY; }
    else { const r = e.target.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top; }
    const tw = tip.offsetWidth, th = tip.offsetHeight;
    let left = x + 14, top = y - th - 12;
    if (left + tw > window.innerWidth - 8) left = Math.max(8, x - tw - 14);
    if (top < 8) top = y + 18;
    tip.style.left = left + "px"; tip.style.top = top + "px";
  }
  function bindTip(node, specFn) {
    node.setAttribute("tabindex", "0");
    const show = (e) => { fillTip(specFn()); tip.classList.add("on"); placeTip(e); };
    node.addEventListener("pointerenter", show);
    node.addEventListener("pointermove", placeTip);
    node.addEventListener("pointerleave", () => tip.classList.remove("on"));
    node.addEventListener("focus", show);
    node.addEventListener("blur", () => tip.classList.remove("on"));
  }

  /* ---------------------------------------------------------------- responsive chart registry */
  const registry = [];
  function chart(id, draw) {
    const c = document.getElementById(id);
    if (!c) return null;
    const entry = { c, draw, w: 0, redraw() { const w = Math.max(260, Math.floor(c.clientWidth)); entry.w = w; c.replaceChildren(); draw(c, w); } };
    registry.push(entry);
    entry.redraw();
    if (ro) ro.observe(c);
    return entry;
  }
  const ro = "ResizeObserver" in window ? new ResizeObserver((entries) => {
    for (const e of entries) {
      const en = registry.find((x) => x.c === e.target);
      if (!en) continue;
      const w = Math.floor(e.contentRect.width);
      if (Math.abs(w - en.w) > 6) en.redraw();
    }
  }) : null;

  function svgRoot(c, w, h, label) {
    return S("svg", { viewBox: `0 0 ${w} ${h}`, width: w, height: h, role: "img", "aria-label": label }, c);
  }
  function tabs(container, items, onSelect, initial = 0) {
    container.replaceChildren();
    const btns = items.map((it, i) => {
      const b = H("button", { type: "button", role: "tab", "aria-selected": String(i === initial), text: it.label }, container);
      b.addEventListener("click", () => { btns.forEach((x) => x.setAttribute("aria-selected", String(x === b))); onSelect(it, i); });
      return b;
    });
    return btns;
  }
  function bindTabs(container, onSelect) {
    const btns = $$("button", container);
    btns.forEach((b) => b.addEventListener("click", () => {
      btns.forEach((x) => x.setAttribute("aria-selected", String(x === b)));
      onSelect(b.dataset.k);
    }));
  }

  /* ---------------------------------------------------------------- data (paper) */
  const BENCH = ["EgoLifeQA", "Ego-R1 Bench", "HippoVlog", "LVBench", "Video-MME (Long)"];
  const GROUP_NAME = {
    "Long-video models": t("Long-video models", "长视频模型"),
    "RAG-based methods": t("RAG-based methods", "基于 RAG 的方法"),
    "Memory and retrieval agents": t("Memory and retrieval agents", "记忆与检索 agent"),
    ours: t("Ours: training progression", "我们的方法：训练各阶段"),
  };
  const METHODS = [
    { n: "VideoChat-Flash", s: "7B", g: "Long-video models", v: [34.6, 41.3, 61.2, 47.9, 54.8], a: 48.0 },
    { n: "Time-R1", s: "7B", g: "Long-video models", v: [45.1, 43.6, 57.4, 40.2, 52.7], a: 47.8 },
    { n: "Video-RTS", s: "7B", g: "Long-video models", v: [45.7, 44.8, 62.3, 45.1, 54.4], a: 50.5 },
    { n: "LightRAG", s: "–", g: "RAG-based methods", v: [43.2, 42.5, 47.1, 31.6, 42.4], a: 41.4 },
    { n: "Video-RAG", s: "7B", g: "RAG-based methods", v: [43.9, 41.7, 59.3, 38.5, 54.9], a: 47.7 },
    { n: "HippoRAG", s: "–", g: "RAG-based methods", v: [55.2, 52.4, 60.6, 45.3, 48.7], a: 52.4 },
    { n: "EgoRAG", s: "–", g: "Memory and retrieval agents", v: [36.1, 40.4, 56.2, 34.6, 43.5], a: 42.2 },
    { n: "Conan", s: "7B", g: "Memory and retrieval agents", v: [38.7, 40.9, 63.4, 38.8, 52.6], a: 46.9 },
    { n: "M3-Agent", s: "8B", g: "Memory and retrieval agents", v: [50.4, 47.6, 66.2, 43.7, 50.1], a: 51.6 },
    { n: "Ego-R1", s: "3B", g: "Memory and retrieval agents", v: [44.6, 45.9, 64.3, 43.5, 63.8], a: 52.4 },
    { n: "HippoMM", s: "–", g: "Memory and retrieval agents", v: [52.3, 50.6, 77.2, 42.4, 48.3], a: 54.2 },
    { n: "WorldMM-8B", s: "8B", g: "Memory and retrieval agents", v: [53.6, 49.5, 67.4, 52.3, 63.5], a: 57.3 },
    { n: "VideoAgent (training-free)", short: "VideoAgent (TF)", s: "8B", g: "ours", k: "ours", v: [54.1, 51.5, 66.8, 49.1, 54.0], a: 55.1 },
    { n: "VideoAgent + SFT", short: "+ SFT", s: "8B", g: "ours", k: "ours", v: [55.8, 54.3, 68.2, 51.8, 59.4], a: 57.9 },
    { n: "VideoAgent + RL (static tasks)", short: "+ RL (static)", s: "8B", g: "ours", k: "ours", v: [57.4, 55.6, 71.5, 53.7, 64.0], a: 60.4, sd: 0.5 },
    { n: "VideoGym (ours)", short: "VideoGym (ours)", s: "8B", g: "ours", k: "final", v: [61.5, 59.9, 75.5, 58.3, 69.0], a: 64.8, sd: 0.6 },
  ];
  const TYPES = [
    { k: "text", n: "Text-heavy", c: "var(--m-text)", share: 58, acc: [67.3, 70.1, 72.6, 73.9] },
    { k: "graph", n: "Graph-heavy", c: "var(--m-graph)", share: 15, acc: [41.8, 44.2, 47.0, 57.5] },
    { k: "visual", n: "Visual-heavy", c: "var(--m-visual)", share: 17, acc: [43.9, 46.8, 49.5, 57.0] },
    { k: "time", n: "Time-range", c: "var(--m-time)", share: 10, acc: [53.2, 56.4, 58.8, 64.2] },
  ];
  const STAGES = [t("Training-free", "免训练"), "+ SFT", t("+ RL (static tasks)", "+ RL（静态任务）"), t("+ RL (VideoGym)", "+ RL（VideoGym）")];
  const MCOL = { text: "var(--m-text)", graph: "var(--m-graph)", visual: "var(--m-visual)", time: "var(--m-time)", answer: "var(--m-answer)" };
  const MNAME = { text: "search_text", graph: "search_graph", visual: "search_visual", time: "search_time_range", answer: "answer" };

  /* ---------------------------------------------------------------- links / theme / misc */
  $$("[data-link]").forEach((a) => {
    const url = LINKS[a.dataset.link];
    if (url) { a.href = url; if (/^https?:/.test(url)) { a.target = "_blank"; a.rel = "noopener"; } }
    else { a.classList.add("soon"); a.removeAttribute("href"); a.setAttribute("aria-disabled", "true"); H("span", { class: "soon-tag", text: t("soon", "即将发布") }, a); }
  });

  $("#themeBtn") && $("#themeBtn").addEventListener("click", () => {
    const root = document.documentElement;
    const cur = root.getAttribute("data-theme");
    const sysDark = window.matchMedia && window.matchMedia("(prefers-color-scheme: dark)").matches;
    const isDark = cur ? cur === "dark" : sysDark;
    const next = isDark ? "light" : "dark";
    root.setAttribute("data-theme", next);
    try { localStorage.setItem("vg-theme", next); } catch (e) { /* storage unavailable */ }
  });

  const lb = $("#lightbox");
  if (lb) $("figure.fig img").forEach((img) => img.addEventListener("click", () => { $("img", lb).src = img.src; $("img", lb).alt = img.alt; lb.classList.add("on"); }));
  if (lb) lb.addEventListener("click", () => lb.classList.remove("on"));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && lb) lb.classList.remove("on"); });

  // active nav link
  const navLinks = $$(".nav-links a");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((ents) => {
      ents.forEach((en) => {
        if (!en.isIntersecting) return;
        navLinks.forEach((a) => a.classList.toggle("active", a.getAttribute("href") === "#" + en.target.id));
      });
    }, { rootMargin: "-45% 0px -50% 0px" });
    $$("section.sec").forEach((s) => io.observe(s));
  }

  // copy BibTeX
  $("#copyBib") && $("#copyBib").addEventListener("click", async () => {
    const txt = $("#bibCode").textContent;
    const btn = $("#copyBib");
    try { await navigator.clipboard.writeText(txt); }
    catch (e) {
      const r = document.createRange(); r.selectNodeContents($("#bibCode"));
      const s = window.getSelection(); s.removeAllRanges(); s.addRange(r);
      try { document.execCommand("copy"); } catch (e2) { /* ignore */ }
    }
    btn.textContent = t("Copied", "已复制"); setTimeout(() => (btn.textContent = t("Copy", "复制")), 1400);
  });

  /* ================================================================ 01 · bench chart (animated re-rank) */
  (function benchChart() {
    if (!$("#benchChart")) return;
    let sel = 5; // 5 = average
    const val = (m) => (sel === 5 ? m.a : m.v[sel]);
    const pos = new Map(); // method -> {y, v}
    let rows = new Map(), geo = null, anim = 0;
    const rowH = 26, barH = 16, top = 24;

    function build(cc, w) {
      const small = w < 600;
      const labelW = small ? 118 : 210;
      const x0 = labelW + 10, x1 = w - 46;
      const h = top + METHODS.length * rowH + 4;
      const svg = svgRoot(cc, w, h, t("Accuracy by method, ranked", "各方法准确率排名"));
      const xs = (v) => x0 + (v / 80) * (x1 - x0);
      geo = { xs, x0, x1, small };
      const grid = S("g", { class: "grid" }, svg);
      [0, 20, 40, 60, 80].forEach((tk) => {
        S("line", { x1: xs(tk), x2: xs(tk), y1: top - 6, y2: h - 2 }, grid);
        S("text", { x: xs(tk), y: top - 11, "text-anchor": "middle", text: String(tk) }, svg);
      });
      rows = new Map();
      METHODS.forEach((m) => {
        const g = S("g", { class: "row" }, svg);
        const lab = S("text", { x: x0 - 10, y: barH / 2 + 4, "text-anchor": "end", class: m.k ? "lbl-strong" : null, text: small ? (m.short || m.n) : m.n }, g);
        const fill = m.k === "final" ? "var(--accent)" : m.k === "ours" ? "var(--accent-mid)" : "var(--neutral-bar)";
        const bar = S("path", { class: "mark", fill }, g);
        const vt = S("text", { class: "val", y: barH / 2 + 4 }, g);
        const hit = S("rect", { class: "hit", x: 0, y: -4, width: w, height: rowH }, g);
        bindTip(hit, () => ({
          value: f1(val(m)) + "%" + (sel === 5 && m.sd ? ` ± ${m.sd}` : ""),
          label: m.n + (m.s && m.s !== "–" ? ` · ${m.s}` : ""),
          rows: sel === 5 ? BENCH.map((b, i) => [b, f1(m.v[i])]) : [[t("Five-benchmark avg", "五基准平均"), f1(m.a)]],
          note: m.g === "ours" ? t("Ours", "我们的方法") : GROUP_NAME[m.g],
        }));
        rows.set(m.n, { g, bar, vt, lab });
      });
      apply(true);
    }
    function apply(instant) {
      const order = METHODS.slice().sort((a, b) => val(b) - val(a));
      const target = new Map(order.map((m, i) => [m.n, { y: top + i * rowH, v: val(m) }]));
      const from = new Map(METHODS.map((m) => [m.n, pos.get(m.n) || target.get(m.n)]));
      cancelAnimationFrame(anim);
      const t0 = performance.now(), dur = instant || reduceMotion ? 0 : 600;
      const step = (now) => {
        const k = dur ? ease(Math.min(1, (now - t0) / dur)) : 1;
        METHODS.forEach((m) => {
          const a = from.get(m.n), b = target.get(m.n), r = rows.get(m.n);
          const y = a.y + (b.y - a.y) * k, v = a.v + (b.v - a.v) * k;
          r.g.setAttribute("transform", `translate(0,${y})`);
          const xe = geo.xs(v);
          r.bar.setAttribute("d", hbar(geo.x0, xe, 0, barH));
          r.vt.setAttribute("x", xe + 6);
          r.vt.textContent = f1(b.v);
          pos.set(m.n, { y, v });
        });
        if (k < 1) anim = requestAnimationFrame(step);
      };
      anim = requestAnimationFrame(step);
      note();
    }
    function note() {
      const base = METHODS.filter((m) => m.g !== "ours");
      const best = base.reduce((a, b) => (val(b) > val(a) ? b : a));
      const ours = METHODS[METHODS.length - 1];
      const d = val(ours) - val(best);
      const scope = sel === 5 ? t("On the five-benchmark average", "在五个基准的平均上") : t(`On ${BENCH[sel]}`, `在 ${BENCH[sel]} 上`);
      $("#benchNote").textContent = d >= 0
        ? t(`${scope}, VideoGym leads the strongest baseline (${best.n}, ${f1(val(best))}) by +${f1(d)} pp.`,
            `${scope}，VideoGym 比最强基线（${best.n}，${f1(val(best))}）高 ${f1(d)} pp。`)
        : t(`${scope}, ${best.n} is best (${f1(val(best))}); VideoGym is second at ${f1(val(ours))}.`,
            `${scope}，${best.n} 最高（${f1(val(best))}）；VideoGym 以 ${f1(val(ours))} 位列第二。`);
    }
    chart("benchChart", build);
    tabs($("#benchTabs"), [{ label: t("Average", "平均") }, ...BENCH.map((b) => ({ label: b }))], (_, i) => { sel = i === 0 ? 5 : i - 1; apply(false); });
  })();

  /* ================================================================ 01 · progression (dot-line) */
  chart("stairChart", (c, w) => {
    const vals = [55.1, 57.9, 60.4, 64.8];
    const h = 236, padL = 34, padR = 18, top = 26, bot = 52;
    const svg = svgRoot(c, w, h, t("Five-benchmark average across training stages", "各训练阶段的五基准平均"));
    const ys = (v) => top + (1 - (v - 50) / 17) * (h - top - bot);
    const xs = (i) => padL + 24 + i * ((w - padL - padR - 48) / 3);
    const grid = S("g", { class: "grid" }, svg);
    [50, 55, 60, 65].forEach((tk) => {
      S("line", { x1: padL, x2: w - padR, y1: ys(tk), y2: ys(tk) }, grid);
      S("text", { x: padL - 6, y: ys(tk) + 4, "text-anchor": "end", text: String(tk) }, svg);
    });
    S("line", { x1: padL, x2: w - padR, y1: ys(57.3), y2: ys(57.3), stroke: "var(--ink-3)", "stroke-width": 1 }, svg);
    S("text", { x: w - padR, y: ys(57.3) - 5, "text-anchor": "end", text: t("best baseline · WorldMM-8B 57.3", "最强基线 · WorldMM-8B 57.3"), "font-size": "11px" }, svg);
    let d = "";
    vals.forEach((v, i) => { d += (i ? "L" : "M") + xs(i) + "," + ys(v); });
    S("path", { d, fill: "none", stroke: "var(--accent-mid)", "stroke-width": 2, "stroke-linejoin": "round" }, svg);
    const LBL = w < 460
      ? [[t("TF", "免训练")], ["+SFT"], ["+RL", t("static", "静态")], ["+RL", "VideoGym"]]
      : [[t("Training-free", "免训练")], ["+ SFT"], ["+ RL", t("static tasks", "静态任务")], ["+ RL", "VideoGym"]];
    vals.forEach((v, i) => {
      const fin = i === 3;
      if (i > 0) {
        const mx = (xs(i) + xs(i - 1)) / 2, my = (ys(v) + ys(vals[i - 1])) / 2;
        S("text", { x: mx, y: my + 16, "text-anchor": "middle", text: "+" + f1(v - vals[i - 1]), fill: "var(--good)", "font-weight": 650, "font-size": "11.5px" }, svg);
      }
      S("circle", { cx: xs(i), cy: ys(v), r: fin ? 6.5 : 5, fill: fin ? "var(--accent)" : "var(--accent-mid)", stroke: "var(--surface)", "stroke-width": 2 }, svg);
      S("text", { x: xs(i), y: ys(v) - 12, "text-anchor": "middle", class: "val", text: f1(v) }, svg);
      LBL[i].forEach((ln, j) => S("text", { x: xs(i), y: h - bot + 22 + j * 14, "text-anchor": "middle", class: fin ? "lbl-strong" : null, text: ln }, svg));
      const hit = S("circle", { class: "hit", cx: xs(i), cy: ys(v), r: 16 }, svg);
      bindTip(hit, () => ({ value: f1(v) + "%", label: STAGES[i], rows: BENCH.map((b, k) => [b, f1(METHODS[12 + i].v[k])]) }));
    });
  });

  /* ================================================================ per-type dumbbells (mini + full) */
  function typeDumbbell(c, w, full) {
    const rowH = full ? 46 : 40, top = 20, labelW = w < 520 ? 92 : 118, padR = 58;
    const h = top + TYPES.length * rowH + 8;
    const lo = full ? 35 : 40, hi = 80;
    const svg = svgRoot(c, w, h, t("Accuracy by question type", "各题型准确率"));
    const xs = (v) => labelW + ((v - lo) / (hi - lo)) * (w - labelW - padR);
    const grid = S("g", { class: "grid" }, svg);
    for (let tk = lo + (full ? 5 : 0); tk <= hi; tk += 10) {
      S("line", { x1: xs(tk), x2: xs(tk), y1: top - 4, y2: h - 6 }, grid);
      S("text", { x: xs(tk), y: top - 8, "text-anchor": "middle", text: String(tk) }, svg);
    }
    TYPES.forEach((ty, i) => {
      const y = top + i * rowH + rowH / 2;
      const [tf, sft, st, gy] = ty.acc;
      S("rect", { x: 0, y: y - 5, width: 10, height: 10, rx: 3, fill: ty.c }, svg);
      S("text", { x: 16, y: y + 4, class: "lbl-strong", text: ty.n }, svg);
      S("line", { x1: xs(full ? tf : st), x2: xs(gy), y1: y, y2: y, stroke: "var(--line-2)", "stroke-width": 2, "stroke-linecap": "round" }, svg);
      const pts = full ? [[tf, "var(--ink-3)", 4, 0], [sft, "var(--line-2)", 4, 1], [st, "var(--neutral-bar)", 5.5, 2], [gy, "var(--accent)", 6.5, 3]] : [[st, "var(--neutral-bar)", 5.5, 2], [gy, "var(--accent)", 6.5, 3]];
      pts.forEach(([v, col, r, si]) => {
        S("circle", { cx: xs(v), cy: y, r, fill: col, stroke: "var(--surface)", "stroke-width": 2 }, svg);
        const hit = S("circle", { class: "hit", cx: xs(v), cy: y, r: 12 }, svg);
        bindTip(hit, () => ({ value: f1(v) + "%", label: `${ty.n} · ${STAGES[si]}`, note: t(`Source-pool share ${ty.share}%`, `源问题池占比 ${ty.share}%`) }));
      });
      if (full) {
        const tight = xs(gy) - xs(st) < 34; // keep the two value labels apart
        S("text", { x: xs(st), y: tight ? y + 20 : y - 11, "text-anchor": "middle", text: f1(st), "font-size": "11px" }, svg);
      }
      S("text", { x: xs(gy), y: y - 11, "text-anchor": "middle", class: "val", text: f1(gy) }, svg);
      const dlt = gy - st;
      S("text", { x: w - 4, y: y + 4, "text-anchor": "end", text: "+" + f1(dlt), fill: "var(--good)", "font-weight": dlt > 5 ? 750 : 550 }, svg);
    });
  }
  chart("typeMini", (c, w) => typeDumbbell(c, w, false));
  chart("typeChart", (c, w) => typeDumbbell(c, w, true));

  /* ================================================================ long-tail: pool share + SFT acc */
  function segbar(container, parts, aria) {
    if (!container) return;
    const total = parts.reduce((a, p) => a + p.v, 0);
    const bar = H("div", { class: "segbar", role: "img", "aria-label": aria }, container);
    parts.forEach((p) => {
      const pct = (p.v / total) * 100;
      const d = H("div", { class: p.dark ? "dark-ink" : "", style: `flex:${p.v} 1 0;background:${p.c}` }, bar);
      if (pct >= (p.minPct || 7)) d.textContent = p.inside != null ? p.inside : Math.round(pct) + "%";
      bindTip(d, () => ({ value: p.tipv || Math.round(pct) + "%", label: p.n, note: p.note }));
    });
    const lg = H("div", { class: "segbar-legend" }, container);
    parts.forEach((p) => { const s = H("span", null, lg); H("i", { class: "swatch", style: `--c:${p.c}` }, s); s.append(p.n + (p.legend ? ` · ${p.legend}` : "")); });
  }
  segbar($("#poolBar"), [
    { n: "Text-heavy", v: 58, c: "var(--m-text)", note: t("speech, narration, on-screen text cues", "语音、旁白、屏幕文字等线索") },
    { n: "Visual-heavy", v: 17, c: "var(--m-visual)", note: t("default when no other cue fires", "其他规则都不命中时的默认类") },
    { n: "Graph-heavy", v: 15, c: "var(--m-graph)", note: t("why / purpose / relationship / summary", "why / purpose / relationship / summary 等因果、关系、总结类线索") },
    { n: "Time-range", v: 10, c: "var(--m-time)", dark: true, note: t("timestamps and event-order words", "时间戳与事件顺序词") },
  ], t("Source pool share by question type", "源问题池中各题型占比"));

  chart("sftTypeChart", (c, w) => {
    const order = TYPES.slice().sort((a, b) => b.acc[1] - a.acc[1]);
    const rowH = 32, top = 22, labelW = 104, padR = 44, h = top + order.length * rowH;
    const svg = svgRoot(c, w, h, t("SFT accuracy by question type", "各题型的 SFT 准确率"));
    const xs = (v) => labelW + (v / 80) * (w - labelW - padR);
    const grid = S("g", { class: "grid" }, svg);
    [0, 20, 40, 60, 80].forEach((tk) => { S("line", { x1: xs(tk), x2: xs(tk), y1: top - 4, y2: h - 4 }, grid); S("text", { x: xs(tk), y: top - 9, "text-anchor": "middle", text: String(tk) }, svg); });
    order.forEach((ty, i) => {
      const y = top + i * rowH + 6;
      S("text", { x: labelW - 10, y: y + 13, "text-anchor": "end", class: "lbl-strong", text: ty.n }, svg);
      S("path", { d: hbar(xs(0), xs(ty.acc[1]), y, 18), fill: ty.c, class: "mark" }, svg);
      S("text", { x: xs(ty.acc[1]) + 6, y: y + 13, class: "val", text: f1(ty.acc[1]) }, svg);
      const hit = S("rect", { class: "hit", x: 0, y: y - 6, width: w, height: rowH }, svg);
      bindTip(hit, () => ({ value: f1(ty.acc[1]) + "%", label: t(`${ty.n} after SFT`, `${ty.n}（SFT 后）`), rows: [[t("Pool share", "问题池占比"), ty.share + "%"], [t("Training-free", "免训练"), f1(ty.acc[0])]] }));
    });
  });

  /* ================================================================ 03 · VideoAgent explorer */
  // Scene captions play the role of memory captions (model output), so they stay in English.
  const SCENES = {
    A: { g: "linear-gradient(160deg,#d6cebf,#8a8173)", cap: "The chef enters the kitchen and ties an apron." },
    B: { g: "linear-gradient(160deg,#bccaa2,#677752)", cap: "The chef chops onions and peppers on a cutting board." },
    C: { g: "linear-gradient(160deg,#a8c0df,#46699a)", cap: "The chef whisks eggs in a blue bowl." },
    D: { g: "linear-gradient(160deg,#e6bb8e,#9a6638)", cap: "Vegetables and eggs are fried in a pan at the stove." },
    E: { g: "linear-gradient(160deg,#ece0cb,#a69271)", cap: "The chef plates the dish and adds garnish." },
    F: { g: "linear-gradient(160deg,#aed0d5,#4f7f89)", cap: "The chef rinses the blue bowl at the sink." },
    G: { g: "linear-gradient(160deg,#dcc6aa,#7a6045)", cap: "A server carries the plated meal out of the kitchen." },
  };
  const SEG = "AABBBBCCCDDDDEEEEEFFFGGG".split(""); // 24 × 30 s
  const ts = (sec) => `${String(Math.floor(sec / 60)).padStart(2, "0")}:${String(sec % 60).padStart(2, "0")}`;
  const segTs = (i) => `${ts(i * 30)}–${ts(i * 30 + 30)}`;

  (function () {
    const m = $("#memFilm");
    if (!m) return;
    "AABCCDDEEFFG".split("").forEach((s) => H("div", { class: "frame", style: `--g:${SCENES[s].g}` }, m));
  })();

  (function explorer() {
    if (!$("#exFilm")) return;
    const EX = [
      { a: "text", q: "chef using the blue bowl before the meal is served", hits: [6, 7, 8, 21, 22, 23],
        think: "The question ties an object (the blue bowl) to an event order (before serving). Start with captions and speech to find where both are mentioned.",
        ev: { t: "text", items: [[6, "The chef whisks eggs in a blue bowl."], [21, "A server carries the plated meal out of the kitchen."]] },
        res: t("Captions mention the bowl at 03:00 and the serving at 10:30, but say nothing about the bowl in between.", "caption 提到了 03:00 的碗和 10:30 的上菜，但没有提到这之间碗的去向。") },
      { a: "graph", q: "relations between the chef, the blue bowl and serving the meal", hits: [6, 7, 8, 18, 19, 20, 21, 22, 23],
        think: "Captions place the bowl at 03:00 and serving at 10:30, a long gap. The relation graph can link what the chef does with the bowl later on.",
        ev: { t: "graph", triples: [["chef", "whisks eggs in", "blue bowl", 6], ["chef", "rinses", "blue bowl", 18], ["server", "carries out", "meal", 21]] },
        res: t("A later chef → rinses → blue bowl relation appears near 09:00, linked across non-contiguous segments.", "09:00 附近出现了 chef → rinses → blue bowl 关系，把不相邻的片段联系了起来。") },
      { a: "visual", q: "blue bowl next to the sink", heat: { 18: 0.95, 19: 0.85, 20: 0.7, 6: 0.55, 7: 0.5, 8: 0.45, 13: 0.2, 14: 0.18 },
        think: "The graph suggests a 'rinses' relation near 09:00, but it is derived from captions. Check visual memory for the bowl's appearance at the sink.",
        ev: { t: "visual", top: [[18, 0.95], [19, 0.85], [20, 0.7], [6, 0.55]] },
        res: t("Visual similarity peaks in 09:00–10:30.", "视觉相似度在 09:00–10:30 达到峰值。") },
      { a: "time", q: "09:00-10:30", range: [18, 20],
        think: "Visual memory peaks at 09:00–10:30, right before the 10:30 serving. Re-observe that interval to read the raw frames directly.",
        ev: { t: "frames", seg: "F", ts: ["09:05", "09:28", "09:51", "10:14"] },
        res: t("Fresh frames: the chef rinses the blue bowl at the sink.", "新采样的帧显示：厨师在水槽边冲洗蓝碗。") },
      { a: "answer", q: "The chef rinsed the blue bowl at the sink.",
        think: "The new frames show the chef rinsing the blue bowl at the sink, immediately before the server takes the meal out at 10:30.",
        ev: { t: "answer" } },
    ];
    const film = $("#exFilm"), lanesEl = $("#exLanes"), evEl = $("#exEvidence"), stepsEl = $("#exSteps"), bracket = $("#exRange");
    const frames = SEG.map((s, i) => {
      const f = H("div", { class: "frame", style: `--g:${SCENES[s].g}` }, film);
      bindTip(f, () => ({ value: segTs(i), label: SCENES[s].cap, note: t("schematic caption", "示意 caption") }));
      return f;
    });
    const LANES = [["text", "M_text"], ["graph", "M_graph"], ["visual", "M_visual"], ["time", "video"]];
    const laneCells = {};
    LANES.forEach(([k, nm]) => {
      const l = H("div", { class: "lane", "data-k": k, style: `--c:${MCOL[k]}` }, lanesEl);
      H("div", { class: "ln", text: nm }, l);
      const tr = H("div", { class: "track" }, l);
      laneCells[k] = SEG.map(() => H("i", null, tr));
    });
    const stepBtns = [];
    EX.forEach((st, i) => {
      const b = H("button", { class: "step", type: "button" }, stepsEl);
      const sh = H("div", { class: "sh" }, b);
      sh.append(`T${i}`);
      H("span", { class: `chip ${st.a}`, text: MNAME[st.a] }, sh);
      H("div", { class: "think", text: st.think }, b);
      H("div", { class: "act", text: `<${MNAME[st.a]}>${st.q}</${MNAME[st.a]}>` }, b);
      b.addEventListener("click", () => { stop(); go(i); });
      stepBtns.push(b);
    });
    let cur = -1, timer = 0;
    const PLAY = t("▶ Play", "▶ 播放"), PAUSE = t("❚❚ Pause", "❚❚ 暂停");
    function go(i) {
      cur = i;
      stepBtns.forEach((b, j) => { b.classList.toggle("cur", j === i); b.classList.toggle("done", j < i); });
      frames.forEach((f) => { f.classList.remove("hit", "dim", "inrange"); f.style.removeProperty("--heat"); f.style.removeProperty("--hitc"); });
      bracket.style.opacity = 0;
      if (i < 0) {
        [0, 6, 12, 18].forEach((k) => { frames[k].classList.add("hit"); frames[k].style.setProperty("--hitc", "var(--ink-3)"); });
        frames.forEach((f, k) => { if (![0, 6, 12, 18].includes(k)) f.classList.add("dim"); });
      } else {
        const st = EX[i];
        if (st.hits) frames.forEach((f, k) => { if (st.hits.includes(k)) { f.classList.add("hit"); f.style.setProperty("--hitc", MCOL[st.a]); } else f.classList.add("dim"); });
        if (st.heat) frames.forEach((f, k) => {
          const hv = st.heat[k] || 0;
          f.style.setProperty("--heat", `color-mix(in srgb, var(--m-visual) ${Math.round(hv * 70)}%, transparent)`);
          if (hv >= 0.7) { f.classList.add("hit"); f.style.setProperty("--hitc", MCOL.visual); }
          else if (hv < 0.15) f.classList.add("dim");
        });
        if (st.range) {
          const [a, b] = st.range;
          const cell = (film.clientWidth + 3) / 24;
          bracket.style.left = (a * cell - 3) + "px"; bracket.style.width = ((b - a + 1) * cell + 3) + "px"; bracket.style.opacity = 1;
          frames.forEach((f, k) => { if (k >= a && k <= b) { f.classList.add("inrange", "hit"); f.style.setProperty("--hitc", MCOL.time); } else f.classList.add("dim"); });
        }
        if (st.a === "answer") frames.forEach((f, k) => { if (k >= 18 && k <= 20) { f.classList.add("hit"); f.style.setProperty("--hitc", "var(--good)"); } else if (k < 21) f.classList.add("dim"); });
      }
      LANES.forEach(([k]) => laneCells[k].forEach((c) => { c.classList.remove("on"); c.style.opacity = ""; }));
      $$(".lane", lanesEl).forEach((l) => l.classList.remove("active"));
      for (let j = 0; j <= i; j++) {
        const st = EX[j];
        if (st.a === "answer") continue;
        const op = j === i ? 1 : 0.4;
        const cells = laneCells[st.a];
        if (st.hits) st.hits.forEach((k) => { cells[k].classList.add("on"); cells[k].style.opacity = op; });
        if (st.heat) Object.entries(st.heat).forEach(([k, hv]) => { cells[k].classList.add("on"); cells[k].style.opacity = op * (0.25 + 0.75 * hv); });
        if (st.range) for (let k = st.range[0]; k <= st.range[1]; k++) { cells[k].classList.add("on"); cells[k].style.opacity = op; }
        if (j === i) { const ln = $(`.lane[data-k="${st.a}"]`, lanesEl); if (ln) ln.classList.add("active"); }
      }
      renderEvidence(i);
      $("#exPrev").disabled = i < 0; $("#exNext").disabled = i >= EX.length - 1;
    }
    function renderEvidence(i) {
      evEl.replaceChildren();
      const eh = H("div", { class: "eh" }, evEl);
      if (i < 0) {
        eh.textContent = t("turn 0 context · question + 4 keyframes", "第 0 轮上下文 · 问题 + 4 张关键帧");
        H("p", { class: "small muted", style: "margin:0", text: t(
          "The planner starts from the question and a 4-frame panel (uniform anchors + shot-change cues). The keyframes show a kitchen, but not what happens to the bowl before serving, so it must go looking.",
          "planner 从问题和 4 张关键帧（均匀锚点 + 镜头切换线索）出发。关键帧能看出是在厨房，但看不出上菜前碗发生了什么，所以需要主动检索。") }, evEl);
        return;
      }
      const st = EX[i];
      if (st.ev.t === "answer") {
        eh.textContent = t("<answer> · episode ends", "<answer> · episode 结束");
        const p = H("div", { style: "display:flex;gap:10px;align-items:center;font-weight:650;font-size:16px" }, evEl);
        H("span", { class: "check", style: "margin:0" }, p).append(Object.assign(document.createElement("span"), { className: "ic", textContent: "✓" }));
        p.append(st.q);
        H("p", { class: "small muted mt-8", style: "margin-bottom:0", text: t(
          "4 retrieval turns, one per evidence source. Text and graph narrowed the interval, visual memory localized it, and re-observing the raw interval resolved the detail.",
          "共 4 轮检索，每种证据来源各用一次：文本和图记忆缩小了时间范围，视觉记忆定位到具体区间，重新观看原始片段确认了细节。") }, evEl);
        return;
      }
      eh.append(t("<information> from ", "<information> 来自 "));
      H("span", { class: `chip ${st.a}`, text: MNAME[st.a] }, eh);
      if (st.ev.t === "text") {
        const g = H("div", { class: "ev-cards" }, evEl);
        st.ev.items.forEach(([k, cap]) => { const cd = H("div", { class: "ev-card" }, g); H("div", { class: "ts", text: segTs(k) }, cd); H("div", { text: cap }, cd); });
      } else if (st.ev.t === "graph") {
        const wv = Math.max(300, evEl.clientWidth - 28), hh = 116;
        const svg = S("svg", { viewBox: `0 0 ${wv} ${hh}`, width: "100%", height: hh }, evEl);
        const nodes = { chef: [wv * 0.14, 40], "blue bowl": [wv * 0.5, 40], server: [wv * 0.14, 96], meal: [wv * 0.5, 96] };
        st.ev.triples.forEach(([a, rel, b, k], j) => {
          const [x1, y1] = nodes[a], [x2, y2] = nodes[b];
          const bend = a === "chef" && b === "blue bowl" ? (j === 0 ? -16 : 16) : 0;
          const mx = (x1 + x2) / 2, my = (y1 + y2) / 2 + bend;
          S("path", { d: `M${x1},${y1}Q${mx},${my + bend} ${x2},${y2}`, fill: "none", stroke: "var(--m-graph)", "stroke-width": 1.6 }, svg);
          S("text", { x: mx, y: my + bend * 0.6 + (bend < 0 ? -2 : bend > 0 ? 12 : -5), "text-anchor": "middle", text: `${rel} @${ts(k * 30)}`, "font-size": "11px" }, svg);
        });
        Object.entries(nodes).forEach(([nm, [x, y]]) => {
          S("circle", { cx: x, cy: y, r: 7, fill: "var(--m-graph)", stroke: "var(--surface)", "stroke-width": 2 }, svg);
          S("text", { x: x + (x < wv * 0.3 ? -12 : 12), y: y + 4, "text-anchor": x < wv * 0.3 ? "end" : "start", class: "lbl-strong", text: nm }, svg);
        });
        const lst = H("div", { class: "ev-cards", style: "margin-top:4px" }, evEl);
        const cd = H("div", { class: "ev-card", style: "grid-column:1/-1" }, lst);
        cd.textContent = t("Entities recur across segments 06–08, 18–20 and 21–23, which no single caption chunk connects.",
          "这些实体分别出现在第 06–08、18–20、21–23 段，单个 caption 片段无法把它们联系起来。");
      } else if (st.ev.t === "visual") {
        const g = H("div", { class: "ev-cards" }, evEl);
        st.ev.top.forEach(([k, sim]) => {
          const cd = H("div", { class: "ev-card", style: "display:flex;gap:8px;align-items:center" }, g);
          H("div", { class: "frame", style: `--g:${SCENES[SEG[k]].g};width:52px;flex:none` }, cd);
          const tx = H("div", null, cd); H("div", { class: "ts", text: segTs(k) }, tx); H("div", { text: t(`similarity ${sim.toFixed(2)}`, `相似度 ${sim.toFixed(2)}`) }, tx);
        });
      } else if (st.ev.t === "frames") {
        const g = H("div", { class: "ev-frames" }, evEl);
        st.ev.ts.forEach((x) => { const w = H("div", null, g); H("div", { class: "frame", style: `--g:${SCENES.F.g}` }, w); H("div", { class: "ts tiny mono", style: "margin-top:3px", text: x }, w); });
      }
      if (st.res) H("p", { class: "small muted", style: "margin:10px 0 0", text: "→ " + st.res }, evEl);
    }
    function stop() { clearInterval(timer); timer = 0; $("#exPlay").textContent = PLAY; }
    function play() {
      if (timer) { stop(); return; }
      if (cur >= EX.length - 1) go(-1);
      $("#exPlay").textContent = PAUSE;
      timer = setInterval(() => { if (cur >= EX.length - 1) { stop(); return; } go(cur + 1); }, reduceMotion ? 3200 : 2300);
      go(cur + 1);
    }
    $("#exPlay").addEventListener("click", play);
    $("#exNext").addEventListener("click", () => { stop(); if (cur < EX.length - 1) go(cur + 1); });
    $("#exPrev").addEventListener("click", () => { stop(); if (cur >= 0) go(cur - 1); });
    $("#exReset").addEventListener("click", () => { stop(); go(-1); });
    window.addEventListener("resize", () => { if (cur >= 0 && EX[cur].range) go(cur); });
    go(-1);
  })();

  /* ================================================================ 03 · agent ablation */
  chart("ablAgent", (c, w) => {
    const rows = [
      { n: t("w/o Text memory", "w/o 文本记忆"), k: "text", v: [58.4, 51.2, 54.8] },
      { n: t("Single-shot (no planner)", "无 planner 循环"), k: "answer", v: [58.9, 52.4, 55.7] },
      { n: t("w/o Graph memory", "w/o 图记忆"), k: "graph", v: [60.3, 55.2, 57.8] },
      { n: t("w/o Visual memory", "w/o 视觉记忆"), k: "visual", v: [61.2, 56.8, 59.0] },
    ];
    const full = [62.1, 58.7, 60.4];
    const rowH = 32, top = 22, labelW = w < 520 ? 138 : 190, padR = 56, h = top + rows.length * rowH;
    const svg = svgRoot(c, w, h, t("Accuracy drop when removing a component", "去掉某个组件后的准确率下降"));
    const xs = (v) => labelW + (v / 6) * (w - labelW - padR);
    const grid = S("g", { class: "grid" }, svg);
    [0, 2, 4, 6].forEach((tk) => { S("line", { x1: xs(tk), x2: xs(tk), y1: top - 4, y2: h - 4 }, grid); S("text", { x: xs(tk), y: top - 9, "text-anchor": "middle", text: tk ? `−${tk}` : "0" }, svg); });
    rows.forEach((r, i) => {
      const y = top + i * rowH + 7, drop = full[2] - r.v[2];
      S("text", { x: labelW - 10, y: y + 12, "text-anchor": "end", class: "lbl-strong", text: r.n }, svg);
      S("path", { d: hbar(xs(0), xs(drop), y, 16), fill: MCOL[r.k], class: "mark" }, svg);
      S("text", { x: xs(drop) + 6, y: y + 12, class: "val", text: `−${f1(drop)} pp` }, svg);
      const hit = S("rect", { class: "hit", x: 0, y: y - 7, width: w, height: rowH }, svg);
      bindTip(hit, () => ({ value: t(`${f1(r.v[2])}% avg`, `平均 ${f1(r.v[2])}%`), label: r.n, rows: [["EgoLifeQA", `${f1(r.v[0])} (−${f1(full[0] - r.v[0])})`], ["LVBench", `${f1(r.v[1])} (−${f1(full[1] - r.v[1])})`]], note: t("Full system: 62.1 / 58.7 / 60.4", "完整系统：62.1 / 58.7 / 60.4") }));
    });
  });

  /* ================================================================ 04 · question-type classifier (port of common/question_types.py) */
  (function classifier() {
    if (!$("#clfInput")) return;
    const RULES = [
      { k: "text", n: "text", c: "var(--m-text)", desc: t("speech, narration, on-screen text", "语音、旁白、屏幕文字"),
        re: /\b(?:on[- ]screen text|text on (?:the )?screen|written|reads?|reading|caption(?:s)?|subtitle(?:s)?|dialogue|speech|spoken|speaks?|says?|said|narrat(?:ion|or|es?)|conversation|talk(?:ing)?|word(?:s)?|sign(?:s)?|label(?:s)?)\b/i },
      { k: "graph", n: "graph", c: "var(--m-graph)", desc: t("causal, relational, summarization", "因果、关系、总结"),
        re: /\b(?:why|purpose|reason|cause(?:s|d)?|causal|relationship|relat(?:ion|ed)|best summarizes?|summari[sz](?:e|es|ation)|overall|main (?:idea|message)|how .* (?:affect|influence))\b/i },
      { k: "time", n: "time_range", c: "var(--m-time)", desc: t("timestamps, before / after / next …", "时间戳、before / after / next 等"),
        re: /\b(?:before|after|first scene|last scene|beginning|at the end|earlier|later|next|sequence|chronological|order of|preced(?:e|es|ing)|follow(?:s|ing|ed))\b|\b\d{1,2}:\d{2}(?::\d{2})?\b/i },
      { k: "visual", n: "visual", c: "var(--m-visual)", desc: t("default when nothing else fires", "以上都不命中时的默认类"), re: null },
    ];
    const PRESETS = [
      "What does the narrator say about the recipe before cooking starts?",
      "Why does the person use a spoon after pouring the blended mixture into the glass?",
      "What happens between 22:10 and 22:30?",
      "What object is the child holding at the party?",
      "What did the chef do with the blue bowl just before serving the meal?",
    ];
    const inp = $("#clfInput"), out = $("#clfOut"), rulesEl = $("#clfRules"), pre = $("#clfPresets");
    const ruleEls = RULES.map((r, i) => {
      const d = H("div", { class: "rule", style: `--c:${r.c}` }, rulesEl);
      H("span", { class: "ri", text: String(i + 1) }, d);
      const mid = H("div", null, d);
      H("span", { class: `chip ${r.k}`, text: r.n }, mid);
      H("span", { class: "small muted", style: "margin-left:8px", text: r.desc }, mid);
      const m = H("span", { class: "rm" }, d);
      return { d, m };
    });
    PRESETS.forEach((p) => { const b = H("button", { type: "button", text: p }, pre); b.addEventListener("click", () => { inp.value = p; run(); }); });
    function strip(q) {
      const m = q.match(/<\|im_start\|>\s*user\s*\n([\s\S]*?)(?:<\|im_end\|>|$)/);
      if (m) q = m[1];
      return q.split(/^\s*(?:\([A-D]\)|[A-D][.)])\s+/m)[0];
    }
    function run() {
      const q = strip(inp.value || "");
      let winner = -1, match = null;
      RULES.forEach((r, i) => {
        const e = ruleEls[i];
        e.d.classList.remove("fire", "skip");
        e.m.textContent = "";
        if (winner >= 0) { e.d.classList.add("skip"); return; }
        if (!r.re) { winner = i; e.d.classList.add("fire"); e.m.textContent = t("default", "默认"); return; }
        const mm = q.match(r.re);
        if (mm) { winner = i; match = mm; e.d.classList.add("fire"); e.m.textContent = `“${mm[0]}”`; }
        else e.m.textContent = t("no match", "未命中");
      });
      const r = RULES[winner];
      out.replaceChildren();
      const line = H("div", null, out);
      line.append(t("→ arm type ", "→ 题型 "));
      H("span", { class: `chip ${r.k}`, text: r.n }, line);
      H("span", { class: "small muted", style: "margin-left:8px", text: t(`(arms ${r.n}-raw / ${r.n}-aug)`, `（对应 arm：${r.n}-raw / ${r.n}-aug）`) }, line);
      const echo = H("div", { class: "small muted mt-8", style: `--c:${r.c}` }, out);
      if (match) {
        const at = match.index;
        echo.append(q.slice(0, at));
        H("mark", { class: "hl", text: match[0] }, echo);
        echo.append(q.slice(at + match[0].length));
      } else echo.textContent = q || t("(empty)", "（空）");
    }
    inp.addEventListener("input", run);
    run();
  })();

  /* ================================================================ 04 · trajectory → samples */
  (function exploder() {
    if (!$("#trajTurns")) return;
    const T = [
      { a: "text", q: "spoon usage after pouring …" },
      { a: "graph", q: "purpose of spoon after pouring …" },
      { a: "visual", q: "spoon action after pouring …" },
      { a: "answer", q: "(D) To stir the mixture" },
    ];
    const tt = $("#trajTurns");
    T.forEach((x, i) => {
      const d = H("div", { class: "turn" + (x.a === "answer" ? " ans" : "") }, tt);
      H("div", { class: "tn", text: `T${i}` }, d);
      H("div", { class: "ta" }, d).append(Object.assign(document.createElement("span"), { className: `chip ${x.a}`, textContent: MNAME[x.a] }));
      H("div", { class: "small muted", style: "margin-top:4px", text: x.q }, d);
    });
    const tok = (cls, txt, parent) => H("span", { class: `tok ${cls}`, text: txt }, parent);
    const pr = $("#plannerRows");
    [0, 1, 2].forEach((k) => {
      const row = H("div", { class: "sample-row" }, pr);
      H("span", { class: "tiny mono", style: "width:54px", text: `step ${k}` }, row);
      tok("ctx", "sys", row); tok("img", "4×img", row); tok("ctx", "Q", row);
      for (let j = 0; j < k; j++) { tok("ctx", `T${j}`, row); tok(T[j].a === "visual" ? "img" : "ctx", "info", row); }
      tok("sup", `T${k}: think + <${MNAME[T[k].a]}>`, row);
    });
    const ar = $("#answerRows");
    const row = H("div", { class: "sample-row" }, ar);
    tok("ctx", "sys", row); tok("img", "4×img", row); tok("ctx", "Q", row); tok("ctx", "T0–T2 + info", row); tok("img", "frames", row);
    tok("sup", "think + <answer>D", row);

    const SYS = "### Role\\nYou are the Planner for a VideoAgent system with multimodal search tools. Given a question and accumulated retrieval results, decide the next action. …";
    const Q = "Question:\\nWhy does the person use a spoon after pouring the blended mixture into the glass?\\n(A) To clean the glass (B) To add more ingredients (C) To taste the mixture (D) To stir the mixture";
    const k = (s) => `<span class="k">${s}</span>`;
    const s = (x) => `<span class="s">${x}</span>`;
    const c = (x) => `<span class="c">${x}</span>`;
    const tg = (cls, name, body) => `<span class="${cls}">&lt;${name}&gt;</span>${body}<span class="${cls}">&lt;/${name}&gt;</span>`;
    const FMT = {
      planner:
`[
  {
    ${k('"id"')}: ${s('"&lt;trace_id&gt;_step_1"')},
    ${k('"messages"')}: [
      { ${k('"role"')}: ${s('"system"')}, ${k('"content"')}: ${s('"' + SYS + '"')} },
      { ${k('"role"')}: ${s('"user"')},
        ${k('"content"')}: ${s('"&lt;image&gt;&lt;image&gt;&lt;image&gt;&lt;image&gt;' + Q + '\\n')}
          ${tg("tg-th", "think", s("The sequence of frames shows the preparation of a beverage … I will search the textual store …"))}${tg("tg-t", "search_text", s("spoon usage after pouring blended mixture into glass"))}${s('\\n')}
          ${tg("tg-th", "information", s("\\n-----Retrieved Knowledge From Videos-----\\n … caption / ASR chunks … \\n"))}${s('"')} },
      { ${k('"role"')}: ${s('"assistant"')},  ${c(t("// ← supervised", "// ← 监督目标"))}
        ${k('"content"')}: ${s('"')}${tg("tg-th", "think", s("The captions describe the process of preparing a frozen beverage but do not explicitly state the spoon's purpose. I will probe the relational store …"))}${tg("tg-g", "search_graph", s("purpose of spoon after pouring blended mixture into glass"))}${s('"')} }
    ],
    ${k('"images"')}: [${s('"…/keyframe_0.jpg"')}, ${s('"…/keyframe_1.jpg"')}, ${s('"…/keyframe_2.jpg"')}, ${s('"…/keyframe_3.jpg"')}]
  }
]`,
      answer:
`[
  {
    ${k('"id"')}: ${s('"&lt;trace_id&gt;_answer"')},
    ${k('"messages"')}: [
      { ${k('"role"')}: ${s('"system"')}, ${k('"content"')}: ${s('"' + SYS + '"')} },
      { ${k('"role"')}: ${s('"user"')},
        ${k('"content"')}: ${s('"&lt;image&gt;×N' + Q + '\\n')}
          ${s("… T0 search_text, T1 search_graph, T2 search_visual, each followed by")} ${tg("tg-th", "information", s(" … "))}${s('"')} },
      { ${k('"role"')}: ${s('"assistant"')},  ${c(t("// ← supervised: reasoning + option letter only", "// ← 监督目标：只有推理和选项字母"))}
        ${k('"content"')}: ${s('"')}${tg("tg-th", "think", s("The frames show the mixture has a slushie-like consistency … the spoon is used to mix the contents in the glass … this points to (D) stirring rather than tasting."))}${tg("tg-a", "answer", s("D"))}${s('"')} }
    ],
    ${k('"images"')}: [${s('"…/keyframe_0.jpg"')}, ${s('"…"')}, ${s('"…/visual_hit_3.jpg"')}]   ${c(t("// ≤ 24 images", "// 最多 24 张图"))}
  }
]`,
    };
    const code = $("#fmtCode");
    code.innerHTML = FMT.planner;
    bindTabs($("#fmtTabs"), (key) => { code.innerHTML = FMT[key]; });
  })();

  /* ================================================================ 05 · loss mask strip */
  (function maskStrip() {
    if (!$("#maskStrip")) return;
    const SLOTS = [
      { l: t("system: planner rules", "system：planner 规则"), w1: 16, w2: 16 },
      { l: t("4 keyframes", "4 张关键帧"), w1: 12, w2: 12, img: true },
      { l: t("question + options", "问题 + 选项"), w1: 9, w2: 9 },
      { l: t("T0 + captions", "T0 + caption"), w1: 13, w2: 13 },
      { l: t("T1 + relations", "T1 + 关系"), w1: 13, w2: 13 },
      { l: "T2 think + <search_visual>", w1: 14, w2: 12, sup1: true },
      { l: t("returned frames", "返回的帧"), w1: 0, w2: 9, img: true },
      { l: "<think> … <answer>D</answer>", w1: 0, w2: 12, sup2: true },
    ];
    const strip = $("#maskStrip");
    const els = SLOTS.map((x) => H("div", { class: x.img ? "img" : "", text: x.l, title: x.l }, strip));
    const NOTES = {
      1: t("Planner sample for step 2 of the F.2 trace: everything up to and including T1's evidence is context; the loss covers only T2's reasoning and its single retrieval tag. The final answer turn never appears in Stage 1.",
           "F.2 轨迹第 2 步的 Planner 样本：截至 T1 证据的所有内容都是上下文，loss 只覆盖 T2 的推理和那一个检索标签。最终作答轮不会出现在 Stage 1 中。"),
      2: t("Answer sample: the whole evidence trail, including frames returned by search_visual, is context; the loss covers only the final <think> and the option letter. Episodes that hit T_max use the forced-answer system prompt here.",
           "Answer 样本：完整的证据链（包括 search_visual 返回的帧）都是上下文，loss 只覆盖最后的 <think> 和选项字母。触达 T_max 的 episode 在这里使用 forced-answer 的 system prompt。"),
    };
    function set(stage) {
      SLOTS.forEach((x, i) => {
        const w = stage === 1 ? x.w1 : x.w2;
        const el = els[i];
        el.style.flexGrow = String(w);
        el.style.flexBasis = "0";
        el.style.padding = w ? "" : "0";
        el.classList.toggle("sup", stage === 1 ? !!x.sup1 : !!x.sup2);
        el.classList.toggle("img", !!x.img && !(stage === 1 ? x.sup1 : x.sup2));
      });
      $("#maskNote").textContent = NOTES[stage];
    }
    set(1);
    bindTabs($("#maskTabs"), (k) => set(Number(k)));
  })();

  chart("sftGain", (c, w) => {
    const g = BENCH.map((b, i) => ({ n: b, v: METHODS[13].v[i] - METHODS[12].v[i], a: METHODS[12].v[i], b: METHODS[13].v[i] }));
    const rowH = 30, top = 22, labelW = w < 420 ? 108 : 128, padR = 50, h = top + g.length * rowH;
    const svg = svgRoot(c, w, h, t("SFT gain over training-free per benchmark", "各基准上 SFT 相对免训练的提升"));
    const xs = (v) => labelW + (v / 6) * (w - labelW - padR);
    const grid = S("g", { class: "grid" }, svg);
    [0, 2, 4, 6].forEach((tk) => { S("line", { x1: xs(tk), x2: xs(tk), y1: top - 4, y2: h - 4 }, grid); S("text", { x: xs(tk), y: top - 9, "text-anchor": "middle", text: tk ? `+${tk}` : "0" }, svg); });
    g.forEach((r, i) => {
      const y = top + i * rowH + 7;
      S("text", { x: labelW - 10, y: y + 12, "text-anchor": "end", class: "lbl-strong", text: r.n }, svg);
      S("path", { d: hbar(xs(0), xs(r.v), y, 16), fill: "var(--accent-mid)", class: "mark" }, svg);
      S("text", { x: xs(r.v) + 6, y: y + 12, class: "val", text: "+" + f1(r.v) }, svg);
      const hit = S("rect", { class: "hit", x: 0, y: y - 7, width: w, height: rowH }, svg);
      bindTip(hit, () => ({ value: `${f1(r.a)} → ${f1(r.b)}`, label: t(`${r.n}: training-free → + SFT`, `${r.n}：免训练 → + SFT`) }));
    });
  });

  /* ================================================================ 06 · arms grid */
  (function arms() {
    if (!$("#armsGrid")) return;
    const g = $("#armsGrid");
    H("div", { class: "h" }, g);
    H("div", { class: "h", text: t("raw · original seed", "raw · 原始种子问题") }, g);
    H("div", { class: "h", text: t("aug · generated, verified", "aug · 生成并通过验证的变体") }, g);
    const NM = { text: "text", graph: "graph", visual: "visual", time: "time_range" };
    TYPES.forEach((ty) => {
      const rh = H("div", { class: "rh" }, g);
      H("span", { class: `chip ${ty.k}`, text: NM[ty.k] }, rh);
      const c1 = H("div", { class: "cell" }, g);
      H("b", { text: `${NM[ty.k]}-raw` }, c1); c1.append(t(` · ${ty.share}% of pool, SFT ${f1(ty.acc[1])}%`, ` · 占问题池 ${ty.share}%，SFT 准确率 ${f1(ty.acc[1])}%`));
      const c2 = H("div", { class: "cell" }, g);
      H("b", { text: `${NM[ty.k]}-aug` }, c2); c2.append(t(" · same video, one more hop or a finer window", " · 同一视频，多一步推理或更细的时间窗口"));
    });
  })();

  /* ================================================================ 06 · audit */
  chart("auditValid", (c, w) => {
    const rows = [
      { n: t("Original seeds", "原始种子问题"), v: 99.5, lo: 97.2, hi: 99.9, k: "199 / 200", c: "var(--neutral-bar)" },
      { n: t("Accepted variants", "通过验证的变体"), v: 97.0, lo: 93.6, hi: 98.6, k: "194 / 200", c: "var(--accent)" },
    ];
    const rowH = 44, top = 24, labelW = 128, padR = 70, h = top + rows.length * rowH;
    const svg = svgRoot(c, w, h, t("Validity of seeds and generated variants", "种子问题与生成变体的有效率"));
    const xs = (v) => labelW + ((v - 90) / 10) * (w - labelW - padR);
    const grid = S("g", { class: "grid" }, svg);
    [90, 92, 94, 96, 98, 100].forEach((tk) => { S("line", { x1: xs(tk), x2: xs(tk), y1: top - 4, y2: h - 6 }, grid); S("text", { x: xs(tk), y: top - 9, "text-anchor": "middle", text: tk + "%" }, svg); });
    rows.forEach((r, i) => {
      const y = top + i * rowH + rowH / 2 - 2;
      S("text", { x: labelW - 10, y: y + 4, "text-anchor": "end", class: "lbl-strong", text: r.n }, svg);
      S("line", { x1: xs(r.lo), x2: xs(r.hi), y1: y, y2: y, stroke: "var(--ink-3)", "stroke-width": 1.5 }, svg);
      [r.lo, r.hi].forEach((e) => S("line", { x1: xs(e), x2: xs(e), y1: y - 5, y2: y + 5, stroke: "var(--ink-3)", "stroke-width": 1.5 }, svg));
      S("circle", { cx: xs(r.v), cy: y, r: 6, fill: r.c, stroke: "var(--surface)", "stroke-width": 2 }, svg);
      S("text", { x: w - 4, y: y + 4, "text-anchor": "end", class: "val", text: `${f1(r.v)}%` }, svg);
      const hit = S("rect", { class: "hit", x: 0, y: y - rowH / 2, width: w, height: rowH }, svg);
      bindTip(hit, () => ({ value: t(`${f1(r.v)}% valid`, `有效率 ${f1(r.v)}%`), label: `${r.n} · ${r.k}`, note: `Wilson 95% CI ${f1(r.lo)}–${f1(r.hi)}` }));
    });
  });
  segbar($("#auditSeg"), [
    { n: t("Adds evidence", "需要新证据"), legend: t("new moments, relations or details", "新的时刻、关系或细节"), v: 118, c: "var(--accent)", inside: "118", tipv: "118 (61%)", note: t("requires locating information beyond the seed question", "需要定位种子问题之外的信息") },
    { n: t("Changes task", "改变任务"), legend: t("same evidence", "证据不变"), v: 43, c: "var(--accent-mid)", inside: "43", tipv: "43 (22%)", dark: true },
    { n: t("Near-duplicate", "近似重复"), legend: t("reuses seed answer + evidence", "沿用种子问题的答案和证据"), v: 33, c: "var(--neutral-bar)", inside: "33", tipv: "33 (17%)", dark: true },
  ], t("Breakdown of valid generated variants", "有效生成变体的构成"));
  (function auditTable() {
    if (!$("#auditTable")) return;
    const tb = $("#auditTable");
    const head = H("tr", null, tb);
    [t("Type", "题型"), t("Valid / 50", "有效 / 50"), t("Invalid U·A·F", "无效 U·A·F"), t("Adds evid.", "新证据"), t("Dup.", "重复")].forEach((x, i) => H("th", { class: i ? "num" : "", text: x }, head));
    [["text", 49, 0, 0, 1, 24, 9], ["graph", 47, 1, 2, 0, 33, 10], ["visual", 50, 0, 0, 0, 34, 6], ["time_range", 48, 1, 1, 0, 27, 8]].forEach((r) => {
      const tr = H("tr", null, tb);
      const td = H("td", null, tr);
      H("span", { class: `chip ${r[0] === "time_range" ? "time" : r[0]}`, text: r[0] }, td);
      [r[1], `${r[2]}·${r[3]}·${r[4]}`, r[5], r[6]].forEach((v) => H("td", { class: "num", text: String(v) }, tr));
    });
    const cap = H("tr", null, tb);
    H("td", { colspan: 5, class: "tiny", text: t("U unsupported answer · A ambiguous · F malformed. Adds / Dup. counted among valid variants.",
      "U：答案无依据 · A：有歧义 · F：格式错误。新证据 / 重复按有效变体计数。") }, cap);
  })();

  /* ================================================================ 07 · VideoGym loop diagram */
  (function loop() {
    if (!$("#loopSvg")) return;
    const host = $("#loopSvg"), detail = $("#loopDetail");
    const N = [
      { t: t("Task sampling", "任务采样"), s: "(c, m) ~ p(t) · B = 128", x: 170, y: 60,
        h: t("1 · Task sampling", "1 · 任务采样"),
        p: t("Draw B = 128 proposal arms aᵢ = (cᵢ, mᵢ) i.i.d. from the current mixture p(t), then a seed question from bank B_c with replacement. p(t) stays frozen for the whole period.",
             "从当前分布 p(t) 中独立采样 B = 128 个 proposal arm aᵢ = (cᵢ, mᵢ)，再从对应题型的题库 B_c 中有放回地抽取种子问题。整个周期内 p(t) 保持不变。"),
        kv: [["arms", "8 = {text, graph, visual, time} × {raw, aug}"], [t("init", "初始"), t("uniform, p = 1/8", "均匀分布，p = 1/8")], [t("floor", "下限"), "p ≥ γ/K = 0.0125"]] },
      { t: t("Sample instantiation", "样本实例化"), s: t("seed, or TaskGen → Verifier", "种子问题，或 TaskGen → Verifier"), x: 450, y: 60,
        h: t("2 · Sample instantiation", "2 · 样本实例化"),
        p: t("raw arms execute the seed as is. aug arms ask TaskGenerator for a harder variant grounded in the video's captions and entity relations; Verifier accepts it or the seed is used instead. The recorded arm never changes.",
             "raw arm 直接使用种子问题。aug arm 让 TaskGenerator 基于该视频的 caption 和实体关系生成更难的变体，再由 Verifier 判断是否通过，不通过就退回种子问题。记录下来的 arm 始终不变。"),
        kv: [[t("generator", "生成器"), t("GPT-4o, keeps question type", "GPT-4o，保持题型不变")], ["Verifier", t("well-formed · answerable · non-duplicate", "格式正确 · 可回答 · 不重复")], [t("fallback", "回退"), t("rejected → original seed", "被拒绝 → 原始种子问题")]] },
      { t: "Agent rollout", s: t("VideoAgent · G = 8 per task", "VideoAgent · 每题 G = 8 条"), x: 520, y: 225,
        h: "3 · Agent rollout",
        p: t("The policy π_θ (initialized from the Stage-2 SFT checkpoint) runs G = 8 trajectories per task against the cached memory M(V) and the source video, through the same retrieval service used for data collection and evaluation.",
             "策略 π_θ（从 Stage-2 SFT checkpoint 初始化）基于缓存的记忆 M(V) 和原始视频，为每个任务跑 G = 8 条轨迹。所用的检索服务与数据收集、评测完全相同。"),
        kv: [[t("actions", "动作"), "search_text / graph / visual / time_range / answer"], [t("budget", "预算"), t("T_max = 10 turns, 4 frames per turn", "T_max = 10 轮，每轮 4 帧")], [t("guards", "保护"), t("dedup · format retry · forced answer", "去重 · 格式重试 · 强制作答")]] },
      { t: t("Trajectory evaluation", "轨迹评估"), s: "ρ → curriculum · R(τ) → GRPO", x: 310, y: 370,
        h: t("4 · Trajectory evaluation", "4 · 轨迹评估"),
        p: t("Every trajectory yields two signals. Binary correctness ρ (exact option match) goes to the curriculum. The composite reward R(τ), which adds evidence and efficiency terms, goes to GRPO and updates the policy.",
             "每条轨迹产生两个信号：二值正确性 ρ（选项精确匹配）交给 curriculum；在此基础上加入证据项和效率项的复合奖励 R(τ) 交给 GRPO，用来更新策略。"),
        kv: [["ρ", "1[ŷ = y] → EXP3"], ["R(τ)", "ρ(1 + 0.3·b_evid − 0.2·lazy) − 0.3·c_eff → GRPO"]] },
      { t: t("Arm accounting & update", "Arm 统计与更新"), s: t("capped error → EXP3 → p(t+1)", "截断误差 → EXP3 → p(t+1)"), x: 100, y: 225,
        h: t("5 · Arm accounting & update", "5 · Arm 统计与更新"),
        p: t("After BG = 1,024 outcomes, compute each proposal arm's mean correctness, cap its error at δ = 0.8, scale by batch frequency over proposal probability, and apply the multiplicative update. Clear the statistics; the next period samples from p(t+1).",
             "收集满 BG = 1,024 个结果后，计算每个 proposal arm 的平均正确率，把误差截断在 δ = 0.8，乘以批内频率与 proposal 概率之比，再做乘性权重更新。随后清空统计量，下一周期从 p(t+1) 采样。"),
        kv: [[t("cost", "开销"), t("O(K) = O(8) per period", "每周期 O(K) = O(8)")], [t("credit", "归因"), t("proposal arm, fallback included", "记到 proposal arm 上，含回退")]] },
    ];
    const W = 620, Hh = 424, hw = 95, hh = 28, cx = 310, cy = 212;
    const svg = S("svg", { viewBox: `0 0 ${W} ${Hh}`, width: "100%", role: "img", "aria-label": t("VideoGym training loop", "VideoGym 训练循环") }, host);
    const defs = S("defs", null, svg);
    [["arr", "var(--ink-3)"], ["arrOn", "var(--accent)"]].forEach(([id, col]) => {
      const m = S("marker", { id, viewBox: "0 0 10 10", refX: 8, refY: 5, markerWidth: 7, markerHeight: 7, orient: "auto-start-reverse" }, defs);
      S("path", { d: "M0,0L10,5L0,10z", fill: col }, m);
    });
    S("text", { x: cx, y: cy - 4, "text-anchor": "middle", text: "VideoGym", fill: "var(--ink)", "font-size": "26px", "font-weight": 800, "font-style": "italic" }, svg);
    S("text", { x: cx, y: cy + 18, "text-anchor": "middle", text: t("one curriculum period", "一个 curriculum 周期"), fill: "var(--ink-3)", "font-size": "12px" }, svg);
    S("text", { x: cx, y: cy + 34, "text-anchor": "middle", text: t("128 tasks × 8 rollouts", "128 个任务 × 8 条 rollout"), fill: "var(--ink-3)", "font-size": "12px" }, svg);
    function border(a, b) {
      const dx = b.x - a.x, dy = b.y - a.y;
      const k = Math.min(hw / Math.abs(dx || 1e-6), hh / Math.abs(dy || 1e-6));
      return [a.x + dx * Math.min(k, 1) * 1.04, a.y + dy * Math.min(k, 1) * 1.08];
    }
    const LBL = [t("sampled (c, m, V)", "采样 (c, m, V)"), t("instantiated task", "实例化的任务"), t("8 trajectories", "8 条轨迹"), t("answer correctness ρ", "答案正确性 ρ"), t("updated mixture", "更新后的分布")];
    const edges = N.map((a, i) => {
      const b = N[(i + 1) % N.length];
      const [x1, y1] = border(a, b), [x2, y2] = border(b, a);
      const mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
      const ox = mx - cx, oy = my - cy, len = Math.hypot(ox, oy) || 1;
      const qx = mx + (ox / len) * 26, qy = my + (oy / len) * 26;
      const p = S("path", { d: `M${x1},${y1}Q${qx},${qy} ${x2},${y2}`, class: "edge", "marker-end": "url(#arr)" }, svg);
      // labels sit on the inner (centre) side of each arc; the top arc gets its label above, the bottom-left one outside
      const mode = ["top", "in", "in", "out", "in"][i];
      let lx, ly, anchor;
      if (mode === "top") { lx = mx; ly = qy - 18; anchor = "middle"; }
      else if (mode === "out") { lx = mx + (ox / len) * 38; ly = my + (oy / len) * 38; anchor = ox < 0 ? "end" : "start"; }
      else { lx = mx - (ox / len) * 18; ly = my - (oy / len) * 18; anchor = ox < -40 ? "start" : ox > 40 ? "end" : "middle"; }
      S("text", { x: lx, y: ly + 4, "text-anchor": anchor, class: "elab", text: LBL[i] }, svg);
      return p;
    });
    // GRPO side path 4 → 3, outside the 3 → 4 arc
    const grpo = S("path", { d: `M${N[3].x + hw + 2},${N[3].y - 6}Q${596},${396} ${N[2].x + 18},${N[2].y + hh + 4}`, class: "edge", "stroke-dasharray": "5 4", "marker-end": "url(#arr)" }, svg);
    S("text", { x: 530, y: 414, "text-anchor": "middle", class: "elab", text: t("R(τ) → GRPO policy update", "R(τ) → GRPO 策略更新") }, svg);
    const dot = S("circle", { r: 5, class: "flowdot", opacity: 0 }, svg);
    const nodes = N.map((n, i) => {
      const g = S("g", { class: "ln", transform: `translate(${n.x - hw},${n.y - hh})`, tabindex: 0, role: "button", "aria-label": n.h }, svg);
      S("rect", { width: hw * 2, height: hh * 2, rx: 12 }, g);
      S("circle", { cx: 2, cy: 2, r: 11, class: "nb" }, g);
      S("text", { x: 2, y: 6, "text-anchor": "middle", class: "nbt", text: String(i + 1) }, g);
      S("text", { x: hw, y: 23, "text-anchor": "middle", class: "t1", text: n.t }, g);
      S("text", { x: hw, y: 41, "text-anchor": "middle", class: "t2", text: n.s }, g);
      const pick = () => { auto = false; select(i); };
      g.addEventListener("click", pick);
      g.addEventListener("keydown", (e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); pick(); } });
      return g;
    });
    let cur = 0, auto = true, visible = true, phaseStart = 0;
    function select(i) {
      cur = i;
      nodes.forEach((g, j) => g.classList.toggle("on", j === i));
      edges.forEach((e) => { e.classList.remove("on"); e.setAttribute("marker-end", "url(#arr)"); });
      grpo.classList.toggle("on", i === 3); grpo.setAttribute("marker-end", i === 3 ? "url(#arrOn)" : "url(#arr)");
      const n = N[i];
      detail.replaceChildren();
      H("h4", { text: n.h }, detail);
      H("p", { class: "small muted", text: n.p }, detail);
      const dl = H("dl", { class: "kv" }, detail);
      n.kv.forEach(([k, v]) => { H("dt", { text: k }, dl); H("dd", { text: v }, dl); });
      const row = H("div", { class: "ctrl-row mt-16", style: "margin-bottom:0" }, detail);
      const b = H("button", { class: "ctrl", type: "button", text: auto ? t("❚❚ Pause tour", "❚❚ 暂停演示") : t("▶ Resume tour", "▶ 继续演示") }, row);
      b.addEventListener("click", () => { auto = !auto; phaseStart = performance.now(); select(cur); });
      phaseStart = performance.now();
    }
    function tick(now) {
      requestAnimationFrame(tick);
      if (!auto || !visible || reduceMotion) { dot.style.opacity = 0; return; }
      const p = (now - phaseStart) / 2600;
      if (p >= 1) { select((cur + 1) % N.length); return; }
      const e = edges[cur];
      if (p > 0.45) {
        const L = e.getTotalLength(), pt = e.getPointAtLength(L * ease((p - 0.45) / 0.55));
        dot.setAttribute("cx", pt.x); dot.setAttribute("cy", pt.y); dot.style.opacity = 1;
        e.classList.add("on"); e.setAttribute("marker-end", "url(#arrOn)");
      } else dot.style.opacity = 0;
    }
    if ("IntersectionObserver" in window) new IntersectionObserver((en) => { visible = en[0].isIntersecting; }).observe(host);
    select(0);
    requestAnimationFrame(tick);
  })();

  /* ================================================================ 07 · EXP3 simulator (same update as exp3_sampler.py) */
  (function exp3Sim() {
    if (!$("#simPlay")) return;
    const ARMS = ["text-aug", "text-raw", "visual-aug", "visual-raw", "graph-aug", "graph-raw", "time_range-aug", "time_range-raw"];
    const TY = ["text", "visual", "graph", "time_range"];
    const TC = { text: "var(--m-text)", visual: "var(--m-visual)", graph: "var(--m-graph)", time_range: "var(--m-time)" };
    const TN = { text: "Text", visual: "Visual", graph: "Graph", time_range: "Time-range" };
    const CAP = 0.8, K = 8, B = 128, G = 8;
    const PRESETS = { sft: { text: 0.70, visual: 0.47, graph: 0.44, time_range: 0.56, pen: 0.10 }, flat: { text: 0.6, visual: 0.6, graph: 0.6, time_range: 0.6, pen: 0 } };
    const RUN = t("▶ Run", "▶ 运行"), PAUSE = t("❚❚ Pause", "❚❚ 暂停");
    let st, timer = 0;
    let seed = 7;
    const rand = () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let x = Math.imul(seed ^ (seed >>> 15), 1 | seed); x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x; return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
    const probs = (w) => { const g = st ? st.gamma : 0.1; const m = Math.max(...w); const s = w.map((x) => x / m); const sum = s.reduce((a, b) => a + b, 0); return s.map((x) => (1 - g) * x / sum + g / K); };
    const typeOf = (i) => ARMS[i].replace(/-(aug|raw)$/, "");
    function reset(presetKey) {
      seed = 7;
      const p = PRESETS[presetKey || "sft"];
      st = { w: Array(8).fill(1), t: 0, acc: { ...p }, pen: p.pen, gamma: st ? st.gamma : 0.1, gain: Array(8).fill(0), hist: [typeShare(Array(8).fill(1 / 8))], last: null, learn: $("#simLearn").checked };
      sliders();
      draw();
    }
    function armAcc(i) { return clamp(st.acc[typeOf(i)] - (ARMS[i].endsWith("aug") ? st.pen : 0) + st.gain[i], 0.02, 0.98); }
    function typeShare(p) { return TY.map((x) => p[ARMS.indexOf(x + "-aug")] + p[ARMS.indexOf(x + "-raw")]); }
    function period() {
      const p = probs(st.w);
      const draws = Array(8).fill(0);
      for (let i = 0; i < B; i++) { let r = rand(), z = 0; while (z < 7 && r >= p[z]) { r -= p[z]; z++; } draws[z]++; }
      const inc = Array(8).fill(0), mu = Array(8).fill(null);
      for (let z = 0; z < 8; z++) {
        if (!draws[z]) continue;
        const N = draws[z] * G, a = armAcc(z);
        let corr = 0; for (let j = 0; j < N; j++) if (rand() < a) corr++;
        mu[z] = corr / N;
        const eps = Math.min(1 - mu[z], CAP);
        inc[z] = st.gamma * (N * eps / (B * G * p[z])) / K;
        if (st.learn) st.gain[z] += 0.5 * (N / (B * G)) * (0.85 - a);
      }
      const mx = Math.max(...st.w); if (mx > 1e200) st.w = st.w.map((x) => x / mx);
      st.w = st.w.map((x, z) => x * Math.exp(inc[z]));
      st.t++;
      st.last = { draws, mu };
      st.hist.push(typeShare(probs(st.w)));
    }
    function sliders() {
      const host = $("#simSliders"); host.replaceChildren();
      const mk = (label, key, min, max, stepv, get, set) => {
        const d = H("div", { class: "slider" }, host);
        const l = H("label", null, d); l.append(label); const b = H("b", { text: get().toFixed(2) }, l);
        const r = H("input", { type: "range", id: `sim-${key}`, min, max, step: stepv, value: get(), "aria-label": label }, d);
        r.addEventListener("input", () => { set(Number(r.value)); b.textContent = Number(r.value).toFixed(2); draw(); });
      };
      TY.forEach((x) => mk(t(`${TN[x]} accuracy (raw)`, `${TN[x]} 准确率（raw）`), x, 0.05, 0.95, 0.01, () => st.acc[x], (v) => (st.acc[x] = v)));
      mk(t("aug penalty (harder variants)", "aug 难度惩罚（变体更难）"), "pen", 0, 0.3, 0.01, () => st.pen, (v) => (st.pen = v));
      mk(t("γ, exploration and step size (paper: 0.10)", "γ，探索率兼步长（论文取 0.10）"), "gamma", 0.05, 0.5, 0.01, () => st.gamma, (v) => (st.gamma = v));
    }
    const bars = chart("simBars", (c, w) => {
      if (!st) return;
      const p = probs(st.w);
      const rowH = 24, top = 18, labelW = 104, padR = 44, h = top + 8 * rowH + 4;
      const svg = svgRoot(c, w, h, t("Arm probabilities", "各 arm 的概率"));
      const hi = Math.max(0.25, Math.max(...p) * 1.1);
      const xs = (v) => labelW + (v / hi) * (w - labelW - padR);
      const grid = S("g", { class: "grid" }, svg);
      [0, 0.1, 0.2].forEach((tk) => { S("line", { x1: xs(tk), x2: xs(tk), y1: top - 4, y2: h - 2 }, grid); S("text", { x: xs(tk), y: top - 7, "text-anchor": "middle", text: tk.toFixed(1) }, svg); });
      ARMS.forEach((a, i) => {
        const y = top + i * rowH + 4, ty = typeOf(i), aug = a.endsWith("aug");
        S("text", { x: labelW - 8, y: y + 12, "text-anchor": "end", class: aug ? "lbl-strong" : null, text: a.replace("time_range", "time"), "font-size": "11.5px" }, svg);
        S("path", { d: hbar(xs(0), xs(p[i]), y, 15), fill: TC[ty], opacity: aug ? 1 : 0.5, class: "mark" }, svg);
        S("text", { x: xs(p[i]) + 5, y: y + 12, class: "val", text: p[i].toFixed(3), "font-size": "11px" }, svg);
        const hit = S("rect", { class: "hit", x: 0, y: y - 4, width: w, height: rowH }, svg);
        bindTip(hit, () => ({ value: p[i].toFixed(3), label: a, rows: [[t("simulated accuracy", "模拟准确率"), armAcc(i).toFixed(2)], [t("weight", "权重"), st.w[i].toFixed(3)], ...(st.last && st.last.mu[i] != null ? [[t("last period μ", "上一周期 μ"), st.last.mu[i].toFixed(2)], [t("last period draws", "上一周期抽中次数"), String(st.last.draws[i])]] : [])] }));
      });
      S("line", { x1: xs(0.125), x2: xs(0.125), y1: top - 2, y2: h - 2, stroke: "var(--ink)", "stroke-width": 1.2 }, svg);
    });
    const lines = chart("simLines", (c, w) => {
      if (!st) return;
      const h = 218, padL = 42, padR = 12, top = 14, bot = 26;
      const svg = svgRoot(c, w, h, t("Rollout share per question type over periods", "各题型 rollout 占比随周期变化"));
      const n = Math.max(60, st.t);
      const xs = (i) => padL + (i / n) * (w - padL - padR);
      // auto-zoom around the uniform share 0.25 so small, faithful moves stay visible
      const all = st.hist.flat();
      const dev = Math.max(0.02, ...all.map((v) => Math.abs(v - 0.25))) * 1.15;
      const lo = 0.25 - dev, hi = 0.25 + dev;
      const ys = (v) => top + (1 - (v - lo) / (hi - lo)) * (h - top - bot);
      const grid = S("g", { class: "grid" }, svg);
      [lo, 0.25, hi].forEach((tk) => { S("line", { x1: padL, x2: w - padR, y1: ys(tk), y2: ys(tk) }, grid); S("text", { x: padL - 6, y: ys(tk) + 4, "text-anchor": "end", text: tk.toFixed(3) }, svg); });
      [0, Math.round(n / 2), n].forEach((tk) => S("text", { x: xs(tk), y: h - 8, "text-anchor": "middle", text: String(tk) }, svg));
      TY.forEach((x, k) => {
        let d = "";
        st.hist.forEach((hv, i) => { d += (i ? "L" : "M") + xs(i).toFixed(1) + "," + ys(hv[k]).toFixed(1); });
        S("path", { d, fill: "none", stroke: TC[x], "stroke-width": 2, "stroke-linejoin": "round", "stroke-linecap": "round" }, svg);
        const last = st.hist[st.hist.length - 1][k];
        S("circle", { cx: xs(st.hist.length - 1), cy: ys(last), r: 4, fill: TC[x], stroke: "var(--surface)", "stroke-width": 2 }, svg);
      });
      const lg = H("div", { class: "legend", style: "margin:4px 0 0" }, c);
      TY.forEach((x, k) => { const s = H("span", null, lg); H("i", { class: "swatch", style: `--c:${TC[x]}` }, s); s.append(`${TN[x]} ${(st.hist[st.hist.length - 1][k] * 100).toFixed(1)}%`); });
    });
    function draw() {
      if (bars) bars.redraw();
      if (lines) lines.redraw();
      const p = probs(st.w);
      const hi = p.indexOf(Math.max(...p)), lo = p.indexOf(Math.min(...p));
      const r = $("#simReadout"); r.replaceChildren();
      const item = (k, v) => { const s = H("span", null, r); s.append(k + " "); H("b", { text: v }, s); };
      item(t("period", "周期"), String(st.t));
      item(t("rollouts", "rollout 数"), (st.t * B * G).toLocaleString("en-US"));
      item(t("max", "最高"), `${ARMS[hi]} ${p[hi].toFixed(3)}`);
      item(t("min", "最低"), `${ARMS[lo]} ${p[lo].toFixed(3)}`);
    }
    function stop() { clearInterval(timer); timer = 0; $("#simPlay").textContent = RUN; }
    $("#simPlay").addEventListener("click", () => {
      if (timer) { stop(); return; }
      $("#simPlay").textContent = PAUSE;
      timer = setInterval(() => { for (let k = 0; k < 2; k++) period(); draw(); if (st.t >= 200) stop(); }, 100);
    });
    $("#simStep").addEventListener("click", () => { period(); draw(); });
    $("#simReset").addEventListener("click", () => { stop(); const sel = $('#simPreset button[aria-selected="true"]'); reset(sel ? sel.dataset.k : "sft"); });
    $("#simLearn").addEventListener("change", (e) => { st.learn = e.target.checked; });
    bindTabs($("#simPreset"), (k) => { stop(); reset(k); });
    reset("sft");
  })();

  /* ================================================================ 07 · composite reward calculator */
  const LAM_E = 0.3, LAM_EFF = 0.3, LAM_LAZY = 0.2, TMAX = 10, RETRY_MAX = TMAX * 3;
  function reward(x) {
    const S_ = x.forced ? TMAX : x.S;
    const turnsUsed = Math.max(S_ + 1, 1);
    const turnRatio = Math.min(turnsUsed / TMAX, 1);
    const blocked = Math.min(x.blocked / TMAX, 1);
    const retry = Math.min(x.retry / RETRY_MAX, 1);
    const cEff = 0.2 * turnRatio + 0.4 * (x.forced ? 1 : 0) + 0.2 * blocked + 0.2 * retry;
    const b = S_ > 0 ? Math.min(x.hits, S_) / S_ : 0;
    const rho = x.correct ? 1 : 0;
    const evid = rho * LAM_E * b, lazy = rho * LAM_LAZY * (S_ === 0 ? 1 : 0), eff = LAM_EFF * cEff;
    return { rho, evid, lazy, eff, R: rho + evid - lazy - eff, b, cEff, S: S_, turnRatio };
  }
  (function rewardCalc() {
    if (!$("#rwFields")) return;
    const PRE = [
      { n: t("Grounded & efficient", "有据且高效"), x: { correct: true, S: 2, hits: 2, forced: false, blocked: 0, retry: 0 } },
      { n: t("Lazy guess", "不检索直接猜"), x: { correct: true, S: 0, hits: 0, forced: false, blocked: 0, retry: 0 } },
      { n: t("Wandering", "检索低效"), x: { correct: true, S: 6, hits: 1, forced: false, blocked: 2, retry: 2 } },
      { n: t("Forced at T_max", "触达 T_max 被强制作答"), x: { correct: true, S: 10, hits: 3, forced: true, blocked: 0, retry: 0 } },
      { n: t("Wrong answer", "答错"), x: { correct: false, S: 3, hits: 0, forced: false, blocked: 0, retry: 0 } },
    ];
    let x = { ...PRE[0].x };
    const fields = $("#rwFields"), pres = $("#rwPresets");
    const pbtns = PRE.map((p, i) => {
      const b = H("button", { type: "button", text: p.n, class: i === 0 ? "on" : "" }, pres);
      b.addEventListener("click", () => { x = { ...p.x }; pbtns.forEach((q) => q.classList.toggle("on", q === b)); build(); });
      return b;
    });
    function build() {
      fields.replaceChildren();
      const chk = (label, key) => {
        const d = H("div", { class: "fld" }, fields);
        const l = H("label", { class: "toggle", style: "justify-content:flex-start" }, d);
        const i = H("input", { type: "checkbox", id: `rw-${key}` }, l); i.checked = !!x[key]; l.append(label);
        i.addEventListener("change", () => { x[key] = i.checked; clearPre(); build(); });
      };
      const ctl = {};
      const rng = (label, key, min, max) => {
        const d = H("div", { class: "fld" }, fields);
        const l = H("label", null, d); l.append(label); const b = H("b", { text: String(x[key]) }, l);
        const r = H("input", { type: "range", id: `rw-${key}`, min, max, step: 1, value: x[key], "aria-label": label }, d);
        ctl[key] = { r, b };
        r.addEventListener("input", () => {
          x[key] = Number(r.value); b.textContent = String(x[key]);
          if (key === "S" && ctl.hits) { // keep hits ≤ retrieval turns without rebuilding (keeps the drag alive)
            ctl.hits.r.max = String(x.S);
            if (x.hits > x.S) { x.hits = x.S; ctl.hits.r.value = String(x.S); ctl.hits.b.textContent = String(x.S); }
          }
          clearPre(); update();
        });
      };
      chk(t(" correct answer (ρ = 1)", " 答对（ρ = 1）"), "correct");
      chk(t(" forced at T_max", " 触达 T_max 被强制作答"), "forced");
      if (!x.forced) rng(t("retrieval turns T_search", "检索轮数 T_search"), "S", 0, 9);
      else { const d = H("div", { class: "fld" }, fields); H("label", { html: t("retrieval turns <b>10 (cap)</b>", "检索轮数 <b>10（上限）</b>") }, d); }
      rng(t("turns whose evidence matches", "证据命中正确选项的轮数"), "hits", 0, x.forced ? 10 : x.S);
      rng(t("blocked actions", "被拦截的动作"), "blocked", 0, 5);
      rng(t("format retries", "格式重试次数"), "retry", 0, 10);
      update();
    }
    function clearPre() { pbtns.forEach((q) => q.classList.remove("on")); }
    const wf = chart("rwWaterfall", (c, w) => {
      const r = reward(x);
      const steps = [
        { n: t("correctness ρ", "正确性 ρ"), d: r.rho, c: "var(--neutral-bar)" },
        { n: t(`+ evidence  λe·b (b=${r.b.toFixed(2)})`, `+ 证据项 λe·b（b=${r.b.toFixed(2)}）`), d: r.evid, c: "var(--accent)" },
        { n: t("− lazy shortcut", "− 不检索惩罚"), d: -r.lazy, c: "var(--bad)" },
        { n: t(`− efficiency  λeff·c (c=${r.cEff.toFixed(2)})`, `− 效率代价 λeff·c（c=${r.cEff.toFixed(2)}）`), d: -r.eff, c: "var(--bad)" },
      ];
      const rowH = 30, top = 20, labelW = w < 460 ? 150 : 210, padR = 52, h = top + (steps.length + 1) * rowH + 4;
      const svg = svgRoot(c, w, h, t("Composite reward breakdown", "复合奖励分解"));
      const lo = -0.4, hi = 1.4;
      const xs = (v) => labelW + ((v - lo) / (hi - lo)) * (w - labelW - padR);
      const grid = S("g", { class: "grid" }, svg);
      [-0.4, 0, 0.4, 0.8, 1.2].forEach((tk) => { S("line", { x1: xs(tk), x2: xs(tk), y1: top - 4, y2: h - 4 }, grid); S("text", { x: xs(tk), y: top - 8, "text-anchor": "middle", text: tk.toFixed(1) }, svg); });
      S("line", { x1: xs(0), x2: xs(0), y1: top - 4, y2: h - 4, stroke: "var(--axis)" }, svg);
      let acc = 0;
      steps.forEach((s, i) => {
        const y = top + i * rowH + 7;
        const a = acc, b = acc + s.d; acc = b;
        S("text", { x: labelW - 10, y: y + 12, "text-anchor": "end", text: s.n, "font-size": "11.5px" }, svg);
        const x0 = xs(Math.min(a, b)), x1 = xs(Math.max(a, b));
        if (Math.abs(s.d) > 1e-6) S("rect", { x: x0, y, width: Math.max(1, x1 - x0), height: 16, rx: 3, fill: s.c }, svg);
        else S("line", { x1: xs(a), x2: xs(a), y1: y, y2: y + 16, stroke: "var(--line-2)", "stroke-width": 2 }, svg);
        const lbl = Math.abs(s.d) < 1e-9 ? "0" : (s.d > 0 ? (i ? "+" : "") : "−") + Math.abs(s.d).toFixed(3);
        S("text", { x: Math.max(x1, xs(a)) + 6, y: y + 12, class: "val", text: lbl, "font-size": "11.5px" }, svg);
      });
      const y = top + steps.length * rowH + 7;
      S("text", { x: labelW - 10, y: y + 12, "text-anchor": "end", class: "lbl-strong", text: "R(τ)" }, svg);
      S("path", { d: r.R >= 0 ? hbar(xs(0), xs(r.R), y, 16) : hbar(xs(0), xs(0) + 0.5, y, 16), fill: "var(--accent)" }, svg);
      if (r.R < 0) S("rect", { x: xs(r.R), y, width: xs(0) - xs(r.R), height: 16, rx: 3, fill: "var(--bad)" }, svg);
      S("text", { x: Math.max(xs(r.R), xs(0)) + 6, y: y + 12, class: "val", text: r.R.toFixed(3) }, svg);
    });
    function update() { $("#rwValue").textContent = reward(x).R.toFixed(3); if (wf) wf.redraw(); }
    build();
  })();

  /* ================================================================ 07 · GRPO group demo */
  (function grpo() {
    if (!$("#grpoChart")) return;
    const GROUP = [
      { d: t("2 searches, both on-target", "2 次检索，都命中"), x: { correct: true, S: 2, hits: 2, forced: false, blocked: 0, retry: 0 } },
      { d: t("3 searches, 2 on-target", "3 次检索，2 次命中"), x: { correct: true, S: 3, hits: 2, forced: false, blocked: 0, retry: 0 } },
      { d: t("1 search, on-target", "1 次检索，命中"), x: { correct: true, S: 1, hits: 1, forced: false, blocked: 0, retry: 0 } },
      { d: t("no retrieval (lazy guess)", "不检索直接作答"), x: { correct: true, S: 0, hits: 0, forced: false, blocked: 0, retry: 0 } },
      { d: t("5 searches, 1 on-target", "5 次检索，1 次命中"), x: { correct: true, S: 5, hits: 1, forced: false, blocked: 0, retry: 0 } },
      { d: t("hit T_max, forced answer", "触达 T_max，强制作答"), x: { correct: true, S: 10, hits: 3, forced: true, blocked: 0, retry: 0 } },
      { d: t("4 searches, 1 blocked repeat", "4 次检索，1 次重复被拦截"), x: { correct: true, S: 4, hits: 4, forced: false, blocked: 1, retry: 0 } },
      { d: t("2 searches, none on-target, 3 retries", "2 次检索，均未命中，3 次格式重试"), x: { correct: true, S: 2, hits: 0, forced: false, blocked: 0, retry: 3 } },
    ];
    let mode = "comp";
    const entry = chart("grpoChart", (c, w) => {
      const R = GROUP.map((g) => (mode === "bin" ? 1 : reward(g.x).R));
      const mean = R.reduce((a, b) => a + b, 0) / R.length;
      const sd = Math.sqrt(R.reduce((a, b) => a + (b - mean) ** 2, 0) / R.length);
      const A = R.map((r) => (sd > 1e-9 ? (r - mean) / (sd + 1e-6) : 0));
      const h = 210, padL = 34, padR = 10, top = 16, bot = 34;
      const svg = svgRoot(c, w, h, t("GRPO advantages within one group", "同一组内的 GRPO advantage"));
      const ys = (v) => top + ((2 - v) / 4) * (h - top - bot);
      const grid = S("g", { class: "grid" }, svg);
      [-2, -1, 0, 1, 2].forEach((tk) => { S("line", { x1: padL, x2: w - padR, y1: ys(tk), y2: ys(tk) }, grid); S("text", { x: padL - 6, y: ys(tk) + 4, "text-anchor": "end", text: String(tk) }, svg); });
      S("line", { x1: padL, x2: w - padR, y1: ys(0), y2: ys(0), stroke: "var(--axis)" }, svg);
      const slot = (w - padL - padR) / 8, bw = Math.min(24, slot * 0.5);
      A.forEach((a, i) => {
        const x = padL + slot * i + (slot - bw) / 2;
        S("path", { d: vbar(x, bw, ys(0), ys(a)), fill: "var(--accent)", class: "mark" }, svg);
        S("text", { x: x + bw / 2, y: h - bot + 16, "text-anchor": "middle", text: `τ${i + 1}` }, svg);
        const hit = S("rect", { class: "hit", x: padL + slot * i, y: top, width: slot, height: h - top - bot }, svg);
        bindTip(hit, () => ({ value: `A = ${a.toFixed(2)}`, label: `τ${i + 1}: ${GROUP[i].d}`, rows: [[t("reward", "奖励"), R[i].toFixed(3)], [t("group mean", "组均值"), mean.toFixed(3)]] }));
      });
      const note = $("#grpoNote");
      if (mode === "bin") note.textContent = t(
        "Every trajectory scores 1, so the group's reward s.d. is 0 and every advantage is 0. This group contributes no gradient, however differently the trajectories used evidence.",
        "每条轨迹的奖励都是 1，组内标准差为 0，所有 advantage 都是 0。不管这些轨迹各自怎样使用证据，这一组都不产生梯度。");
      else {
        const best = A.indexOf(Math.max(...A)), worst = A.indexOf(Math.min(...A));
        note.textContent = t(
          `Rewards span ${Math.min(...R).toFixed(2)}–${Math.max(...R).toFixed(2)} (s.d. ${sd.toFixed(3)}). GRPO now pushes toward τ${best + 1} (${GROUP[best].d}) and away from τ${worst + 1} (${GROUP[worst].d}), even though all eight answers are correct.`,
          `奖励分布在 ${Math.min(...R).toFixed(2)}–${Math.max(...R).toFixed(2)}（标准差 ${sd.toFixed(3)}）。虽然 8 条轨迹都答对了，GRPO 仍会提高 τ${best + 1}（${GROUP[best].d}）的概率，降低 τ${worst + 1}（${GROUP[worst].d}）的概率。`);
      }
    });
    bindTabs($("#grpoTabs"), (k) => { mode = k; if (entry) entry.redraw(); });
  })();

  /* ================================================================ 08 · main table */
  (function mainTable() {
    if (!$("#mainTable")) return;
    const tb0 = $("#mainTable");
    const thead = H("thead", null, tb0), hr = H("tr", null, thead);
    [t("Method", "方法"), t("Size", "规模"), ...BENCH, t("Avg.", "平均")].forEach((h) => H("th", { text: h }, hr));
    const tb = H("tbody", null, tb0);
    const cols = [...BENCH.map((_, i) => (m) => m.v[i]), (m) => m.a];
    const best = cols.map((fn) => Math.max(...METHODS.map(fn)));
    const stat = METHODS.find((m) => m.n.includes("static"));
    let grp = null;
    METHODS.forEach((m) => {
      if (m.g !== grp) { grp = m.g; const r = H("tr", { class: "grp" }, tb); H("td", { colspan: 8, text: GROUP_NAME[m.g] }, r); }
      const tr = H("tr", { class: m.k ? "ours" + (m.k === "final" ? " final" : "") : "" }, tb);
      H("td", { text: m.n }, tr);
      H("td", { text: m.s }, tr);
      cols.forEach((fn, i) => {
        const v = fn(m);
        const td = H("td", { class: v === best[i] ? "best" : "" }, tr);
        td.append(f1(v));
        if (i === 5 && m.sd) H("span", { class: "sd", text: ` ±${m.sd}` }, td);
        if (m.k === "final") H("span", { class: "delta", text: sgn(v - fn(stat)) }, td);
      });
    });
  })();

  /* ================================================================ 08 · component ablation */
  chart("ablGym", (c, w) => {
    const rows = [
      { n: t("w/ uniform sampling", "w/ 均匀采样"), v: 62.2 },
      { n: t("w/o augmentation", "w/o 任务增强"), v: 63.4 },
      { n: t("w/o verification", "w/o 验证"), v: 64.3 },
      { n: t("VideoGym full (ours)", "VideoGym 完整版"), v: 64.8, fin: true },
    ];
    const base = 60.4;
    const rowH = 32, top = 44, labelW = 150, padR = 92, h = top + rows.length * rowH;
    const svg = svgRoot(c, w, h, t("Component ablations, gain over static-task RL", "组件消融：相对静态任务 RL 的提升"));
    const xs = (v) => labelW + (v / 5) * (w - labelW - padR);
    S("text", { x: labelW - 10, y: 14, "text-anchor": "end", text: t("RL (static tasks)", "RL（静态任务）") }, svg);
    S("text", { x: labelW, y: 14, class: "val", text: t("60.4  baseline", "60.4  基线") }, svg);
    const grid = S("g", { class: "grid" }, svg);
    [0, 1, 2, 3, 4, 5].forEach((tk) => { S("line", { x1: xs(tk), x2: xs(tk), y1: top - 6, y2: h - 4 }, grid); S("text", { x: xs(tk), y: top - 10, "text-anchor": "middle", text: tk ? `+${tk}` : "0" }, svg); });
    rows.forEach((r, i) => {
      const y = top + i * rowH + 7, d = r.v - base;
      S("text", { x: labelW - 10, y: y + 12, "text-anchor": "end", class: r.fin ? "lbl-strong" : null, text: r.n }, svg);
      S("path", { d: hbar(xs(0), xs(d), y, 16), fill: r.fin ? "var(--accent)" : "var(--accent-mid)", class: "mark" }, svg);
      S("text", { x: xs(d) + 6, y: y + 12, class: "val", text: `${f1(r.v)} (+${f1(d)})` }, svg);
      const hit = S("rect", { class: "hit", x: 0, y: y - 7, width: w, height: rowH }, svg);
      bindTip(hit, () => ({ value: `${f1(r.v)}%`, label: r.n, note: r.fin ? t("three-seed mean", "三个种子的均值") : t("single run", "单次运行") }));
    });
  });

  /* ================================================================ 08 · seeds (shared bank) */
  chart("seedChart", (c, w) => {
    const rows = [
      { n: t("Uniform", "均匀分配"), s: [62.22, 62.32, 61.52], m: 62.02, sd: 0.44, tok: 0.987, aug: 41.6 },
      { n: t("Fixed initial-error", "固定配比（初始误差）"), s: [63.40, 63.70, 62.90], m: 63.33, sd: 0.40, tok: 1.000, aug: 45.8 },
      { n: t("Fixed pilot-average", "固定配比（pilot 平均）"), s: [63.76, 64.30, 63.48], m: 63.85, sd: 0.42, tok: 1.014, aug: 52.7 },
      { n: t("VideoGym (adaptive)", "VideoGym（自适应）"), s: [64.36, 64.72, 64.04], m: 64.37, sd: 0.34, tok: 1.021, aug: 53.2, fin: true },
    ];
    const rowH = 40, top = 22, labelW = w < 520 ? 120 : 150, padR = 86, h = top + rows.length * rowH;
    const svg = svgRoot(c, w, h, t("Five-benchmark accuracy per training seed", "每个训练种子的五基准准确率"));
    const lo = 61, hi = 65.5;
    const xs = (v) => labelW + ((v - lo) / (hi - lo)) * (w - labelW - padR);
    const grid = S("g", { class: "grid" }, svg);
    [61, 62, 63, 64, 65].forEach((tk) => { S("line", { x1: xs(tk), x2: xs(tk), y1: top - 4, y2: h - 4 }, grid); S("text", { x: xs(tk), y: top - 9, "text-anchor": "middle", text: String(tk) }, svg); });
    rows.forEach((r, i) => {
      const y = top + i * rowH + rowH / 2;
      const col = r.fin ? "var(--accent)" : "var(--neutral-bar)";
      S("text", { x: labelW - 10, y: y + 4, "text-anchor": "end", class: r.fin ? "lbl-strong" : null, text: r.n }, svg);
      S("line", { x1: xs(r.m - r.sd), x2: xs(r.m + r.sd), y1: y, y2: y, stroke: col, "stroke-width": 2, "stroke-linecap": "round" }, svg);
      S("line", { x1: xs(r.m), x2: xs(r.m), y1: y - 10, y2: y + 10, stroke: r.fin ? "var(--accent)" : "var(--ink-2)", "stroke-width": 2.5, "stroke-linecap": "round" }, svg);
      r.s.forEach((v, k) => S("circle", { cx: xs(v), cy: y + (k - 1) * 5, r: 4, fill: col, stroke: "var(--surface)", "stroke-width": 2 }, svg));
      S("text", { x: w - 4, y: y + 4, "text-anchor": "end", class: "val", text: `${r.m.toFixed(2)} ±${r.sd.toFixed(2)}` }, svg);
      const hit = S("rect", { class: "hit", x: 0, y: y - rowH / 2, width: w, height: rowH }, svg);
      bindTip(hit, () => ({ value: `${r.m.toFixed(2)} ± ${r.sd.toFixed(2)}`, label: r.n, rows: [[t("seeds", "各种子"), r.s.map((v) => v.toFixed(2)).join(" / ")], [t("relative tokens", "相对 token 量"), r.tok.toFixed(3)], [t("accepted-aug exposure", "通过验证的增强样本占比"), r.aug + "%"]] }));
    });
  });

  /* ================================================================ 08 · paired evidence acquisition */
  (function evidence() {
    if (!$("#evChart")) return;
    const D = {
      all: { n: 160, rows: [[t("Accuracy", "准确率"), 61.9, 69.4, "+7.5 [0.0, 15.0]"], [t("Evidence sufficiency", "证据充分"), 75.6, 83.1, "+7.5 [0.6, 14.4]"], [t("Correct and sufficient", "答对且证据充分"), 59.4, 67.5, "+8.1 [0.6, 15.6]"]] },
      def: { n: 96, rows: [[t("Accuracy", "准确率"), 53.1, 62.5, "+9.4 [−1.0, 19.8]"], [t("Evidence sufficiency", "证据充分"), 59.4, 71.9, "+12.5 [1.0, 24.0]"], [t("Correct and sufficient", "答对且证据充分"), 49.0, 59.4, "+10.4 [0.0, 20.8]"]] },
    };
    let key = "all";
    const entry = chart("evChart", (c, w) => {
      const d = D[key];
      const grpH = 64, top = 20, labelW = 0, padR = 44, h = top + d.rows.length * grpH;
      const svg = svgRoot(c, w, h, t("Paired evidence acquisition", "配对取证评估"));
      const xs = (v) => labelW + (v / 100) * (w - labelW - padR);
      const grid = S("g", { class: "grid" }, svg);
      [0, 25, 50, 75, 100].forEach((tk) => { S("line", { x1: xs(tk), x2: xs(tk), y1: top - 4, y2: h - 6 }, grid); S("text", { x: xs(tk), y: top - 9, "text-anchor": tk === 0 ? "start" : tk === 100 ? "end" : "middle", text: tk + "%" }, svg); });
      d.rows.forEach(([nm, a, b, dl], i) => {
        const y = top + i * grpH;
        S("text", { x: 0, y: y + 14, class: "lbl-strong", text: nm }, svg);
        S("text", { x: w - 4, y: y + 14, "text-anchor": "end", text: dl, fill: "var(--good)", "font-weight": 650, "font-size": "11.5px" }, svg);
        [[a, "var(--neutral-bar)", t("Fixed initial-error", "固定配比（初始误差）")], [b, "var(--accent)", "VideoGym"]].forEach(([v, col, lbl], k) => {
          const yy = y + 22 + k * 18;
          S("path", { d: hbar(xs(0), xs(v), yy, 14), fill: col, class: "mark" }, svg);
          S("text", { x: xs(v) + 6, y: yy + 11, class: "val", text: f1(v), "font-size": "11.5px" }, svg);
          const hit = S("rect", { class: "hit", x: 0, y: yy - 2, width: w, height: 18 }, svg);
          bindTip(hit, () => ({ value: f1(v) + "%", label: `${lbl} · ${nm}`, note: t(`${d.n} held-out questions`, `${d.n} 道留出问题`) }));
        });
      });
    });
    bindTabs($("#evTabs"), (k) => { key = k; if (entry) entry.redraw(); });
  })();

  /* ================================================================ 08 · compute */
  segbar($("#computeBar"), [
    { n: "SFT Stage 1 · Planner", legend: t("5 h · 0.60 B tokens", "5 小时 · 0.60 B token"), v: 40, c: "var(--neutral-bar)", inside: "40", tipv: "40 GPU-h", dark: true },
    { n: "SFT Stage 2 · Answer", legend: t("2 h · 0.20 B tokens", "2 小时 · 0.20 B token"), v: 16, c: "var(--accent-mid)", inside: "16", tipv: "16 GPU-h", dark: true, minPct: 6 },
    { n: t("RL with VideoGym", "RL（VideoGym）"), legend: t("15 h · 0.23 B tokens (static RL: 14 h, 112 GPU-h)", "15 小时 · 0.23 B token（静态任务 RL：14 小时，112 GPU-h）"), v: 120, c: "var(--accent)", inside: "120 GPU-h", tipv: "120 GPU-h", note: t("+8 GPU-h over static-task RL for TaskGenerator / Verifier", "比静态任务 RL 多 8 GPU-h，用于 TaskGenerator / Verifier") },
  ], t("GPU-hours by stage", "各阶段 GPU 时"));

  /* ================================================================ 09 · cases (questions and model text quoted from Appendix F) */
  (function cases() {
    if (!$("#caseTabs")) return;
    const CASES = [
      { tab: "Graph-heavy · F.2", type: t("Graph-heavy question · Appendix F.2", "Graph-heavy 问题 · 附录 F.2"),
        q: "Why does the person use a spoon after pouring the blended mixture into the glass?",
        opts: ["to clean the glass", "to add more ingredients", "to taste the mixture", "to stir the mixture"], gt: 3,
        steps: [
          { a: "text", q: "spoon usage after pouring blended mixture into glass", think: "The sequence of frames shows the preparation of a beverage using a blender, indicating practical use of tools. Since it is unclear from the images alone why a spoon is used specifically, I will search the textual store for descriptions of spoon usage during this step." },
          { a: "graph", q: "purpose of spoon after pouring blended mixture into glass", think: "The captions describe the process of preparing a frozen beverage but do not explicitly state the spoon's purpose. I will probe the relational store for the entity-level relation between the spoon and the mixture pouring step." },
          { a: "visual", q: "spoon action after pouring mixture into glass", think: "The graph returns entities and relationships related to drink preparation but no explicit action label for the spoon. The spoon could plausibly be for stirring or tasting; visual evidence will disambiguate." },
          { a: "answer", q: "(D) To stir the mixture", think: "The frames show the mixture has a slushie-like consistency that typically requires stirring for even distribution, and the spoon is used to mix the contents in the glass. Combined with the textual and relational context, this points to (D) stirring rather than tasting." },
        ],
        take: t("Text and graph retrieval leave the spoon's purpose unresolved, so the planner asks for visual evidence to separate stirring from tasting. The question is labelled graph-heavy, yet the trajectory queries all three stores.",
                "文本和图记忆的检索都没能说明勺子的用途，于是 planner 请求视觉证据来区分“搅拌”和“品尝”。这道题被标为 graph-heavy，轨迹却查询了全部三类记忆。") },
      { tab: "Visual-heavy · F.1", type: t("Visual-heavy question · Appendix F.1", "Visual-heavy 问题 · 附录 F.1"),
        q: "What specific action does Johnny Debut perform to motivate the participants?",
        opts: ["he uses hand gestures", "he dances", "he claps his hands", "he sings a song"], gt: 0,
        steps: [
          { a: "graph", q: "Johnny Debut motivating participants interaction actions", think: "The question asks about the specific motivating action performed by Johnny Debut, which requires understanding patterns of interaction or gestures. This demands the relationship between the person named Johnny and the participants, which I can probe with a graph search." },
          { a: "visual", q: "Johnny Debut motivating participants: hand gestures, dancing, clapping, or singing", think: "The retrieved relation indicates that Johnny Debut motivates participants during cycling workout sessions, but the specifics of how (hand gestures, dancing, clapping, or singing) are not yet narrowed down. I need a visual search to identify the actual action." },
          { a: "answer", q: "(A) He uses hand gestures", think: "The retrieved frames show Johnny Debut motivating participants by speaking animatedly and gesturing with his hands. The captions specifically mention that he \"gestures animatedly while speaking to the camera,\" which matches option (A) hand gestures." },
        ],
        take: t("The graph query establishes the interaction context (a cycling workout) but not the action. Visual memory then distinguishes among the four candidate actions.",
                "图记忆的检索给出了互动背景（一节骑行训练课），但没有给出具体动作；随后视觉记忆在四个候选动作中做出了区分。") },
      { tab: "Text-heavy · F.3", type: t("Text-heavy question · Appendix F.3", "Text-heavy 问题 · 附录 F.3"),
        q: "What text appears on the right side of the split-screen?",
        opts: ["\"MAKEUP TRANSFORMATION IN PROGRESS\"", "\"WATCH THE MAGIC HAPPEN\"", "\"WE ASKED A PROFESSIONAL MAKEUP ARTIST TO TRANSFORM THESE FIVE MEN…\"", "\"BEAUTY MAKEOVER\""], gt: 2,
        steps: [
          { a: "text", q: "MAKEUP TRANSFORMATION IN PROGRESS, WATCH THE MAGIC HAPPEN, WE ASKED A PROFESSIONAL MAKEUP ARTIST", think: "The question involves on-screen text in the video, which is best handled by a textual search over captions and ASR transcripts." },
          { a: "visual", q: "text on right side of split-screen: MAKEUP TRANSFORMATION, WATCH THE MAGIC HAPPEN, WE ASKED A PROFESSIONAL MAKEUP ARTIST", think: "The textual store does not surface the specific overlay on the right side of the split-screen. On-screen graphics are often absent from caption and transcript pipelines, so a direct visual search of the relevant frames is the natural fallback." },
          { a: "answer", q: "C", think: "The retrieved frames show that the text on the right side reads \"WE ASKED A PROFESSIONAL MAKEUP ARTIST TO TRANSFORM THESE FIVE MEN...\" which matches option (C) exactly." },
        ],
        take: t("Caption and ASR pipelines often miss on-screen graphics. When text retrieval fails, the planner falls back to visual retrieval and reads the overlay from frames.",
                "caption 和 ASR 往往会漏掉屏幕上的图形文字。文本检索失败后，planner 转向视觉检索，直接从帧里读出叠加的文字。") },
    ];
    let ci = 0, k = -1, timer = 0;
    const stepsEl = $("#caseSteps"), optsEl = $("#caseOpts");
    tabs($("#caseTabs"), CASES.map((c) => ({ label: c.tab })), (_, i) => { ci = i; load(); replay(); });
    function load() {
      const c = CASES[ci];
      $("#caseType").textContent = c.type;
      $("#caseQ").textContent = c.q;
      optsEl.replaceChildren();
      c.opts.forEach((o, i) => { const d = H("div", { class: "opt" }, optsEl); H("span", { class: "ol", text: `(${"ABCD"[i]})` }, d); d.append(o); });
      $("#caseTake").textContent = c.take;
      stepsEl.replaceChildren();
      c.steps.forEach((s, i) => {
        const b = H("button", { class: "step", type: "button" }, stepsEl);
        const sh = H("div", { class: "sh" }, b); sh.append(`T${i}`);
        H("span", { class: `chip ${s.a}`, text: MNAME[s.a] }, sh);
        H("div", { class: "think", text: s.think }, b);
        H("div", { class: "act", text: `<${MNAME[s.a]}>${s.q}</${MNAME[s.a]}>` }, b);
        b.addEventListener("click", () => { stop(); show(i); });
      });
      k = -1; show(-1);
    }
    const routeEntry = chart("caseRoute", (c, w) => {
      const cs = CASES[ci];
      const n = cs.steps.length + 1, h = 92, pad = 26;
      const svg = svgRoot(c, w, h, t("Evidence route", "取证路径"));
      const xs = (i) => pad + (i * (w - pad * 2)) / (n - 1);
      for (let i = 0; i < n - 1; i++) {
        const on = i <= k;
        S("line", { x1: xs(i) + 18, x2: xs(i + 1) - 18, y1: 34, y2: 34, stroke: on ? "var(--ink-3)" : "var(--line)", "stroke-width": 2 }, svg);
      }
      S("rect", { x: xs(0) - 18, y: 16, width: 36, height: 36, rx: 10, fill: "var(--surface-2)", stroke: "var(--line-2)" }, svg);
      S("text", { x: xs(0), y: 39, "text-anchor": "middle", class: "lbl-strong", text: "Q" }, svg);
      S("text", { x: xs(0), y: 72, "text-anchor": "middle", text: t("question", "问题"), "font-size": "11px" }, svg);
      cs.steps.forEach((s, i) => {
        const on = i <= k, x = xs(i + 1);
        const isAns = s.a === "answer";
        S("circle", { cx: x, cy: 34, r: 17, fill: on ? (isAns ? "var(--good)" : MCOL[s.a]) : "var(--surface-3)", stroke: "var(--surface)", "stroke-width": 2 }, svg);
        S("text", { x, y: 39, "text-anchor": "middle", text: isAns ? "✓" : { text: "T", graph: "G", visual: "V", time: "R" }[s.a], fill: on ? (s.a === "time" ? "#0b0b0b" : "#fff") : "var(--ink-3)", "font-weight": 750, "font-size": "13px" }, svg);
        S("text", { x, y: 72, "text-anchor": "middle", text: isAns ? t("answer", "作答") : s.a, "font-size": "11px", fill: on ? "var(--ink)" : "var(--ink-3)" }, svg);
        S("text", { x, y: 86, "text-anchor": "middle", text: `T${i}`, "font-size": "10px", fill: "var(--ink-3)" }, svg);
      });
    });
    function show(i) {
      k = i;
      const cs = CASES[ci];
      $$(".step", stepsEl).forEach((b, j) => { b.classList.toggle("cur", j === i); b.classList.toggle("done", j < i); });
      const done = i >= cs.steps.length - 1;
      $$(".opt", optsEl).forEach((o, j) => { o.classList.toggle("gt", j === cs.gt); o.classList.toggle("picked", done && j === cs.gt); });
      if (routeEntry) routeEntry.redraw();
    }
    function stop() { clearInterval(timer); timer = 0; }
    function replay() {
      stop(); show(-1);
      timer = setInterval(() => { if (k >= CASES[ci].steps.length - 1) { stop(); return; } show(k + 1); }, reduceMotion ? 2600 : 1800);
    }
    $("#casePlay").addEventListener("click", replay);
    $("#caseNext").addEventListener("click", () => { stop(); show(Math.min(k + 1, CASES[ci].steps.length - 1)); });
    load();
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((en) => { if (en[0].isIntersecting) { replay(); io.disconnect(); } }, { threshold: 0.3 });
      io.observe($("#cases"));
    } else show(CASES[0].steps.length - 1);
  })();

  /* ================================================================ 09 · failure modes */
  (function failures() {
    if (!$("#failGrid")) return;
    const node = (x, label, col, txtCol) => `<circle cx="${x}" cy="30" r="15" style="fill:${col}"/><text x="${x}" y="35" text-anchor="middle" style="fill:${txtCol || "#fff"};font:750 12px var(--font)">${label}</text>`;
    const arrow = (x1, x2) => `<line x1="${x1}" y1="30" x2="${x2}" y2="30" style="stroke:var(--ink-3);stroke-width:1.6"/><path d="M${x2},30l-6,-4v8z" style="fill:var(--ink-3)"/>`;
    const lab = (x, s) => `<text x="${x}" y="60" text-anchor="middle" style="fill:var(--ink-3);font:500 10.5px var(--font)">${s}</text>`;
    // three stops at x = 40 / 130 / 220 in a 260-wide box, so labels never clip
    const F = [
      { t: t("Hallucinated retrieval", "检索不存在的实体"),
        p: t("A graph query names an entity that is not in the video. The store returns no hits, and the planner reads the absence as support for the most plausible-sounding distractor instead of retrying.",
             "planner 在 search_graph 中查询了视频里并不存在的实体。图记忆没有返回结果，planner 却把“查不到”当成证据，选了听起来最合理的干扰项，而没有换个实体重试。"),
        svg: node(40, "G", "var(--m-graph)") + lab(40, t("unknown entity", "不存在的实体")) + arrow(58, 112) + `<circle cx="130" cy="30" r="15" style="fill:none;stroke:var(--line-2);stroke-width:2;stroke-dasharray:3 3"/><text x="130" y="35" text-anchor="middle" style="fill:var(--ink-3);font:700 12px var(--font)">∅</text>` + lab(130, t("0 hits", "0 条结果")) + arrow(148, 202) + node(220, "✕", "var(--bad)") + lab(220, t("distractor", "干扰项")) },
      { t: t("Early stop", "过早作答"),
        p: t("On a four-option visual identification question, the planner answers after a single search_text whose evidence is consistent with two of the four options.",
             "在一道四选一的视觉识别题上，planner 只做了一次 search_text 就作答了，而这次检索到的证据同时符合其中两个选项。"),
        svg: node(40, "T", "var(--m-text)") + lab(40, t("1 search", "1 次检索")) + arrow(58, 112) + `<rect x="112" y="16" width="36" height="28" rx="6" style="fill:var(--surface-2);stroke:var(--line-2)"/><text x="130" y="35" text-anchor="middle" style="fill:var(--ink);font:700 11px var(--font)">2 / 4</text>` + lab(130, t("2 options left", "剩 2 个选项")) + arrow(148, 202) + node(220, "?", "var(--m-answer)") + lab(220, t("answers", "作答")) },
      { t: t("Repeated search", "重复检索"),
        p: t("A repeated search_time_range query is blocked by the duplicate-argument guard. If the turn budget then runs out, the planner must answer from the evidence it already has.",
             "重复的 search_time_range 查询被去重机制拦截。如果此时轮数预算耗尽，planner 只能基于已有证据作答。"),
        svg: node(40, "R", "var(--m-time)", "#0b0b0b") + lab(40, "09:00–10:30") + arrow(58, 112) + `<circle cx="130" cy="30" r="15" style="fill:var(--m-time);opacity:.35"/><line x1="119" y1="19" x2="141" y2="41" style="stroke:var(--bad);stroke-width:2.5"/>` + lab(130, t("repeat blocked", "重复被拦截")) + arrow(148, 202) + `<rect x="202" y="16" width="36" height="28" rx="6" style="fill:var(--surface-2);stroke:var(--line-2)"/><text x="220" y="35" text-anchor="middle" style="fill:var(--ink);font:700 10px var(--font)">T_max</text>` + lab(220, t("forced", "强制作答")) },
      { t: t("Verifier false-accept", "Verifier 误通过"),
        p: t("A rewrite changes a pronoun's referent but keeps the seed's answer. If the Verifier accepts it, the unsupported reference sends a wrong error signal to its aug arm, even when retrieval was useful.",
             "改写改变了代词所指的对象，答案却沿用种子问题的。如果 Verifier 放行，这个没有依据的参考答案会给对应的 aug arm 发出错误信号，即使检索本身是有用的。"),
        svg: `<rect x="20" y="16" width="40" height="28" rx="6" style="fill:var(--surface-2);stroke:var(--line-2)"/><text x="40" y="35" text-anchor="middle" style="fill:var(--ink);font:700 12px var(--font)">Q</text>` + lab(40, t("seed", "种子问题")) + arrow(62, 110) + `<rect x="110" y="16" width="40" height="28" rx="6" style="fill:var(--accent-soft);stroke:var(--accent)"/><text x="130" y="35" text-anchor="middle" style="fill:var(--ink);font:700 12px var(--font)">Q′</text>` + lab(130, t("new referent", "指代改变")) + arrow(152, 202) + node(220, "✓", "var(--good)") + `<circle cx="233" cy="18" r="8" style="fill:var(--m-time)"/><text x="233" y="22" text-anchor="middle" style="fill:#0b0b0b;font:800 11px var(--font)">!</text>` + lab(220, t("accepted", "被放行")) },
    ];
    const g = $("#failGrid");
    F.forEach((f) => {
      const c = H("div", { class: "fail" }, g);
      H("div", { class: "fi", html: `<svg viewBox="0 0 260 66" role="img" aria-label="${f.t}">${f.svg}</svg>` }, c);
      H("h4", { text: f.t }, c);
      H("p", { text: f.p }, c);
    });
  })();

  /* ---------------------------------------------------------------- math */
  function renderMath() {
    if (window.renderMathInElement) {
      window.renderMathInElement(document.body, {
        delimiters: [{ left: "$$", right: "$$", display: true }, { left: "\\(", right: "\\)", display: false }],
        throwOnError: false,
      });
    }
  }
  if (document.readyState === "complete") renderMath(); else window.addEventListener("load", renderMath);
})();
