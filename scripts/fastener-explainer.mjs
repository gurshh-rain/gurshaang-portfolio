// Builds the scroll-driven explainer for the real-time fastener monitoring post
// (src/app/projects/fastener-monitoring/explainer.tsx) and writes explainer-data.json next to it.
//
//   node scripts/fastener-explainer.mjs            write the site data only
//   node scripts/fastener-explainer.mjs --push     also load it into a local Excalimate MCP server
//                                                  and save ~/Desktop/fastener-explainer.{json,excanim}
//                                                  (SESSION / PREVIEW env vars reuse a live session)
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createScene, writeSiteData, pushToExcalimate, INK, MUTED } from "./lib/scene-kit.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SITE_OUT = `${REPO}/src/app/projects/fastener-monitoring/explainer-data.json`;

const BLUE = "#1971c2", GREEN = "#2f9e44", YELLOW = "#f08c00", PURPLE = "#9c36b5", STEEL = "#868e96";

const S = createScene();
const { rect, ellipse, poly, text, group, fadeIn, draw, pop, grow, show, shot } = S;

// ------------------------------------------------------------------ layout + camera
const SW = 1600;
const cx = (k) => k * SW + 600;
let camAt = cx(0);
function goTo(k, t) {
  shot(t - 900, camAt, 340, 1200);
  shot(t, cx(k), 340, 1200);
  camAt = cx(k);
  return t;
}
function title(k, str, t) {
  text(`s${k}_title`, str, cx(k), 28, 34, { align: "center" });
  fadeIn(`s${k}_title`, t, 500);
}
function box(id, x, y, w, h, color, label, size = 20, o = {}) {
  const b = rect(`${id}_box`, x, y, w, h, { strokeColor: color, roundness: { type: 3 }, roughness: 0.6, ...o });
  const l = text(`${id}_lbl`, label, x + w / 2, y + h / 2 - size * 0.62 * (label.split("\n").length), size,
    { align: "center", color: o.textColor ?? INK });
  return group([b, l], id);
}
const arrow = (id, a, b, o = {}) => poly(id, [a, b], { arrow: true, roughness: 0.6, ...o });
function lines(prefix, items, x, y, size, gap, t, step = 200, o = {}) {
  items.forEach((s, i) => {
    text(`${prefix}_${i}`, s, x, y + i * gap, size, o);
    fadeIn(`${prefix}_${i}`, t + i * step, 300);
  });
  return t + items.length * step;
}
/** a screw head: a steel circle with a slot */
function screw(id, x, y, r = 14) {
  const c = ellipse(`${id}_c`, x, y, r, r, { strokeColor: INK, backgroundColor: "#ced4da", roughness: 0.4, strokeWidth: 1.5 });
  const s = poly(`${id}_s`, [[x - r * 0.6, y], [x + r * 0.6, y]], { strokeWidth: 2, roughness: 0 });
  return group([c, s], id);
}

// ==================================================================== 0 · the question
{
  text("s0_title", "watching every screw on an assembly line", cx(0), 110, 44, { align: "center" });
  text("s0_sub", "a camera, a detector and a tracker, answering one question in real time", cx(0), 180, 22, { align: "center", color: MUTED });
  fadeIn("s0_title", 100, 600); fadeIn("s0_sub", 400, 500);
  const chips = [["camera frame", STEEL], ["yolov8\ndetector", BLUE], ["bytetrack\ntracker", PURPLE], ["screwed: n / m", GREEN]];
  const w = 220, gap = 60, x0 = cx(0) - (chips.length * w + (chips.length - 1) * gap) / 2;
  chips.forEach(([c, col], i) => {
    box(`s0_chip${i}`, x0 + i * (w + gap), 260, w, 84, col, c, 20);
    pop(`s0_chip${i}`, 900 + i * 300);
    if (i < chips.length - 1) {
      arrow(`s0_ca${i}`, [x0 + i * (w + gap) + w + 6, 302], [x0 + (i + 1) * (w + gap) - 6, 302]);
      draw(`s0_ca${i}`, 1050 + i * 300, 250);
    }
  });
  text("s0_q", "which screws are tightened, and which aren't yet?", cx(0), 410, 28, { align: "center" });
  fadeIn("s0_q", 2400, 500);
  // legend
  const ly = 500;
  screw("s0_ls1", cx(0) - 230, ly + 20); rect("s0_lb1", cx(0) - 252, ly - 2, 44, 44, { strokeColor: GREEN, strokeWidth: 3, roughness: 0.3 });
  text("s0_lt1", "screwed", cx(0) - 195, ly + 6, 22, { color: GREEN });
  screw("s0_ls2", cx(0) + 70, ly + 20); rect("s0_lb2", cx(0) + 48, ly - 2, 44, 44, { strokeColor: YELLOW, strokeWidth: 3, roughness: 0.3 });
  text("s0_lt2", "unscrewed", cx(0) + 105, ly + 6, 22, { color: YELLOW });
  for (const id of ["s0_ls1_c", "s0_ls1_s", "s0_lb1", "s0_lt1"]) fadeIn(id, 3000, 400);
  for (const id of ["s0_ls2_c", "s0_ls2_s", "s0_lb2", "s0_lt2"]) fadeIn(id, 3300, 400);
  shot(0, cx(0), 340, 1200);
}

