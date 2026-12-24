// Builds the scroll-driven explainer for the turbofan rul post
// (src/app/projects/turbofan-rul/pipeline.tsx) and writes pipeline-data.json next to it.
//
// Real numbers come from the notebook's saved outputs (sensor correlations, the lstm's
// per-epoch losses, the blend weights) and the post's results table; the sensor trace is one
// engine's line from public/projects/turbofan-rul.svg.
//
//   node scripts/turbofan-explainer.mjs            write the site data only
//   node scripts/turbofan-explainer.mjs --push     also load it into a local Excalimate MCP server
//                                                  and save ~/Desktop/turbofan-rul.{json,excanim}
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createScene, writeSiteData, pushToExcalimate, INK, MUTED } from "./lib/scene-kit.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SITE_OUT = `${REPO}/src/app/projects/turbofan-rul/pipeline-data.json`;

const BLUE = "#1971c2", ORANGE = "#e8590c", GREEN = "#2f9e44", RED = "#e03131", PURPLE = "#9c36b5", TEAL = "#0c8599";

const S = createScene();
const { rect, ellipse, poly, text, group, kf, fadeIn, fadeOut, draw, pop, grow, shot } = S;

// ------------------------------------------------------------------ real data
// one engine's lpc outlet temperature, from the post's header chart (x: 80..615 = 300..0
// cycles before failure, one point every 2 cycles; y: 614..222 = low..high)
const TRACE = (() => {
  const svg = fs.readFileSync(`${REPO}/public/projects/turbofan-rul.svg`, "utf8");
  const lines = [...svg.matchAll(/<polyline points="([^"]+)"/g)]
    .map((m) => m[1].trim().split(/\s+/).map((p) => p.split(",").map(Number)))
    .filter((pts) => pts[pts.length - 1][0] <= 616);
  const pick = [...lines].sort((a, b) => a.length - b.length)[lines.length - 8];
  return pick.map(([x, y]) => [((x - 80) / 535) * 300 - 300, (614 - y) / 392]); // [cycles to failure, 0..1]
})();
const LIFE = Math.round(-TRACE[0][0]); // cycles this engine ran

// |pearson r| with rul for every column (notebook cell 6); null = constant column (undefined r)
const CORR = [["s1", null], ["s2", 0.678], ["s3", 0.655], ["s4", 0.757], ["s5", null], ["s6", 0.108], ["s7", 0.733],
  ["s8", 0.625], ["s9", 0.462], ["s10", null], ["s11", 0.775], ["s12", 0.749], ["s13", 0.624], ["s14", 0.370],
  ["s15", 0.721], ["s16", null], ["s17", 0.681], ["s18", null], ["s19", null], ["s20", 0.705], ["s21", 0.707]];
// lstm training (notebook cell 38): [train mse, val mse] per epoch; early stop at 18
const LOSS = [[3367.6, 292.5], [371.8, 236.4], [293.4, 188.4], [275.9, 268.1], [257.4, 210.0], [259.5, 226.6], [244.1, 198.8],
  [235.7, 195.2], [231.8, 214.9], [219.0, 221.2], [222.4, 262.0], [211.3, 217.2], [208.5, 225.2], [204.6, 277.5],
  [200.4, 234.3], [191.9, 239.0], [186.7, 273.8], [178.4, 257.7]];
// test rmse per model (the post's results table)
const RESULTS = [["random forest · grid", 17.33, ORANGE], ["random forest · random", 17.43, ORANGE], ["xgboost · raw", 16.89, ORANGE],
  ["xgboost · + rolling / trend", 16.47, ORANGE], ["lstm · 30-cycle window", 12.72, BLUE], ["blend · 50 / 50", 13.34, PURPLE],
  ["blend · w* = 0.144", 12.59, GREEN]];
// blended rmse is exactly quadratic in w: mse(w) = a w² + b (1−w)² + 2 c w (1−w); fit to the
// three reported points (w = 1, 0, 0.5) — its minimum lands on the notebook's w* = 0.144
const A = 16.47 ** 2, B = 12.72 ** 2, Cc = 2 * (13.34 ** 2 - 0.25 * A - 0.25 * B);
const blendRmse = (w) => Math.sqrt(A * w * w + B * (1 - w) ** 2 + 2 * Cc * w * (1 - w));

// ------------------------------------------------------------------ layout helpers
const SW = 1600;
const cx = (k) => k * SW + 600;
let camAt = cx(0);
function goTo(k, t) {
  shot(t - 900, camAt, 340, 1200);
  shot(t, cx(k), 340, 1200);
  camAt = cx(k);
  return t;
}
function title(k, str, t, sub) {
  text(`s${k}_title`, str, cx(k), 28, 34, { align: "center" });
  fadeIn(`s${k}_title`, t, 500);
  if (sub) { text(`s${k}_sub`, sub, cx(k), 80, 18, { align: "center", color: MUTED }); fadeIn(`s${k}_sub`, t + 250, 400); }
}
function box(id, x, y, w, h, color, label, size = 20, o = {}) {
  const b = rect(`${id}_box`, x, y, w, h, { strokeColor: color, roundness: { type: 3 }, roughness: 0.6, ...o });
  const l = text(`${id}_lbl`, label, x + w / 2, y + h / 2 - size * 0.62 * label.split("\n").length, size, { align: "center", color: o.textColor ?? INK });
  return group([b, l], id);
}
const arrow = (id, a, b, o = {}) => poly(id, [a, b], { arrow: true, roughness: 0.6, ...o });
/** text lines fading in one after another */
function lines(prefix, items, x, y, size, gap, t, step = 300, o = {}) {
  items.forEach((s, i) => {
    const [str, color] = Array.isArray(s) ? s : [s, o.color ?? INK];
    text(`${prefix}_${i}`, str, x, y + i * gap, size, { ...o, color });
    fadeIn(`${prefix}_${i}`, t + i * step, 350);
  });
  return t + items.length * step;
}
/** x / y axes with labels; returns a mapper from data to scene coords */
function axes(prefix, ox, oy, w, h, [x0, x1], [y0, y1], xl, yl, t) {
  arrow(`${prefix}_ax`, [ox, oy], [ox + w + 20, oy], { strokeWidth: 1.5, strokeColor: MUTED });
  arrow(`${prefix}_ay`, [ox, oy], [ox, oy - h - 20], { strokeWidth: 1.5, strokeColor: MUTED });
  text(`${prefix}_axl`, xl, ox + w + 20, oy + 8, 14, { align: "right", color: MUTED });
  text(`${prefix}_ayl`, yl, ox + 8, oy - h - 26, 14, { color: MUTED });
  for (const id of ["ax", "ay", "axl", "ayl"]) fadeIn(`${prefix}_${id}`, t, 400);
  return ([x, y]) => [ox + ((x - x0) / (x1 - x0)) * w, oy - ((y - y0) / (y1 - y0)) * h];
}
const result = (id, label, x, y, t, color = GREEN) => { text(id, label, x, y, 22, { color }); pop(id, t, 500); };

