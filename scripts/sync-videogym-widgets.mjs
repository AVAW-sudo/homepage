// Copy the VideoGym project-page script into the blog, adding guards so a post can embed
// any subset of its widgets. Usage: npm run widgets  (VIDEOGYM_DIR defaults to ../VideoGym)
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const src = resolve(process.env.VIDEOGYM_DIR ?? resolve(here, "../../VideoGym"), "site/static/js/videogym.js");
const out = resolve(here, "../public/widgets/videogym/videogym.js");
let js = readFileSync(src, "utf8").replace(/\r\n/g, "\n"); // git may check it out with CRLF

function patch(from, to) {
  if (!js.includes(from)) throw new Error("pattern not found: " + from.slice(0, 80));
  js = js.replace(from, to);
}

// page-level chrome the blog provides itself
patch('$("#themeBtn").addEventListener(', '$("#themeBtn") && $("#themeBtn").addEventListener(');
patch('const lb = $("#lightbox");\n  $$("figure.fig img")', 'const lb = $("#lightbox");\n  if (lb) $$("figure.fig img")');
patch('lb.addEventListener("click"', 'if (lb) lb.addEventListener("click"');
patch('if (e.key === "Escape") lb.classList.remove("on");', 'if (e.key === "Escape" && lb) lb.classList.remove("on");');
patch('$("#copyBib").addEventListener(', '$("#copyBib") && $("#copyBib").addEventListener(');
patch('const m = $("#memFilm");\n', 'const m = $("#memFilm");\n    if (!m) return;\n');

// each widget block returns early when its root element is absent
const guards = {
  benchChart: "#benchChart", explorer: "#exFilm", classifier: "#clfInput", exploder: "#trajTurns",
  maskStrip: "#maskStrip", arms: "#armsGrid", auditTable: "#auditTable", loop: "#loopSvg",
  exp3Sim: "#simPlay", rewardCalc: "#rwFields", grpo: "#grpoChart", mainTable: "#mainTable",
  evidence: "#evChart", cases: "#caseTabs", failures: "#failGrid",
};
for (const [name, sel] of Object.entries(guards)) {
  patch(`(function ${name}() {\n`, `(function ${name}() {\n    if (!$(${JSON.stringify(sel)})) return;\n`);
}

mkdirSync(dirname(out), { recursive: true });
writeFileSync(out, `/* Synced from VideoGym/site/static/js/videogym.js by scripts/sync-videogym-widgets.mjs — do not edit here. */\n` + js);
console.log("wrote", out);