// ==================================================================== 1 · dataset
let t = goTo(1, 5600);
{
  const X = SW;
  title(1, "1 · building a dataset", t);
  // footage → frames
  for (let i = 2; i >= 0; i--) {
    rect(`s1_f${i}`, X + 60 + i * 18, 120 + i * 18, 240, 150, { strokeColor: STEEL, backgroundColor: "#f8f9fa", roughness: 0.5 });
    fadeIn(`s1_f${i}`, t + 300 + (2 - i) * 150, 300);
  }
  text("s1_fl", "line footage → frames\n(s.py)", X + 216, 330, 18, { align: "center", color: MUTED });
  fadeIn("s1_fl", t + 800, 300);

  arrow("s1_a1", [X + 345, 200], [X + 440, 200]); draw("s1_a1", t + 1000, 300);
  rect("s1_ls", X + 450, 110, 330, 200, { strokeColor: BLUE, roundness: { type: 3 }, roughness: 0.6 });
  text("s1_lsl", "label studio", X + 615, 125, 22, { align: "center", color: BLUE });
  fadeIn("s1_ls", t + 1200, 300); fadeIn("s1_lsl", t + 1200, 300);
  // a frame with two labelled screws
  screw("s1_sa", X + 560, 220); screw("s1_sb", X + 680, 220);
  rect("s1_ba", X + 536, 196, 48, 48, { strokeColor: GREEN, strokeWidth: 3, roughness: 0.3 });
  rect("s1_bb", X + 656, 196, 48, 48, { strokeColor: YELLOW, strokeWidth: 3, roughness: 0.3 });
  text("s1_ta", "Screwed", X + 560, 254, 15, { align: "center", color: GREEN });
  text("s1_tb", "Unscrewed", X + 680, 254, 15, { align: "center", color: YELLOW });
  for (const id of ["s1_sa", "s1_sb"]) pop(id, t + 1500);
  draw("s1_ba", t + 1900, 400); fadeIn("s1_ta", t + 2100, 300);
  draw("s1_bb", t + 2300, 400); fadeIn("s1_tb", t + 2500, 300);

  // the pre-label loop
  arrow("s1_a2", [X + 785, 200], [X + 880, 200]); draw("s1_a2", t + 2800, 300);
  box("s1_m", X + 890, 150, 250, 100, PURPLE, "train a model", 20);
  pop("s1_m", t + 3000);
  poly("s1_loop", [[X + 1015, 255], [X + 1015, 340], [X + 615, 340], [X + 615, 316]], { arrow: true, roughness: 0.6, strokeColor: PURPLE });
  draw("s1_loop", t + 3400, 600);
  text("s1_loopl", "it pre-labels new frames, i only fix its mistakes", X + 815, 350, 16, { align: "center", color: PURPLE });
  fadeIn("s1_loopl", t + 3800, 300);

  // the split
  const ty = 430;
  lines("s1_tab", [
    "train    36 images · 258 boxes   (176 screwed / 82 unscrewed)",
    "val       8 images ·  57 boxes   ( 20 screwed / 37 unscrewed)",
  ], X + 140, ty, 20, 44, t + 4300, 300);
  text("s1_note", "tiny, but ~7 screws per image, and the model starts from pretrained weights", cx(1), ty + 120, 17, { align: "center", color: MUTED });
  fadeIn("s1_note", t + 5000, 400);
  t += 6800;
}