let t = 0;

// ==================================================================== 0 · title
{
  text("s0_title", "predicting when a jet engine will fail", cx(0), 120, 46, { align: "center" });
  text("s0_sub", "remaining useful life (rul) on nasa c-mapss fd001", cx(0), 190, 22, { align: "center", color: MUTED });
  fadeIn("s0_title", 100, 600); fadeIn("s0_sub", 400, 500);
  const chips = [["data", BLUE], ["labels", BLUE], ["features", BLUE], ["validation", PURPLE], ["random forest", ORANGE],
    ["xgboost", ORANGE], ["rolling stats", ORANGE], ["lstm", TEAL], ["blend", GREEN], ["results", GREEN]];
  const w = 104, gap = 10, x0 = cx(0) - (chips.length * w + (chips.length - 1) * gap) / 2;
  chips.forEach(([c, color], i) => {
    box(`s0_chip${i}`, x0 + i * (w + gap), 290, w, 54, color, c, 14);
    pop(`s0_chip${i}`, 900 + i * 140);
  });
  text("s0_q", "given the last cycles of an engine's sensor log: how many cycles until it fails?", cx(0), 410, 20, { align: "center", color: MUTED });
  fadeIn("s0_q", 2500, 500);
  text("s0_f", "rmse  17.33  →  16.47  →  12.72  →  12.59", cx(0), 470, 28, { align: "center", color: GREEN });
  fadeIn("s0_f", 3100, 500);
  shot(0, cx(0), 340, 1200);
  t = 4600;
}

// ==================================================================== 1 · the data
t = goTo(1, t);
{
  const X = SW;
  title(1, "1 · the data", t, "fd001: 100 training engines run to failure, 100 test engines cut off early");
  // a data matrix: rows are cycles, columns are unit, cycle, 3 settings, 21 sensors
  const mx = X + 60, my = 150, ch = 13, rows = 18;
  const head = [["unit", 44, MUTED], ["cycle", 50, MUTED], ["3 settings", 84, PURPLE], ["21 sensors", 315, BLUE]];
  let x = mx;
  head.forEach(([label, w, color], i) => {
    rect(`s1_h${i}`, x, my, w, rows * ch, { strokeColor: color, backgroundColor: color, fillStyle: "hachure", roughness: 0.4, opacity: 70 });
    text(`s1_hl${i}`, label, x + w / 2, my - 24, 14, { align: "center", color });
    grow(`s1_h${i}`, t + 500 + i * 250, 500, "top"); fadeIn(`s1_hl${i}`, t + 600 + i * 250, 300);
    x += w + 4;
  });
  const mw = x - 4 - mx;
  rect("s1_row", mx - 4, my + 7 * ch, mw + 8, ch, { strokeColor: GREEN, strokeWidth: 2.5, roughness: 0.3 });
  text("s1_rowl", "green: one row = one cycle of one engine", mx, my + rows * ch + 10, 15, { color: GREEN });
  pop("s1_row", t + 1700); fadeIn("s1_rowl", t + 1800, 300);
  text("s1_rows", "20,631 training rows in all", mx, my + rows * ch + 34, 15, { color: MUTED });
  fadeIn("s1_rows", t + 1900, 300);

  // one real engine's sensor over its life
  const P = axes("s1_p", X + 640, 420, 500, 230, [-300, 0], [0, 1], "cycles before failure", "lpc outlet temp (one engine)", t + 2200);
  poly("s1_trace", TRACE.map(P), { strokeColor: BLUE, strokeWidth: 2, roughness: 0, roundness: { type: 2 } });
  draw("s1_trace", t + 2500, 1800);
  text("s1_tl", `this engine ran ${LIFE} cycles:\nflat for most of its life, then it climbs`, X + 640, 462, 15, { color: MUTED });
  fadeIn("s1_tl", t + 4300, 400);

  // train vs test
  const ty = 520;
  rect("s1_tr", X + 60, ty, 420, 22, { strokeColor: BLUE, backgroundColor: BLUE, fillStyle: "hachure", roughness: 0.4 });
  text("s1_trl", "train: whole life, to the failure ✕", X + 60, ty + 28, 15, { color: BLUE });
  rect("s1_te", X + 60, ty + 62, 260, 22, { strokeColor: ORANGE, backgroundColor: ORANGE, fillStyle: "hachure", roughness: 0.4 });
  poly("s1_tegap", [[X + 320, ty + 73], [X + 480, ty + 73]], { strokeColor: ORANGE, strokeStyle: "dashed", roughness: 0 });
  text("s1_tel", "test: log stops early → predict the cycles left (?)", X + 60, ty + 90, 15, { color: ORANGE });
  grow("s1_tr", t + 4800, 700); fadeIn("s1_trl", t + 5200, 300);
  grow("s1_te", t + 5600, 500); draw("s1_tegap", t + 6000, 500); fadeIn("s1_tel", t + 6200, 300);
  t += 8200;
}

// ==================================================================== 2 · labels
t = goTo(2, t);
{
  const X = 2 * SW;
  title(2, "2 · making the labels", t, "the training data has no rul column, so it is built from the failure cycle");
  text("s2_f1", "RULᵤ,ₜ = Tᵤ − t", X + 70, 140, 30, { color: PURPLE });
  text("s2_f1l", "Tᵤ = the cycle engine u failed at", X + 70, 185, 16, { color: MUTED });
  fadeIn("s2_f1", t + 400, 400); fadeIn("s2_f1l", t + 700, 300);
  const T = LIFE;
  const P = axes("s2_p", X + 560, 560, 560, 360, [0, T], [0, T], "cycle t", "rul", t + 600);
  poly("s2_lin", [P([0, T]), P([T, 0])], { strokeColor: MUTED, strokeStyle: "dashed", strokeWidth: 2, roughness: 0 });
  draw("s2_lin", t + 1000, 1200);
  text("s2_linl", `T − t: ${T} cycles left at the start`, P([0, T])[0] + 14, P([0, T])[1] - 6, 15, { color: MUTED });
  fadeIn("s2_linl", t + 1400, 300);

  text("s2_why", "but early in life the sensors look the same\nwhether 280 or 150 cycles are left —\nthe model can't tell them apart, so stop asking", X + 70, 250, 17);
  fadeIn("s2_why", t + 2600, 500);
  text("s2_f2", "RULᵤ,ₜ = min(Tᵤ − t, 125)", X + 70, 380, 30, { color: GREEN });
  fadeIn("s2_f2", t + 3600, 500);
  const knee = T - 125;
  poly("s2_cap", [P([0, 125]), P([knee, 125]), P([T, 0])], { strokeColor: GREEN, strokeWidth: 3.5, roughness: 0 });
  draw("s2_cap", t + 4000, 1500);
  poly("s2_capl", [P([0, 125]), P([T, 125])], { strokeColor: GREEN, strokeStyle: "dashed", strokeWidth: 1, roughness: 0, opacity: 60 });
  fadeIn("s2_capl", t + 4000, 400);
  text("s2_capt", "cap 125", P([T, 125])[0] - 60, P([T, 125])[1] - 24, 15, { color: GREEN });
  fadeIn("s2_capt", t + 4300, 300);
  text("s2_res", "flat early, linear near the end — the same shape the sensors have", X + 70, 450, 17, { color: MUTED });
  fadeIn("s2_res", t + 5600, 400);
  text("s2_test", "test labels (RUL_FD001.txt) get the same cap", X + 70, 500, 15, { color: MUTED });
  fadeIn("s2_test", t + 6000, 400);
  t += 8000;
}