// ==================================================================== 2 · detector
t = goTo(2, t);
{
  const X = 2 * SW;
  title(2, "2 · yolov8 finds every screw in one pass", t);
  // the image with a grid of feature points
  const ix = X + 60, iy = 110, iw = 440, ih = 300;
  rect("s2_img", ix, iy, iw, ih, { strokeColor: STEEL, backgroundColor: "#f8f9fa", roughness: 0.5 });
  fadeIn("s2_img", t + 200, 300);
  const dots = [];
  for (let gx = 0; gx < 8; gx++) for (let gy = 0; gy < 5; gy++) {
    const id = `s2_d${gx}_${gy}`;
    ellipse(id, ix + 30 + gx * 54, iy + 30 + gy * 60, 2.5, 2.5, { strokeColor: MUTED, backgroundColor: MUTED, roughness: 0 });
    dots.push(id);
  }
  group(dots, "s2_grid"); fadeIn("s2_grid", t + 500, 400);
  // one point predicts a box: distances to the four sides
  const px = ix + 30 + 4 * 54, py = iy + 30 + 2 * 60; // (246+X, 260)
  screw("s2_sc", px, py, 22);
  pop("s2_sc", t + 900);
  ellipse("s2_pt", px, py, 5, 5, { strokeColor: PURPLE, backgroundColor: PURPLE, roughness: 0 });
  pop("s2_pt", t + 1200);
  const bx0 = px - 34, by0 = py - 34, bs = 68;
  for (const [id, a, b, lab, lx, ly] of [
    ["l", [px, py], [bx0, py], "l", bx0 - 18, py - 30],
    ["r", [px, py], [bx0 + bs, py], "r", bx0 + bs + 6, py - 30],
    ["t", [px, py], [px, by0], "t", px + 6, by0 - 26],
    ["b", [px, py], [px, by0 + bs], "b", px + 6, by0 + bs - 4],
  ]) {
    arrow(`s2_${id}`, a, b, { strokeColor: PURPLE, strokeWidth: 1.5 });
    draw(`s2_${id}`, t + 1400, 300);
    text(`s2_${id}l`, lab, lx, ly, 16, { color: PURPLE });
    fadeIn(`s2_${id}l`, t + 1600, 300);
  }
  rect("s2_box", bx0, by0, bs, bs, { strokeColor: GREEN, strokeWidth: 3, roughness: 0.3 });
  draw("s2_box", t + 1900, 500);
  text("s2_cls", "screwed 0.97", bx0, by0 - 26, 15, { color: GREEN });
  fadeIn("s2_cls", t + 2300, 300);
  text("s2_cap", "every grid point scores each class and predicts\nits distances to the box sides (l, t, r, b)", ix + iw / 2, iy + ih + 16, 16, { align: "center", color: MUTED });
  fadeIn("s2_cap", t + 2500, 400);

  // training choices
  lines("s2_ch", [
    "yolov8s, pretrained on coco",
    "960 px input: 4k shrinks 4×, not 6×,",
    "   so a screw head keeps its detail",
    "light augmentation: ±10°, flips, mosaic",
    "lr 0.005 with cosine decay",
    "early stop: best at epoch 19 of 44",
  ], X + 600, 120, 20, 44, t + 2900, 260);
  text("s2_loss", "L = 7.5 L_ciou + 0.5 L_cls + 1.5 L_dfl", X + 600, 420, 24, { color: PURPLE });
  fadeIn("s2_loss", t + 4700, 400);
  text("s2_loss2", "ciou also pulls the box centre toward the screw,\nso even a box that misses still learns which way to move", X + 600, 470, 16, { color: MUTED });
  fadeIn("s2_loss2", t + 5100, 400);
  t += 7000;
}

// ==================================================================== 3 · results
t = goTo(3, t);
{
  const X = 3 * SW;
  title(3, "3 · how good is it?", t);
  // bars
  const bx = X + 60, bw = 360, rows = [["precision", 0.970, BLUE], ["recall", 0.973, BLUE], ["map50", 0.987, GREEN], ["map50–95", 0.440, YELLOW]];
  rows.forEach(([name, v, col], i) => {
    const y = 120 + i * 80;
    text(`s3_n${i}`, name, bx, y, 18, { color: MUTED });
    rect(`s3_bg${i}`, bx, y + 28, bw, 26, { strokeColor: MUTED, roughness: 0.3 });
    rect(`s3_b${i}`, bx, y + 28, bw * v, 26, { strokeColor: col, backgroundColor: col, fillStyle: "hachure", roughness: 0.4 });
    text(`s3_v${i}`, v.toFixed(3), bx + bw + 14, y + 26, 20, { color: col });
    fadeIn(`s3_n${i}`, t + 300 + i * 500, 300); fadeIn(`s3_bg${i}`, t + 300 + i * 500, 300);
    grow(`s3_b${i}`, t + 500 + i * 500, 700);
    fadeIn(`s3_v${i}`, t + 1100 + i * 500, 300);
  });

  // why map50–95 drops: a tiny box shifted by δ
  const sx = X + 600, sy = 150, w = 130, d = 26;
  rect("s3_gt", sx, sy, w, w, { strokeColor: INK, strokeWidth: 2, roughness: 0.3 });
  rect("s3_pr", sx + d, sy, w, w, { strokeColor: YELLOW, strokeWidth: 3, roughness: 0.3, strokeStyle: "dashed" });
  text("s3_gtl", "true box, w wide", sx, sy + w + 8, 15, { color: INK });
  text("s3_prl", "prediction, shifted δ", sx + d, sy - 26, 15, { color: YELLOW });
  fadeIn("s3_gt", t + 2700, 300); fadeIn("s3_gtl", t + 2700, 300);
  draw("s3_pr", t + 3000, 500); fadeIn("s3_prl", t + 3200, 300);
  text("s3_iou", "IoU = (w − δ) / (w + δ)", X + 790, 210, 26, { color: PURPLE });
  fadeIn("s3_iou", t + 3600, 400);
  text("s3_ex", "screw ≈ 25 px, off by 4 px → 0.72", X + 790, 260, 20, { color: INK });
  fadeIn("s3_ex", t + 4000, 400);
  text("s3_ex2", "fails every threshold from 0.75 up,\nbut it's still the right screw, right state", X + 790, 300, 16, { color: MUTED });
  fadeIn("s3_ex2", t + 4400, 400);

  text("s3_conf", "55 of 57 real screws found with the right state · 1 loose called tight · 1 missed", cx(3), 470, 19, { align: "center" });
  fadeIn("s3_conf", t + 5000, 400);
  text("s3_bgn", "weak spot: 18 boxes on background (unlabelled screws, round features on the casing)", cx(3), 515, 16, { align: "center", color: MUTED });
  fadeIn("s3_bgn", t + 5400, 400);
  t += 7200;
}

// ==================================================================== 4 · tracking
t = goTo(4, t);
{
  const X = 4 * SW;
  title(4, "4 · bytetrack keeps each screw's id", t);
  const fw = 300, fh = 200, fy = 100, fx = (i) => X + 90 + i * 360;
  const labels = ["frame t", "frame t+1: a glove covers it", "frame t+2"];
  for (let i = 0; i < 3; i++) {
    rect(`s4_f${i}`, fx(i), fy, fw, fh, { strokeColor: STEEL, backgroundColor: "#f8f9fa", roughness: 0.5 });
    text(`s4_fl${i}`, labels[i], fx(i) + fw / 2, fy + fh + 10, 16, { align: "center", color: MUTED });
    screw(`s4_s${i}`, fx(i) + 130 + i * 10, fy + 100, 18);
    for (const id of [`s4_f${i}`, `s4_fl${i}`]) fadeIn(id, t + 300 + i * 1300, 300);
    pop(`s4_s${i}`, t + 500 + i * 1300);
  }
  // detections: confident, weak behind the glove, confident again
  const det = (i, conf, dashed) => {
    const x = fx(i) + 130 + i * 10, y = fy + 100;
    rect(`s4_b${i}`, x - 28, y - 28, 56, 56, { strokeColor: YELLOW, strokeWidth: 3, roughness: 0.3, ...(dashed ? { strokeStyle: "dashed", opacity: 60 } : {}) });
    text(`s4_id${i}`, `id 7 · ${conf}`, x - 28, y - 54, 15, { color: YELLOW });
  };
  det(0, "0.91"); draw("s4_b0", t + 800, 400); fadeIn("s4_id0", t + 1000, 300);
  // the glove
  const gx = fx(1) + 112, gy = fy + 88;
  rect("s4_glove", gx, gy, 110, 80, { strokeColor: "#5c7cfa", backgroundColor: "#bac8ff", roughness: 1.2, roundness: { type: 3 }, opacity: 85 });
  pop("s4_glove", t + 1900);
  det(1, "0.22"); draw("s4_b1", t + 2300, 400); fadeIn("s4_id1", t + 2500, 300);
  det(2, "0.93"); draw("s4_b2", t + 3100, 400); fadeIn("s4_id2", t + 3300, 300);

  // the steps
  lines("s4_st", [
    "1. a kalman filter predicts where each tracked box goes next",
    "2. confident detections are matched first (hungarian, cost = 1 − IoU)",
    "3. weak ones are matched only to leftover tracks: a partly hidden screw",
    "4. lost tracks wait 30 frames (~1 s), so the screw comes back as id 7",
  ], X + 110, 370, 19, 46, t + 3900, 600);
  t += 8000;
}