// ==================================================================== 3 · feature selection
t = goTo(3, t);
{
  const X = 3 * SW;
  title(3, "3 · picking features", t, "keep the sensors whose readings move with rul");
  text("s3_r", "r = Σ(xᵢ − x̄)(yᵢ − ȳ) / ( √Σ(xᵢ − x̄)² · √Σ(yᵢ − ȳ)² )", cx(3), 116, 24, { align: "center", color: PURPLE });
  fadeIn("s3_r", t + 400, 500);
  const ox = X + 180, oy = 520, bw = 34, gap = 12, hmax = 300;
  const P = (v) => oy - v * hmax;
  arrow("s3_ax", [ox - 10, oy], [ox + CORR.length * (bw + gap) + 10, oy], { strokeWidth: 1.5, strokeColor: MUTED });
  text("s3_yl", "|r| with rul", ox - 20, P(0.8) - 10, 14, { align: "right", color: MUTED });
  fadeIn("s3_ax", t + 900, 300); fadeIn("s3_yl", t + 900, 300);
  CORR.forEach(([name, v], i) => {
    const x = ox + i * (bw + gap);
    const keep = v !== null && v > 0.04;
    if (v === null) {
      text(`s3_c${i}`, "—", x + bw / 2, oy - 26, 18, { align: "center", color: MUTED });
      fadeIn(`s3_c${i}`, t + 1200 + i * 90, 300);
    } else {
      rect(`s3_b${i}`, x, P(v), bw, v * hmax, { strokeColor: BLUE, backgroundColor: BLUE, fillStyle: "hachure", roughness: 0.4 });
      grow(`s3_b${i}`, t + 1200 + i * 90, 500, "bottom");
      text(`s3_v${i}`, v.toFixed(2), x + bw / 2, P(v) - 20, 12, { align: "center", color: MUTED });
      fadeIn(`s3_v${i}`, t + 1500 + i * 90, 300);
    }
    text(`s3_n${i}`, name, x + bw / 2, oy + 8, 12, { align: "center", color: keep ? INK : MUTED });
    fadeIn(`s3_n${i}`, t + 1200 + i * 90, 300);
    if (keep) { rect(`s3_k${i}`, x - 3, oy + 30, bw + 6, 8, { strokeColor: GREEN, backgroundColor: GREEN, roughness: 0 }); pop(`s3_k${i}`, t + 4200 + i * 40, 300); }
  });
  poly("s3_th", [[ox - 10, P(0.04)], [ox + CORR.length * (bw + gap), P(0.04)]], { strokeColor: RED, strokeStyle: "dashed", strokeWidth: 2, roughness: 0 });
  text("s3_thl", "keep if\n|r| > 0.04", ox - 20, P(0.04) - 30, 15, { align: "right", color: RED });
  draw("s3_th", t + 3600, 600); fadeIn("s3_thl", t + 3800, 300);
  text("s3_res", "15 sensors kept (green)\nthe 6 constant sensors (—) have zero variance: r is undefined, so they drop out", cx(3), 578, 15, { align: "center" });
  fadeIn("s3_res", t + 5000, 400);
  text("s3_best", "strongest: s11 (0.78), s4 (0.76), s12 (0.75)", cx(3), 634, 15, { align: "center", color: MUTED });
  fadeIn("s3_best", t + 5400, 400);
  t += 8000;
}

// ==================================================================== 4 · validation + metrics
t = goTo(4, t);
{
  const X = 4 * SW;
  title(4, "4 · validating without cheating", t, "neighbouring cycles of one engine are almost identical rows");
  // ordinary k-fold on one engine's rows: train/val interleaved → leak
  text("s4_kf", "plain k-fold (by row)", X + 70, 120, 18, { color: RED });
  fadeIn("s4_kf", t + 300, 300);
  for (let i = 0; i < 24; i++) {
    const val = i % 5 === 2;
    rect(`s4_r${i}`, X + 70 + i * 19, 150, 15, 26, { strokeColor: val ? RED : BLUE, backgroundColor: val ? RED : BLUE, fillStyle: val ? "solid" : "hachure", roughness: 0.3 });
    pop(`s4_r${i}`, t + 500 + i * 40, 250);
  }
  text("s4_kfl", "engine 7's cycles land on both sides →\nit is validated on rows it has almost seen →\nscores look better than they are ✕", X + 70, 184, 15, { color: RED });
  fadeIn("s4_kfl", t + 1600, 400);

  // GroupKFold: whole engines per fold
  text("s4_gk", "GroupKFold (by engine), 5 folds", X + 70, 280, 18, { color: GREEN });
  fadeIn("s4_gk", t + 2200, 300);
  for (let f = 0; f < 5; f++) {
    text(`s4_fl${f}`, `fold ${f + 1}`, X + 70, 318 + f * 34, 14, { color: MUTED });
    fadeIn(`s4_fl${f}`, t + 2400 + f * 250, 300);
    for (let e = 0; e < 20; e++) {
      const val = Math.floor(e / 4) === f;
      rect(`s4_g${f}_${e}`, X + 140 + e * 19, 314 + f * 34, 15, 24, { strokeColor: val ? GREEN : BLUE, backgroundColor: val ? GREEN : BLUE, fillStyle: val ? "solid" : "hachure", roughness: 0.3 });
      pop(`s4_g${f}_${e}`, t + 2400 + f * 250 + e * 12, 250);
    }
  }
  text("s4_gkl", "each square = one whole engine (20 shown):\nin training or in validation, never both ✓", X + 70, 490, 15, { color: GREEN });
  fadeIn("s4_gkl", t + 3900, 400);

  // metrics
  const mx = X + 720;
  lines("s4_m", [["scored on the 100 test engines:", MUTED], ["MAE = (1/n) Σ |yᵢ − ŷᵢ|", PURPLE], ["RMSE = √( (1/n) Σ (yᵢ − ŷᵢ)² )", PURPLE],
    ["R² = 1 − Σ(yᵢ − ŷᵢ)² / Σ(yᵢ − ȳ)²", PURPLE]], mx, 130, 21, 46, t + 4400, 450);
  text("s4_why", "rmse squares errors first,\nso one big miss costs a lot:", mx, 330, 16, { color: MUTED });
  fadeIn("s4_why", t + 6400, 300);
  // error squares: 5 small misses vs one big one
  [[3, 0], [4, 1], [2, 2], [5, 3], [3, 4]].forEach(([e, i]) => {
    rect(`s4_e${i}`, mx + i * 34, 540 - e * 6, e * 6, e * 6, { strokeColor: ORANGE, backgroundColor: ORANGE, fillStyle: "hachure", roughness: 0.3 });
    pop(`s4_e${i}`, t + 6700 + i * 90, 300);
  });
  rect("s4_big", mx + 200, 540 - 35 * 3.5, 35 * 3.5, 35 * 3.5, { strokeColor: RED, backgroundColor: RED, fillStyle: "hachure", roughness: 0.3 });
  pop("s4_big", t + 7300, 500);
  text("s4_bigl", "five small misses vs one 35-cycle miss\n(say, 40 left when it's 5): the big one\ndominates — and causes the failure", mx, 556, 14, { color: RED });
  fadeIn("s4_bigl", t + 7600, 300);
  t += 9800;
}

// ==================================================================== 5 · random forest
t = goTo(5, t);
{
  const X = 5 * SW;
  title(5, "5 · random forest baseline", t, "many deep trees, each a little different, averaged");
  // three trees on bootstrap samples
  function tree(id, x, y, t0, color) {
    const ids = [];
    const nodes = [[0, 0], [-60, 60], [60, 60], [-90, 120], [-30, 120], [30, 120], [90, 120]];
    [[0, 1], [0, 2], [1, 3], [1, 4], [2, 5], [2, 6]].forEach(([a, b], k) => ids.push(poly(`${id}_e${k}`, [[x + nodes[a][0], y + nodes[a][1]], [x + nodes[b][0], y + nodes[b][1]]], { strokeColor: MUTED, strokeWidth: 1.5, roughness: 0.4 })));
    nodes.forEach(([dx, dy], k) => ids.push(ellipse(`${id}_n${k}`, x + dx, y + dy, k < 3 ? 13 : 10, k < 3 ? 13 : 10, { strokeColor: color, backgroundColor: k < 3 ? color : "transparent", fillStyle: "hachure", roughness: 0.4 })));
    pop(group(ids, id), t0, 500);
  }
  const trees = [[X + 160, "T₁"], [X + 400, "T₂"], [X + 640, "T_B"]];
  trees.forEach(([x, name], i) => {
    text(`s5_bs${i}`, i === 2 ? "…" : `bootstrap sample ${i + 1}`, x, 116, 14, { align: "center", color: MUTED });
    fadeIn(`s5_bs${i}`, t + 400 + i * 400, 300);
    tree(`s5_t${i}`, x, 150, t + 600 + i * 400, ORANGE);
    text(`s5_tn${i}`, name, x, 290, 20, { align: "center", color: ORANGE });
    fadeIn(`s5_tn${i}`, t + 800 + i * 400, 300);
  });
  text("s5_dots", "· · ·", X + 520, 200, 24, { align: "center", color: MUTED }); fadeIn("s5_dots", t + 1300, 300);
  text("s5_split", "at every split: a random subset of features", cx(5) - 150, 320, 15, { align: "center", color: MUTED });
  fadeIn("s5_split", t + 1900, 300);
  text("s5_f", "ŷ(x) = (1/B) Σ_b T_b(x)", X + 250, 370, 30, { color: PURPLE });
  fadeIn("s5_f", t + 2300, 500);
  text("s5_why", "each tree overfits in its own way;\naveraging cancels much of that variance", X + 120, 416, 16, { color: MUTED });
  fadeIn("s5_why", t + 2800, 400);

  // tuning: the 108-combo grid
  const gx = X + 820, gy = 120;
  text("s5_g", "grid search", gx, gy, 18, { color: ORANGE }); fadeIn("s5_g", t + 3300, 300);
  lines("s5_gp", ["trees  ∈ {50, 100, 250}", "depth  ∈ {5, 10, 15, 20}", "min split  ∈ {2, 5, 10}", "min leaf  ∈ {2, 3, 4}"], gx, gy + 34, 15, 26, t + 3500, 200);
  for (let i = 0; i < 108; i++) {
    const c = i % 12, r = Math.floor(i / 12);
    rect(`s5_cell${i}`, gx + c * 24, gy + 150 + r * 16, 20, 12, { strokeColor: ORANGE, backgroundColor: ORANGE, fillStyle: "solid", roughness: 0, opacity: 55 });
    fadeIn(`s5_cell${i}`, t + 4400 + i * 15, 150, 1);
  }
  text("s5_gn", "3 × 4 × 3 × 3 = 108 combos\n× 5 folds = 540 fits", gx, gy + 300, 15); fadeIn("s5_gn", t + 6100, 300);
  text("s5_rs", "random search: 100 samples\n→ the same place", gx, gy + 356, 15, { color: MUTED }); fadeIn("s5_rs", t + 6400, 300);
  text("s5_note", "trees predict from the test engine's last row only", X + 120, 486, 16, { color: MUTED });
  fadeIn("s5_note", t + 5000, 400);
  result("s5_res", "test rmse 17.33  (mae 12.32, R² 0.813)", X + 120, 560, t + 6800, ORANGE);
  text("s5_lim", "both searches tie → the limit is the features, not the tuning", X + 120, 600, 16, { color: MUTED });
  fadeIn("s5_lim", t + 7300, 400);
  t += 9400;
}