// ==================================================================== 5 · the count
t = goTo(5, t);
{
  const X = 5 * SW;
  title(5, "5 · the count on the line", t);
  // the casing with 14 screws in two rows
  rect("s5_case", X + 120, 110, 680, 330, { strokeColor: STEEL, backgroundColor: "#e9ecef", roughness: 0.8, roundness: { type: 3, value: 40 } });
  fadeIn("s5_case", t + 200, 400);
  const pos = [];
  for (let i = 0; i < 7; i++) pos.push([X + 190 + i * 90, 200], [X + 190 + i * 90, 350]);
  const firstTight = [0, 5, 9];
  const order = pos.map((_, i) => i).filter((i) => !firstTight.includes(i));
  const tightAt = new Map(firstTight.map((i) => [i, 0]));
  const t0 = t + 1400, step = 420;
  order.forEach((i, k) => tightAt.set(i, t0 + k * step));
  pos.forEach(([x, y], i) => {
    screw(`s5_s${i}`, x, y, 16);
    pop(`s5_s${i}`, t + 500 + i * 40, 300);
    rect(`s5_y${i}`, x - 26, y - 26, 52, 52, { strokeColor: YELLOW, strokeWidth: 3, roughness: 0.3 });
    rect(`s5_g${i}`, x - 26, y - 26, 52, 52, { strokeColor: GREEN, strokeWidth: 3, roughness: 0.3 });
    const at = tightAt.get(i);
    if (at === 0) show(`s5_g${i}`, t + 1000);
    else { show(`s5_y${i}`, t + 1000, at); pop(`s5_g${i}`, at, 300); }
  });
  // the running count
  text("s5_cl", "screwed", X + 860, 170, 22, { color: MUTED });
  fadeIn("s5_cl", t + 1000, 300);
  const counts = [3, ...order.map((_, k) => 4 + k)];
  counts.forEach((n, k) => {
    const id = `s5_n${n}`;
    text(id, `${n} / 14`, X + 860, 205, 48, { color: n === 14 ? GREEN : INK });
    const from = k === 0 ? t + 1000 : t0 + (k - 1) * step;
    show(id, from, k === counts.length - 1 ? undefined : t0 + k * step);
  });
  const end = t0 + order.length * step;
  text("s5_ok", "✓ every fastener tight", X + 860, 290, 22, { color: GREEN });
  pop("s5_ok", end + 200);

  text("s5_speed", "≈ 13 ms per 960 px frame on an rtx 3060 ti: plenty for 30 fps video", cx(5), 490, 20, { align: "center" });
  fadeIn("s5_speed", end + 700, 400);
  text("s5_code", "model.track(frame, persist=True, tracker=\"bytetrack.yaml\")", cx(5), 540, 17, { align: "center", color: PURPLE });
  fadeIn("s5_code", end + 1100, 400);
  t = end + 2600;
}

// end on the last scene: hold the camera there
shot(t, camAt, 340, 1200);
const DURATION = t;

const info = writeSiteData(S, SITE_OUT, { duration: DURATION });
console.log("site data", SITE_OUT, info, "duration", DURATION);

if (process.argv.includes("--push")) {
  const r = await pushToExcalimate(S, {
    duration: DURATION, name: "fastener monitoring explainer",
    projectFile: path.join(os.homedir(), "Desktop", "fastener-explainer.json"),
    session: process.env.SESSION, preview: process.env.PREVIEW,
  });
  console.log(r.log.filter((l) => /valid|created|cleared/i.test(l)).join("\n"));
  console.log("session", r.session);
  console.log("preview", r.preview);
}