// ==================================================================== 6 · xgboost
t = goTo(6, t);
{
  const X = 6 * SW;
  title(6, "6 · gradient boosting (xgboost)", t, "trees built one after another, each fixing what the sum so far gets wrong");
  // boosting bars: target vs running prediction
  const bx = X + 80, by = 440, hs = 2.4, target = 110;
  rect("s6_target", bx, by - target * hs, 60, target * hs, { strokeColor: GREEN, strokeStyle: "dashed", roughness: 0.3 });
  text("s6_tl", "true rul", bx + 30, by + 8, 14, { align: "center", color: GREEN });
  fadeIn("s6_target", t + 400, 300); fadeIn("s6_tl", t + 400, 300);
  const steps = [55, 30, 14, 7]; let acc = 0;
  steps.forEach((v, i) => {
    const x = bx + 110 + i * 110;
    if (acc) { rect(`s6_prev${i}`, x, by - acc * hs, 60, acc * hs, { strokeColor: ORANGE, backgroundColor: ORANGE, fillStyle: "hachure", roughness: 0.3, opacity: 45 }); fadeIn(`s6_prev${i}`, t + 900 + i * 700, 300); }
    rect(`s6_add${i}`, x, by - (acc + v) * hs, 60, v * hs, { strokeColor: ORANGE, backgroundColor: ORANGE, fillStyle: "solid", roughness: 0.3 });
    grow(`s6_add${i}`, t + 1000 + i * 700, 500, "bottom");
    text(`s6_al${i}`, `+ η f${"₁₂₃₄"[i]}`, x + 30, by + 8, 14, { align: "center", color: ORANGE });
    fadeIn(`s6_al${i}`, t + 1000 + i * 700, 300);
    acc += v;
    text(`s6_rl${i}`, `residual ${target - acc}`, x + 30, by - (acc + v) * hs - 50 + v * hs, 13, { align: "center", color: RED });
    fadeIn(`s6_rl${i}`, t + 1300 + i * 700, 300);
  });
  poly("s6_tline", [[bx, by - target * hs], [bx + 560, by - target * hs]], { strokeColor: GREEN, strokeStyle: "dashed", strokeWidth: 1, roughness: 0 });
  fadeIn("s6_tline", t + 900, 300);
  text("s6_f1", "ŷ⁽ᵏ⁾(x) = ŷ⁽ᵏ⁻¹⁾(x) + η · f_k(x)", X + 80, 480, 24, { color: PURPLE });
  fadeIn("s6_f1", t + 3800, 500);

  // the objective and the leaf weight
  const mx = X + 660;
  lines("s6_m", [["each new tree minimizes a 2nd-order objective:", MUTED],
    ["L ≈ Σ[gᵢf(xᵢ) + ½hᵢf(xᵢ)²] + γT + ½λΣwⱼ²", PURPLE],
    ["gᵢ, hᵢ = 1st, 2nd derivative of the loss at ŷᵢ", MUTED],
    ["T leaves with values wⱼ; γ, λ penalize size", MUTED],
    ["best leaf value (set dL/dwⱼ = 0):", MUTED],
    ["wⱼ* = − Gⱼ / (Hⱼ + λ)", PURPLE],
    ["Gⱼ, Hⱼ = leaf sums of gᵢ, hᵢ; λ shrinks leaves", MUTED]], mx, 130, 16, 38, t + 4400, 500);
  text("s6_sq", "squared loss: gᵢ = ŷᵢ − yᵢ, hᵢ = 1\n→ w* = −(mean residual in the leaf), shrunk by λ", mx, 420, 15, { color: TEAL });
  fadeIn("s6_sq", t + 8000, 400);
  text("s6_grid", "grid search: 3 × 3 × 3 × 2 × 2 = 108 combos", mx, 480, 15);
  fadeIn("s6_grid", t + 8400, 400);
  result("s6_res", "test rmse 16.89  (raw sensors)", X + 80, 560, t + 8800, ORANGE);
  text("s6_lim", "but a tree reads one row: it can't tell a noisy spike from real wear", X + 80, 600, 16, { color: RED });
  fadeIn("s6_lim", t + 9300, 400);
  t += 11200;
}

// ==================================================================== 7 · rolling features
t = goTo(7, t);
{
  const X = 7 * SW;
  title(7, "7 · giving the trees a memory", t, "pack the last W = 20 cycles of every sensor into each row");
  const P = axes("s7_p", X + 80, 400, 640, 250, [-300, 0], [0, 1], "cycles before failure", "", t + 300);
  text("s7_cap", "one sensor of one engine (real data)", X + 80, 410, 14, { color: MUTED });
  fadeIn("s7_cap", t + 300, 400);
  poly("s7_trace", TRACE.map(P), { strokeColor: BLUE, strokeWidth: 1.5, roughness: 0, opacity: 70 });
  draw("s7_trace", t + 500, 1200);
  // rolling mean of the trace (points are every 2 cycles → 10 points = 20 cycles)
  const roll = TRACE.map((p, i) => {
    const win = TRACE.slice(Math.max(0, i - 9), i + 1);
    return [p[0], win.reduce((s, q) => s + q[1], 0) / win.length];
  });
  poly("s7_mean", roll.map(P), { strokeColor: ORANGE, strokeWidth: 3, roughness: 0, roundness: { type: 2 } });
  draw("s7_mean", t + 3800, 1800);
  text("s7_meanl", "rolling mean μₜ", P(roll[roll.length - 1])[0] - 130, P(roll[roll.length - 1])[1] - 40, 15, { color: ORANGE });
  fadeIn("s7_meanl", t + 5400, 300);
  // a 20-cycle window sliding along
  const wpx = (20 / 300) * 640;
  rect("s7_win", P([-280, 0])[0], 150, wpx, 250, { strokeColor: PURPLE, backgroundColor: PURPLE, fillStyle: "hachure", roughness: 0.3, opacity: 55 });
  text("s7_winl", "W = 20", P([-280, 0])[0] + wpx / 2, 122, 14, { align: "center", color: PURPLE });
  group(["s7_win", "s7_winl"], "s7_w");
  fadeIn("s7_w", t + 1800, 300);
  kf("s7_w", "translateX", t + 2000, 0, "easeInOut");
  kf("s7_w", "translateX", t + 4600, P([-20, 0])[0] - P([-280, 0])[0], "easeInOut");
  fadeOut("s7_w", t + 5200, 300);

  const mx = X + 780;
  lines("s7_m", [["for every kept sensor x, at cycle t:", MUTED],
    ["μₜ = (1/W) Σₖ xₜ₋ₖ", PURPLE], ["   smooths out noise", MUTED],
    ["σₜ = √( (1/(W−1)) Σₖ (xₜ₋ₖ − μₜ)² )", PURPLE], ["   how unsettled the sensor is", MUTED],
    ["δₜ = xₜ − μₜ", PURPLE], ["   which way it is moving right now", MUTED]], mx, 130, 19, 36, t + 2400, 420);
  text("s7_cnt", "15 sensors × {raw, μ, σ, δ} + cycle count = 61 features per row", X + 80, 450, 17);
  fadeIn("s7_cnt", t + 6000, 400);
  text("s7_cv", "random search: 50 samples over depth, learning rate, subsampling,\nmin child weight, L1 α, L2 λ  ·  4-fold GroupKFold", X + 80, 484, 14, { color: MUTED });
  fadeIn("s7_cv", t + 6400, 400);
  result("s7_res", "test rmse 16.89 → 16.47  (R² 0.831)", X + 80, 552, t + 7000, ORANGE);
  text("s7_lim", "better — but a hand-made summary of the history, not the history itself", X + 80, 600, 16, { color: MUTED });
  fadeIn("s7_lim", t + 7500, 400);
  t += 9600;
}

// ==================================================================== 8 · sequences for the lstm
t = goTo(8, t);
{
  const X = 8 * SW;
  title(8, "8 · the lstm reads the sequence itself", t, "slide a 30-cycle window along every engine");
  text("s8_z", "standardize each sensor first:  z = (x − μ) / σ   (training-set μ, σ)", cx(8), 112, 18, { align: "center", color: PURPLE });
  fadeIn("s8_z", t + 300, 400);
  // an engine as a strip of cycles; a 30-cycle window slides along it
  const sx = X + 80, sy = 180, cw = 4.2, n = 200, rows = 15, rh = 9;
  for (let r = 0; r < rows; r++) {
    rect(`s8_row${r}`, sx, sy + r * rh, n * cw, rh - 2, { strokeColor: BLUE, backgroundColor: BLUE, fillStyle: "hachure", roughness: 0.2, opacity: 35 + (r % 3) * 12 });
  }
  group(Array.from({ length: rows }, (_, r) => `s8_row${r}`), "s8_eng");
  grow("s8_eng", t + 600, 900, "left");
  text("s8_engl", "one engine: 15 sensors × its cycles", sx, sy + rows * rh + 8, 15, { color: MUTED });
  fadeIn("s8_engl", t + 1100, 300);
  const ww = 30 * cw;
  rect("s8_win", sx, sy - 6, ww, rows * rh + 10, { strokeColor: TEAL, strokeWidth: 3, roughness: 0.3 });
  text("s8_winl", "30 × 15", sx + ww / 2, sy - 30, 15, { align: "center", color: TEAL });
  group(["s8_win", "s8_winl"], "s8_w");
  fadeIn("s8_w", t + 1600, 300);
  kf("s8_w", "translateX", t + 1800, 0, "linear");
  kf("s8_w", "translateX", t + 4800, (n - 30) * cw, "linear");
  // windows stacking up
  for (let k = 0; k < 8; k++) {
    rect(`s8_stack${k}`, X + 1010 + k * 7, 150 + k * 7, 90, 110, { strokeColor: TEAL, backgroundColor: TEAL, fillStyle: "hachure", roughness: 0.3, opacity: 70 });
    pop(`s8_stack${k}`, t + 2000 + k * 350, 300);
  }
  text("s8_stackl", "17,731 sequences\nof shape 30 × 15", X + 1000, 326, 17, { color: TEAL });
  fadeIn("s8_stackl", t + 4900, 400);
  text("s8_y", "label of a window = the rul at its last cycle", X + 80, 360, 17);
  fadeIn("s8_y", t + 5200, 400);
  text("s8_test", "test engine → its last 30 cycles (zero-padded at the front if the log is shorter)", X + 80, 400, 16, { color: MUTED });
  fadeIn("s8_test", t + 5600, 400);
  text("s8_vs", "trees saw 1 row + 60 summary numbers · the lstm sees all 450 numbers, in order", X + 80, 470, 18, { color: TEAL });
  fadeIn("s8_vs", t + 6200, 500);
  t += 8400;
}

// ==================================================================== 9 · the lstm cell
t = goTo(9, t);
{
  const X = 9 * SW;
  title(9, "9 · inside an lstm cell", t, "a memory cₜ that gates decide to keep, overwrite and expose");
  const L = X + 60, top = 150;
  rect("s9_cell", L, top - 20, 600, 330, { strokeColor: TEAL, strokeWidth: 2, roundness: { type: 3 }, roughness: 0.5 });
  fadeIn("s9_cell", t + 300, 400);
  // the memory highway
  arrow("s9_c", [L - 40, top + 20], [L + 650, top + 20], { strokeColor: TEAL, strokeWidth: 3 });
  text("s9_cin", "cₜ₋₁", L - 40, top - 10, 18, { color: TEAL });
  text("s9_cout", "cₜ", L + 640, top - 10, 18, { color: TEAL });
  draw("s9_c", t + 600, 900); fadeIn("s9_cin", t + 600, 300); fadeIn("s9_cout", t + 1300, 300);
  const op = (id, x, y, s) => {
    const r = s.length > 1 ? 22 : 17, size = s.length > 1 ? 13 : 20;
    ellipse(`${id}_o`, x, y, r, r, { strokeColor: INK, backgroundColor: "#ffffff", roughness: 0.3 });
    text(`${id}_t`, s, x, y - size * 0.65, size, { align: "center" });
    return group([`${id}_o`, `${id}_t`], id);
  };
  const gate = (id, x, y, label, color) => box(id, x - 46, y - 22, 92, 44, color, label, 17);
  // forget
  op("s9_mf", L + 160, top + 20, "×"); gate("s9_gf", L + 160, top + 250, "σ  fₜ", ORANGE);
  arrow("s9_af", [L + 160, top + 226], [L + 160, top + 40], { strokeColor: ORANGE });
  // input + candidate
  op("s9_add", L + 330, top + 20, "+"); op("s9_mi", L + 330, top + 120, "×");
  gate("s9_gi", L + 270, top + 250, "σ  iₜ", BLUE); gate("s9_gc", L + 390, top + 250, "tanh c̃ₜ", BLUE);
  arrow("s9_ai", [L + 270, top + 226], [L + 318, top + 134], { strokeColor: BLUE });
  arrow("s9_ac", [L + 390, top + 226], [L + 342, top + 134], { strokeColor: BLUE });
  arrow("s9_aadd", [L + 330, top + 100], [L + 330, top + 40], { strokeColor: BLUE });
  // output
  op("s9_th", L + 510, top + 90, "tanh"); op("s9_mo", L + 510, top + 180, "×");
  gate("s9_go", L + 510, top + 270, "σ  oₜ", PURPLE);
  poly("s9_ath0", [[L + 510, top + 20], [L + 510, top + 72]], { strokeColor: TEAL, roughness: 0.3 });
  arrow("s9_ath", [L + 510, top + 108], [L + 510, top + 162], { strokeColor: TEAL });
  arrow("s9_ao", [L + 510, top + 246], [L + 510, top + 198], { strokeColor: PURPLE });
  arrow("s9_h", [L + 528, top + 180], [L + 650, top + 180], { strokeColor: PURPLE, strokeWidth: 2.5 });
  text("s9_hl", "hₜ", L + 650, top + 150, 18, { color: PURPLE });
  // input
  poly("s9_x", [[L - 40, top + 300], [L + 520, top + 300]], { strokeColor: MUTED, roughness: 0.3 });
  text("s9_xl", "[hₜ₋₁, xₜ]", L - 40, top + 306, 16, { color: MUTED });

  const seq = [
    [["s9_gf", "s9_af", "s9_mf"], 1600, "forget: fₜ = σ(W_f[hₜ₋₁, xₜ] + b_f)   how much old memory to keep", ORANGE],
    [["s9_gi", "s9_gc", "s9_ai", "s9_ac", "s9_mi"], 2900, "input: iₜ = σ(W_i[·] + b_i),   c̃ₜ = tanh(W_c[·] + b_c)   what new to write", BLUE],
    [["s9_add", "s9_aadd"], 4200, "cₜ = fₜ ⊙ cₜ₋₁ + iₜ ⊙ c̃ₜ   additive update: memory and gradients survive 30 steps", TEAL],
    [["s9_go", "s9_ao", "s9_th", "s9_ath0", "s9_ath", "s9_mo", "s9_h", "s9_hl"], 5500, "output: oₜ = σ(W_o[·] + b_o),   hₜ = oₜ ⊙ tanh(cₜ)", PURPLE],
  ];
  fadeIn("s9_x", t + 1200, 300); fadeIn("s9_xl", t + 1200, 300);
  seq.forEach(([ids, at, eq, color], i) => {
    ids.forEach((id, k) => (id.includes("_a") && !id.endsWith("_add") ? draw(id, t + at + k * 80, 400) : pop(id, t + at + k * 80, 400)));
    text(`s9_eq${i}`, eq, X + 60, 510 + i * 34, 17, { color });
    fadeIn(`s9_eq${i}`, t + at + 200, 400);
  });
  text("s9_sig", "σ squashes to (0, 1):\na gate is a soft switch", X + 780, 160, 16, { color: MUTED });
  fadeIn("s9_sig", t + 1800, 400);
  const sp = axes("s9_sp", X + 780, 380, 300, 130, [-6, 6], [0, 1], "z", "σ(z) = 1 / (1 + e⁻ᶻ)", t + 2000);
  poly("s9_sigc", Array.from({ length: 49 }, (_, i) => { const z = -6 + i / 4; return sp([z, 1 / (1 + Math.exp(-z))]); }), { strokeColor: ORANGE, strokeWidth: 2.5, roughness: 0, roundness: { type: 2 } });
  draw("s9_sigc", t + 2300, 800);
  t += 9200;
}

// ==================================================================== 10 · network + training
t = goTo(10, t);
{
  const X = 10 * SW;
  title(10, "10 · the network and its training", t, "two stacked lstm layers, then a small head on the last step");
  // unrolled chain
  const y = 150;
  for (let k = 0; k < 6; k++) {
    const x = X + 70 + k * 92, label = k === 4 ? "…" : k === 5 ? "h₃₀" : `t=${k + 1}`;
    if (k !== 4) { box(`s10_u${k}`, x, y, 64, 56, TEAL, k === 5 ? "lstm" : "lstm", 15); text(`s10_ul${k}`, label, x + 32, y + 64, 13, { align: "center", color: MUTED }); }
    else text(`s10_u${k}`, "· · ·", x + 32, y + 14, 22, { align: "center", color: MUTED });
    pop(`s10_u${k}`, t + 400 + k * 200, 350); if (k !== 4) fadeIn(`s10_ul${k}`, t + 500 + k * 200, 300);
    if (k < 5) { arrow(`s10_ua${k}`, [x + 66, y + 28], [x + 90, y + 28], { strokeColor: TEAL, strokeWidth: 1.5 }); draw(`s10_ua${k}`, t + 500 + k * 200, 200); }
  }
  text("s10_stack", "× 2 layers · 64 hidden units · dropout 0.2 between them", X + 70, y + 92, 15, { color: TEAL });
  fadeIn("s10_stack", t + 1700, 300);
  // head
  const hx = X + 640;
  const head = [["h₃₀ (64)", TEAL], ["linear 64→32", INK], ["ReLU", INK], ["dropout 0.2", MUTED], ["linear 32→1", INK], ["ŷ = rul", GREEN]];
  head.forEach(([s, color], i) => {
    box(`s10_h${i}`, hx + (i % 3) * 180, y + Math.floor(i / 3) * 80, 150, 44, color, s, 15);
    pop(`s10_h${i}`, t + 2000 + i * 220, 350);
  });
  [[0, 1], [1, 2], [3, 4], [4, 5]].forEach(([a, b], k) => {
    const ya = y + 22 + Math.floor(a / 3) * 80;
    arrow(`s10_ha${k}`, [hx + (a % 3) * 180 + 152, ya], [hx + (b % 3) * 180 - 2, ya], { strokeWidth: 1.5 });
    draw(`s10_ha${k}`, t + 2100 + k * 300, 200);
  });
  poly("s10_hwrap", [[hx + 2 * 180 + 75, y + 46], [hx + 2 * 180 + 75, y + 62], [hx - 40, y + 62], [hx - 40, y + 102], [hx - 2, y + 102]], { strokeColor: INK, strokeWidth: 1.5, roughness: 0.4 });
  draw("s10_hwrap", t + 2700, 400);
  text("s10_hf", "ŷ = W₂ · dropout(ReLU(W₁ h₃₀ + b₁)) + b₂", hx, y + 140, 18, { color: PURPLE });
  fadeIn("s10_hf", t + 3300, 400);

  // training: real per-epoch losses from the notebook
  const P = axes("s10_p", X + 90, 620, 560, 260, [1, 18], [150, 400], "epoch", "mse loss (train / val)", t + 3800);
  const tr = LOSS.map(([a], i) => [i + 1, Math.min(a, 400)]);
  const va = LOSS.map(([, b], i) => [i + 1, b]);
  poly("s10_tr", tr.map(P), { strokeColor: BLUE, strokeWidth: 2.5, roughness: 0 });
  poly("s10_va", va.map(P), { strokeColor: ORANGE, strokeWidth: 2.5, roughness: 0 });
  draw("s10_tr", t + 4200, 1800); draw("s10_va", t + 4400, 1800);
  text("s10_trl", "train", P([18, tr[17][1]])[0] + 8, P([18, tr[17][1]])[1] - 6, 14, { color: BLUE });
  text("s10_val", "validation", P([18, va[17][1]])[0] + 8, P([18, va[17][1]])[1] - 10, 14, { color: ORANGE });
  fadeIn("s10_trl", t + 6000, 300); fadeIn("s10_val", t + 6100, 300);
  text("s10_off", "epoch 1: 3,368 (off the chart)", P([1, 400])[0] + 14, P([1, 400])[1] + 2, 13, { color: BLUE });
  fadeIn("s10_off", t + 4300, 300);
  ellipse("s10_best", ...P([3, 188.4]), 8, 8, { strokeColor: GREEN, backgroundColor: GREEN, roughness: 0 });
  text("s10_bestl", "best val 188.4 @ epoch 3 → saved", P([3, 188.4])[0] + 14, P([3, 188.4])[1] + 4, 14, { color: GREEN });
  pop("s10_best", t + 6400); fadeIn("s10_bestl", t + 6500, 300);
  poly("s10_pat", [P([3, 355]), P([18, 355])], { strokeColor: RED, strokeWidth: 2, roughness: 0, arrow: true });
  text("s10_patl", "15 epochs with no improvement → stop at 18", P([7, 355])[0], P([7, 355])[1] + 6, 14, { color: RED });
  draw("s10_pat", t + 7000, 900); fadeIn("s10_patl", t + 7400, 300);
  lines("s10_opt", [["loss = mse · adam (lr 10⁻³) · batch 64", MUTED],
    ["adam: per-weight step sizes from", MUTED], ["running means of grad and grad²", MUTED]], X + 720, 400, 16, 28, t + 4600, 300);
  result("s10_res", "test rmse 12.72  (R² 0.899)", X + 720, 520, t + 8000, TEAL);
  text("s10_gain", "mae 9.54 · ¼ lower than the best tree", X + 720, 562, 16, { color: MUTED });
  fadeIn("s10_gain", t + 8500, 400);
  t += 10600;
}

// ==================================================================== 11 · blend
t = goTo(11, t);
{
  const X = 11 * SW;
  title(11, "11 · blending xgboost and the lstm", t, "different models, different mistakes");
  box("s11_x", X + 70, 120, 200, 56, ORANGE, "xgboost  ŷ_xgb", 17);
  box("s11_l", X + 70, 210, 200, 56, TEAL, "lstm  ŷ_lstm", 17);
  pop("s11_x", t + 400); pop("s11_l", t + 600);
  arrow("s11_ax", [X + 274, 148], [X + 340, 180], { strokeColor: ORANGE }); arrow("s11_al", [X + 274, 238], [X + 340, 206], { strokeColor: TEAL });
  draw("s11_ax", t + 800, 300); draw("s11_al", t + 900, 300);
  text("s11_f", "ŷ = w · ŷ_xgb + (1 − w) · ŷ_lstm", X + 350, 176, 24, { color: PURPLE });
  fadeIn("s11_f", t + 1100, 400);
  lines("s11_v", [["with error variances σ₁², σ₂² and error correlation ρ:", MUTED],
    ["σ²_blend = w²σ₁² + (1 − w)²σ₂² + 2w(1 − w) ρ σ₁σ₂", PURPLE],
    ["ρ < 1 → some mix beats the better model alone", MUTED]], X + 70, 300, 18, 36, t + 1700, 500);
  // the real curve: rmse vs w
  const P = axes("s11_p", X + 700, 590, 420, 300, [0, 1], [12.4, 16.7], "xgboost weight w", "test rmse", t + 3200);
  const curve = Array.from({ length: 51 }, (_, i) => [i / 50, blendRmse(i / 50)]);
  poly("s11_c", curve.map(P), { strokeColor: PURPLE, strokeWidth: 3, roughness: 0, roundness: { type: 2 } });
  draw("s11_c", t + 3500, 1600);
  const mark = (id, w, v, label, color, dx, dy, at) => {
    ellipse(id, ...P([w, v]), 7, 7, { strokeColor: color, backgroundColor: color, roughness: 0 });
    text(`${id}l`, label, P([w, v])[0] + dx, P([w, v])[1] + dy, 14, { color });
    pop(id, at); fadeIn(`${id}l`, at + 100, 300);
  };
  mark("s11_m0", 0, 12.72, "lstm alone 12.72", TEAL, 12, -34, t + 5200);
  mark("s11_m1", 1, 16.47, "xgboost alone 16.47", ORANGE, -150, -26, t + 5400);
  mark("s11_m5", 0.5, 13.34, "50/50: 13.34 (worse)", RED, 12, 0, t + 5800);
  mark("s11_mw", 0.144, 12.59, "w* = 0.144 → 12.59", GREEN, 14, 10, t + 6600);
  text("s11_opt", "w* = argmin_w RMSE(y, w ŷ_xgb + (1 − w) ŷ_lstm)\n(minimize_scalar on [0, 1])", X + 70, 460, 16, { color: PURPLE });
  fadeIn("s11_opt", t + 6200, 400);
  text("s11_mix", "mostly lstm, about a seventh xgboost", X + 70, 520, 17, { color: GREEN });
  fadeIn("s11_mix", t + 7000, 400);
  text("s11_q", "mse is exactly quadratic in w, so this curve is pinned by\nthe three reported scores; its minimum lands at 0.144", X + 70, 566, 14, { color: MUTED });
  fadeIn("s11_q", t + 7400, 400);
  t += 9800;
}

// ==================================================================== 12 · results
t = goTo(12, t);
{
  const X = 12 * SW;
  title(12, "12 · results", t, "test rmse in cycles (lower is better)");
  const bx = X + 360, by = 120, bh = 44, gap = 22, scale = 34;
  RESULTS.forEach(([name, v, color], i) => {
    const y = by + i * (bh + gap);
    text(`s12_n${i}`, name, bx - 16, y + 12, 17, { align: "right", color: color === GREEN ? GREEN : INK });
    rect(`s12_b${i}`, bx, y, v * scale, bh, { strokeColor: color, backgroundColor: color, fillStyle: i === RESULTS.length - 1 ? "solid" : "hachure", roughness: 0.4 });
    text(`s12_v${i}`, v.toFixed(2), bx + v * scale + 12, y + 10, 20, { color });
    fadeIn(`s12_n${i}`, t + 400 + i * 450, 300);
    grow(`s12_b${i}`, t + 500 + i * 450, 600);
    fadeIn(`s12_v${i}`, t + 900 + i * 450, 300);
  });
  text("s12_take", "the biggest single gain: letting a model read the history itself (17 → 12.7)", cx(12), 600, 18, { align: "center", color: TEAL });
  fadeIn("s12_take", t + 4200, 500);
  text("s12_r2", "best: R² 0.901 · mae 9.40 cycles", cx(12), 636, 16, { align: "center", color: GREEN });
  fadeIn("s12_r2", t + 4700, 400);
  t += 7200;
}
shot(t, camAt, 340, 1200); // hold on the last scene
const DURATION = t;

const info = writeSiteData(S, SITE_OUT, { duration: DURATION });
console.log("site data", SITE_OUT, info, "duration", DURATION, "life", LIFE);

if (process.argv.includes("--push")) {
  const r = await pushToExcalimate(S, {
    duration: DURATION, name: "turbofan rul",
    projectFile: path.join(os.homedir(), "Desktop", "turbofan-rul.json"),
    session: process.env.SESSION, preview: process.env.PREVIEW,
  });
  console.log(r.log.filter((l) => /valid|created|cleared/i.test(l)).join("\n"));
  console.log("session", r.session);
  console.log("preview", r.preview);
}
