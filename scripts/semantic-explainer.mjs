// Builds the scroll-driven explainer for the real-time 3d semantic perception post
// (src/app/projects/semantic-perception/explainer.tsx) and writes explainer-data.json next to it.
// The numbers come from ~/ROS2/semantic_ws (config/pipeline.yaml and semantic_perception/core).
//
//   node scripts/semantic-explainer.mjs            write the site data only
//   node scripts/semantic-explainer.mjs --push     also load it into a local Excalimate MCP server
//                                                  and save ~/Desktop/semantic-explainer.{json,excanim}
//                                                  (SESSION / PREVIEW env vars reuse a live session)
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createScene, writeSiteData, pushToExcalimate, INK, MUTED } from "./lib/scene-kit.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SITE_OUT = `${REPO}/src/app/projects/semantic-perception/explainer-data.json`;

const BLUE = "#1971c2", GREEN = "#2f9e44", ORANGE = "#e8590c", YELLOW = "#f08c00", PURPLE = "#9c36b5",
  RED = "#e03131", STEEL = "#868e96", SOFT = "#f8f9fa";

const S = createScene();
const { rect, ellipse, poly, text, group, fadeIn, fadeOut, draw, pop, grow, show, shot } = S;

// ------------------------------------------------------------------ helpers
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
  const n = label.split("\n").length;
  const l = text(`${id}_lbl`, label, x + w / 2, y + h / 2 - size * 0.66 * n, size, { align: "center", color: o.textColor ?? INK });
  return group([b, l], id);
}
const arrow = (id, a, b, o = {}) => poly(id, [a, b], { arrow: true, roughness: 0.6, ...o });
function lines(prefix, items, x, y, size, gap, t, step = 260, o = {}) {
  items.forEach((s, i) => {
    const [str, color] = Array.isArray(s) ? s : [s, o.color ?? INK];
    text(`${prefix}_${i}`, str, x, y + i * gap, size, { ...o, color });
    fadeIn(`${prefix}_${i}`, t + i * step, 300);
  });
  return t + items.length * step;
}
let seed = 7;
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
/** a scatter of small dots inside a box, as one group */
function dots(id, x, y, w, h, n, color, r = 2.2) {
  const ids = [];
  for (let i = 0; i < n; i++) {
    const d = `${id}_${i}`;
    ellipse(d, x + rand() * w, y + rand() * h, r, r, { strokeColor: color, backgroundColor: color, roughness: 0, strokeWidth: 1 });
    ids.push(d);
  }
  return group(ids, id);
}
/** a rectangle rotated by `deg` about its centre */
function rotRect(id, x, y, w, h, deg, o = {}) {
  const a = (deg * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
  const pts = [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]
    .map(([px, py]) => [x + px * c - py * s, y + px * s + py * c]);
  return S.shape(id, pts, { roughness: 0.3, ...o });
}

// ==================================================================== 0 · the ros 2 graph
{
  text("s0_title", "real-time 3d semantic perception", cx(0), 70, 44, { align: "center" });
  text("s0_sub", "a lidar sweep + a camera image → a labelled 3d cloud and tracked objects, at 10 hz",
    cx(0), 134, 20, { align: "center", color: MUTED });
  fadeIn("s0_title", 100, 600); fadeIn("s0_sub", 400, 500);

  const h = 64;
  box("s0_kp", 30, 300, 180, h, STEEL, "kitti_player", 17);
  box("s0_seg", 300, 210, 240, h, BLUE, "lidar_segmentation", 17);
  box("s0_yolo", 300, 390, 240, h, ORANGE, "yolo_detector", 17);
  box("s0_fuse", 640, 300, 220, h, PURPLE, "semantic_fusion", 17);
  box("s0_trk", 950, 300, 200, h, GREEN, "tracker_3d", 17);
  pop("s0_kp", 800);
  arrow("s0_a1", [215, 315], [295, 245]); draw("s0_a1", 1100, 250);
  arrow("s0_a2", [215, 350], [295, 420]); draw("s0_a2", 1100, 250);
  text("s0_t1", "velo/points", 175, 232, 13, { color: MUTED });
  text("s0_t2", "image_raw", 180, 432, 13, { color: MUTED });
  fadeIn("s0_t1", 1200, 300); fadeIn("s0_t2", 1200, 300);
  pop("s0_seg", 1400); pop("s0_yolo", 1500);
  arrow("s0_a3", [545, 245], [635, 318]); draw("s0_a3", 1800, 250);
  arrow("s0_a4", [545, 420], [635, 350]); draw("s0_a4", 1800, 250);
  text("s0_t3", "segmented cloud", 560, 236, 13, { color: MUTED });
  text("s0_t4", "boxes + instance mask", 556, 410, 13, { color: MUTED });
  fadeIn("s0_t3", 1900, 300); fadeIn("s0_t4", 1900, 300);
  pop("s0_fuse", 2100);
  arrow("s0_a5", [865, 332], [945, 332]); draw("s0_a5", 2400, 250);
  text("s0_t5", "objects", 878, 302, 13, { color: MUTED });
  fadeIn("s0_t5", 2500, 300);
  pop("s0_trk", 2600);
  box("s0_fox", 300, 520, 850, 56, STEEL, "foxglove_bridge: every topic → ws://localhost:8765", 17, { strokeStyle: "dashed" });
  pop("s0_fox", 3000);
  text("s0_tf", "tf: calibration + gps/ins pose", 30, 380, 13, { color: MUTED });
  fadeIn("s0_tf", 3300, 300);
  shot(0, cx(0), 340, 1200);
}

// ==================================================================== 1 · preprocessing + ground
let t = goTo(1, 5400);
{
  const X = SW;
  title(1, "1 · lidar: clean the sweep, then fit the ground", t);
  const chips = [
    ["crop to the roi", "x −60…80 · y ±40 · z ±3 m"],
    ["drop ego returns", "|x| < 2.7 m, |y| < 1.2 m"],
    ["voxel downsample", "one point per 0.1 m cell"],
  ];
  chips.forEach(([a, b], i) => {
    const x = X + 60 + i * 370;
    box(`s1_ch${i}`, x, 90, 330, 50, BLUE, a, 18);
    text(`s1_cs${i}`, b, x + 165, 148, 14, { align: "center", color: MUTED });
    pop(`s1_ch${i}`, t + 300 + i * 300);
    fadeIn(`s1_cs${i}`, t + 500 + i * 300, 300);
    if (i) { arrow(`s1_ca${i}`, [x - 36, 115], [x - 4, 115]); draw(`s1_ca${i}`, t + 250 + i * 300, 200); }
  });

  // concentric zones: 8 rings from 2.7 to 80 m, 16–32 sectors each (drawn simplified)
  const ox = X + 230, oy = 430;
  const radii = [34, 70, 112, 160];
  const sectors = [8, 12, 16, 16];
  radii.forEach((r, i) => {
    ellipse(`s1_r${i}`, ox, oy, r, r, { strokeColor: STEEL, roughness: 0.3, strokeWidth: 1.5 });
    draw(`s1_r${i}`, t + 1400 + i * 200, 400);
    if (!i) return;
    const ids = [];
    for (let k = 0; k < sectors[i]; k++) {
      const a = (k / sectors[i]) * Math.PI * 2;
      const id = `s1_sp${i}_${k}`;
      poly(id, [[ox + Math.cos(a) * radii[i - 1], oy + Math.sin(a) * radii[i - 1]], [ox + Math.cos(a) * r, oy + Math.sin(a) * r]],
        { strokeColor: STEEL, strokeWidth: 1, roughness: 0 });
      ids.push(id);
    }
    group(ids, `s1_sec${i}`);
    fadeIn(`s1_sec${i}`, t + 1600 + i * 200, 300);
  });
  rect("s1_ego", ox - 8, oy - 13, 16, 26, { strokeColor: INK, backgroundColor: INK, roughness: 0.2 });
  pop("s1_ego", t + 1300);
  // one zone highlighted
  const a0 = (3 / 16) * Math.PI * 2, a1 = (4 / 16) * Math.PI * 2;
  const arc = (r, a) => [ox + Math.cos(a) * r, oy + Math.sin(a) * r];
  S.shape("s1_zone", [arc(112, a0), arc(160, a0), arc(160, (a0 + a1) / 2), arc(160, a1), arc(112, a1), arc(112, (a0 + a1) / 2)],
    { strokeColor: GREEN, backgroundColor: GREEN, fillStyle: "hachure", roughness: 0.3, strokeWidth: 2 });
  pop("s1_zone", t + 2500);
  text("s1_zl", "8 rings, 2.7 → 80 m\nfar zones are bigger", ox, oy + 172, 14, { align: "center", color: MUTED });
  fadeIn("s1_zl", t + 2300, 300);

  lines("s1_g", [
    ["every zone fits its own plane, all at once:", INK],
    ["seed: the 20 lowest points (+0.2 m)", INK],
    ["refit ×3: n = eigenvector of the smallest", PURPLE],
    ["   eigenvalue of the points' covariance", PURPLE],
    ["ground if |n · p + d| < 0.15 m", PURPLE],
    ["too steep (n_z < 0.85) or wrong height?", INK],
    ["   → fall back to a global ransac plane", INK],
    ["out: each point's height above local ground", GREEN],
  ], X + 470, 220, 16, 46, t + 2800, 380);
  t += 9200;
}

// ==================================================================== 2 · clustering + l-shape
t = goTo(2, t);
{
  const X = 2 * SW;
  title(2, "2 · lidar: objects and their boxes", t);
  // side view: height window
  const gx = X + 50, gy = 110;
  poly("s2_ground", [[gx, gy + 180], [gx + 520, gy + 180]], { strokeColor: GREEN, strokeWidth: 3, roughness: 0.4 });
  draw("s2_ground", t + 300, 400);
  dots("s2_cpts", gx + 40, gy + 120, 130, 55, 40, BLUE);
  dots("s2_ppts", gx + 240, gy + 88, 26, 88, 20, ORANGE);
  dots("s2_tpts", gx + 340, gy + 20, 150, 40, 30, STEEL);
  poly("s2_trunk", [[gx + 415, gy + 60], [gx + 415, gy + 178]], { strokeColor: STEEL, strokeWidth: 3, roughness: 0.4 });
  for (const id of ["s2_cpts", "s2_ppts", "s2_tpts", "s2_trunk"]) fadeIn(id, t + 500, 300);
  poly("s2_lo", [[gx - 10, gy + 160], [gx + 530, gy + 160]], { strokeColor: PURPLE, strokeStyle: "dashed", strokeWidth: 1.5, roughness: 0 });
  poly("s2_hi", [[gx - 10, gy + 66], [gx + 530, gy + 66]], { strokeColor: PURPLE, strokeStyle: "dashed", strokeWidth: 1.5, roughness: 0 });
  draw("s2_lo", t + 900, 400); draw("s2_hi", t + 900, 400);
  text("s2_lol", "0.2 m", gx + 534, gy + 150, 14, { color: PURPLE });
  text("s2_hil", "3.2 m", gx + 534, gy + 56, 14, { color: PURPLE });
  fadeIn("s2_lol", t + 1100, 300); fadeIn("s2_hil", t + 1100, 300);
  fadeOut("s2_tpts", t + 1500, 400, 1);
  text("s2_wl", "the window drops canopies, so a tree can't join two cars", gx, gy + 196, 14, { color: MUTED });
  fadeIn("s2_wl", t + 1600, 300);

  // bev grid
  const bx = gx, by = gy + 250, cell = 21;
  const cells = [];
  for (let i = 0; i < 24; i++) for (let j = 0; j < 7; j++) {
    const inCar = i >= 2 && i <= 8 && j >= 1 && j <= 4 && !(i >= 6 && j <= 2);
    const inPed = i >= 12 && i <= 13 && j >= 2 && j <= 3;
    if (!inCar && !inPed) continue;
    const id = `s2_c${i}_${j}`;
    rect(id, bx + i * cell, by + j * cell, cell - 2, cell - 2,
      { strokeColor: inCar ? BLUE : ORANGE, backgroundColor: inCar ? BLUE : ORANGE, fillStyle: "hachure", roughness: 0.3, strokeWidth: 1 });
    cells.push(id);
  }
  rect("s2_grid", bx, by, 24 * cell, 7 * cell, { strokeColor: STEEL, strokeWidth: 1, roughness: 0.3 });
  fadeIn("s2_grid", t + 2000, 300);
  group(cells, "s2_cells"); fadeIn("s2_cells", t + 2200, 400);
  text("s2_gl", "0.25 m bird's-eye grid · 8-connected cells = one object\n(scipy ndimage.label, ≥ 5 points)", bx, by + 7 * cell + 10, 14, { color: MUTED });
  fadeIn("s2_gl", t + 2400, 300);

  // l-shape fit: an "L" of points, candidate angles, the winner
  const lx = X + 830, ly = 250;
  const lpts = [];
  for (let k = 0; k < 14; k++) lpts.push([lx - 120 + k * 15, ly + 70 + (rand() - 0.5) * 6]);
  for (let k = 1; k < 8; k++) lpts.push([lx - 120 + (rand() - 0.5) * 6, ly + 70 - k * 15]);
  const lids = lpts.map(([x, y], k) => {
    ellipse(`s2_l${k}`, x, y, 3.5, 3.5, { strokeColor: BLUE, backgroundColor: BLUE, roughness: 0 });
    return `s2_l${k}`;
  });
  group(lids, "s2_lpts"); fadeIn("s2_lpts", t + 3000, 400);
  text("s2_ll", "lidar sees two sides of a car", lx - 130, ly + 94, 14, { color: MUTED });
  fadeIn("s2_ll", t + 3100, 300);
  [24, 46, 68].forEach((deg, i) => {
    rotRect(`s2_cand${i}`, lx - 22, ly + 13, 230, 140, deg, { strokeColor: STEEL, strokeStyle: "dashed", strokeWidth: 1.5 });
    show(`s2_cand${i}`, t + 3600 + i * 500, t + 4100 + i * 500);
  });
  rect("s2_best", lx - 126, ly - 56, 220, 132, { strokeColor: RED, strokeWidth: 3, roughness: 0.3 });
  draw("s2_best", t + 5200, 500);
  lines("s2_f", [
    ["try θ = 0°, 2°, … 88°", INK],
    ["score(θ) = Σ 1 / max(min(d₁, d₂), 0.01)", PURPLE],
    ["d = each point's distance to the nearest edge", MUTED],
    ["best θ hugs the l → the car's heading", RED],
  ], X + 680, 430, 16, 40, t + 3400, 600);
  t += 8200;
}

// ==================================================================== 3 · yolo
t = goTo(3, t);
{
  const X = 3 * SW;
  title(3, "3 · camera: yolo11 instance masks", t);
  const ix = X + 50, iy = 100, iw = 540, ih = 320;
  rect("s3_img", ix, iy, iw, ih, { strokeColor: STEEL, backgroundColor: SOFT, roughness: 0.5 });
  fadeIn("s3_img", t + 200, 300);
  poly("s3_road", [[ix, iy + 250], [ix + iw, iy + 250]], { strokeColor: STEEL, strokeWidth: 1.5, roughness: 0.5 });
  fadeIn("s3_road", t + 300, 300);
  S.shape("s3_car", [[ix + 50, iy + 250], [ix + 50, iy + 200], [ix + 90, iy + 160], [ix + 200, iy + 160], [ix + 240, iy + 200], [ix + 240, iy + 250]],
    { strokeColor: BLUE, backgroundColor: BLUE, fillStyle: "hachure", roughness: 0.5 });
  text("s3_carl", "car 0.94", ix + 50, iy + 132, 15, { color: BLUE });
  ellipse("s3_head", ix + 380, iy + 110, 14, 14, { strokeColor: ORANGE, backgroundColor: ORANGE, fillStyle: "hachure", roughness: 0.4 });
  S.shape("s3_body", [[ix + 365, iy + 126], [ix + 395, iy + 126], [ix + 400, iy + 200], [ix + 360, iy + 200]],
    { strokeColor: ORANGE, backgroundColor: ORANGE, fillStyle: "hachure", roughness: 0.4 });
  group(["s3_head", "s3_body"], "s3_person");
  ellipse("s3_w1", ix + 335, iy + 225, 25, 25, { strokeColor: YELLOW, roughness: 0.4, strokeWidth: 3 });
  ellipse("s3_w2", ix + 430, iy + 225, 25, 25, { strokeColor: YELLOW, roughness: 0.4, strokeWidth: 3 });
  poly("s3_fr", [[ix + 335, iy + 225], [ix + 380, iy + 195], [ix + 430, iy + 225]], { strokeColor: YELLOW, strokeWidth: 3, roughness: 0.4 });
  group(["s3_w1", "s3_w2", "s3_fr"], "s3_bike");
  pop("s3_car", t + 600); fadeIn("s3_carl", t + 800, 300);
  pop("s3_person", t + 1000); pop("s3_bike", t + 1200);
  text("s3_pl", "person", ix + 410, iy + 100, 15, { color: ORANGE });
  text("s3_bl", "bicycle", ix + 452, iy + 196, 15, { color: YELLOW });
  fadeIn("s3_pl", t + 1300, 300); fadeIn("s3_bl", t + 1400, 300);
  rect("s3_cyc", ix + 300, iy + 86, 162, 170, { strokeColor: GREEN, strokeWidth: 3, roughness: 0.3 });
  draw("s3_cyc", t + 3400, 500);
  text("s3_cycl", "cyclist", ix + 300, iy + 60, 18, { color: GREEN });
  fadeIn("s3_cycl", t + 3800, 300);
  fadeOut("s3_pl", t + 3600, 300); fadeOut("s3_bl", t + 3600, 300);

  lines("s3_n", [
    ["yolo11s-seg · 1248 px · conf 0.3 · apple gpu (mps)", INK],
    ["masks painted lowest → highest confidence", INK],
    ["   into one image of instance ids", INK],
    ["erode vs dilate (7×7): where they differ → 0", PURPLE],
    ["   points on a mask edge are as likely background", MUTED],
    ["coco has no cyclist: person ∩ bike ≥ 25%", GREEN],
    ["   and feet inside the bike box → one cyclist", GREEN],
    ["a bike with no rider → parked obstacle", INK],
  ], X + 640, 110, 16, 46, t + 1600, 330);
  text("s3_out", "out: /perception/detections_2d + /perception/instance_mask", cx(3), 480, 16, { align: "center", color: MUTED });
  fadeIn("s3_out", t + 4600, 400);
  t += 7400;
}

// ==================================================================== 4 · fusion
t = goTo(4, t);
{
  const X = 4 * SW;
  title(4, "4 · fusion: every lidar point votes for a mask", t);
  text("s4_proj", "p_cam = T·p  →  [u, v, w] = P·p_cam  →  pixel = (u/w, v/w)", cx(4), 84, 20, { align: "center", color: PURPLE });
  fadeIn("s4_proj", t + 300, 500);
  text("s4_projl", "T: lidar → camera from tf · P: the camera's 3×4 projection matrix", cx(4), 122, 14, { align: "center", color: MUTED });
  fadeIn("s4_projl", t + 600, 300);

  const ix = X + 50, iy = 170, iw = 500, ih = 270;
  rect("s4_img", ix, iy, iw, ih, { strokeColor: STEEL, backgroundColor: SOFT, roughness: 0.5 });
  rect("s4_wall", ix + 30, iy + 30, 440, 170, { strokeColor: STEEL, strokeStyle: "dashed", roughness: 0.4 });
  text("s4_walll", "wall behind", ix + 40, iy + 38, 14, { color: MUTED });
  for (const id of ["s4_img", "s4_wall", "s4_walll"]) fadeIn(id, t + 900, 300);
  S.shape("s4_ped", [[ix + 220, iy + 70], [ix + 280, iy + 70], [ix + 290, iy + 250], [ix + 210, iy + 250]],
    { strokeColor: ORANGE, backgroundColor: ORANGE, fillStyle: "hachure", roughness: 0.4 });
  pop("s4_ped", t + 1100);
  text("s4_pedl", "pedestrian mask", ix + 296, iy + 230, 14, { color: ORANGE });
  fadeIn("s4_pedl", t + 1200, 300);
  dots("s4_pp", ix + 226, iy + 80, 54, 160, 24, BLUE, 3);
  dots("s4_wp", ix + 50, iy + 50, 150, 140, 24, PURPLE, 3);
  dots("s4_wb", ix + 210, iy + 60, 12, 100, 5, PURPLE, 3);
  fadeIn("s4_pp", t + 1500, 400); fadeIn("s4_wp", t + 1700, 400); fadeIn("s4_wb", t + 1700, 400);

  // vote matrix: clusters × detections
  const mx = X + 600, my = 180, cw = 92, rh = 46;
  const cols = ["pedestrian", "car"];
  const rows = [["person cluster", [48, 0], 50, BLUE], ["wall cluster", [5, 0], 31, PURPLE], ["car cluster", [0, 112], 118, STEEL]];
  text("s4_mh", "vote matrix (clusters × detections)", mx, my - 4, 15, { color: MUTED });
  fadeIn("s4_mh", t + 2300, 300);
  cols.forEach((c, j) => { text(`s4_col${j}`, c, mx + 150 + j * cw + cw / 2, my + 26, 15, { align: "center", color: ORANGE }); fadeIn(`s4_col${j}`, t + 2400, 300); });
  rows.forEach(([name, v, inImg, col], i) => {
    const y = my + 56 + i * rh;
    text(`s4_rn${i}`, name, mx, y + 10, 15, { color: col });
    fadeIn(`s4_rn${i}`, t + 2500 + i * 200, 300);
    v.forEach((n, j) => {
      rect(`s4_cell${i}_${j}`, mx + 150 + j * cw, y, cw - 6, rh - 6, { strokeColor: STEEL, strokeWidth: 1, roughness: 0.3 });
      text(`s4_v${i}_${j}`, String(n), mx + 150 + j * cw + (cw - 6) / 2, y + 8, 17, { align: "center", color: n ? INK : MUTED });
      fadeIn(`s4_cell${i}_${j}`, t + 2500 + i * 200, 300); fadeIn(`s4_v${i}_${j}`, t + 2700 + i * 200, 300);
    });
    text(`s4_ratio${i}`, `${Math.max(...v)} / ${inImg}`, mx + 150 + 2 * cw + 4, y + 10, 15, { color: MUTED });
    fadeIn(`s4_ratio${i}`, t + 3300 + i * 300, 300);
  });
  text("s4_rh", "votes / points in image", mx + 150 + 2 * cw + 4, my + 26, 13, { color: MUTED });
  fadeIn("s4_rh", t + 3300, 300);
  text("s4_rule", "take the top detection if votes ≥ 3\nand votes / points in image ≥ 0.3", mx, my + 56 + 3 * rh + 10, 15, { color: PURPLE });
  fadeIn("s4_rule", t + 4400, 400);
  [[0, "✓ pedestrian", GREEN], [1, "✗ 16%", RED], [2, "✓ car", GREEN]].forEach(([i, s, c]) => {
    text(`s4_res${i}`, s, mx + 150 + 2 * cw + 84, my + 66 + i * rh, 15, { color: c });
    pop(`s4_res${i}`, t + 5000 + i * 300);
  });

  lines("s4_fb", [
    ["detection with no cluster (far person, sign on a pole)? use its frustum points, nearest depth group", INK],
    ["cluster too big for its class (person + hedge)? trim it to the masked points in a depth band", INK],
    ["nothing named it? → obstacle, or structure if > 12 m long · camera late > 0.3 s? fuse lidar-only", MUTED],
  ], X + 50, 480, 15, 38, t + 6000, 500);
  t += 9000;
}

// ==================================================================== 5 · tracking
t = goTo(5, t);
{
  const X = 5 * SW;
  title(5, "5 · tracking: kalman filter + hungarian matching", t);
  const ex = X + 220, ey = 370;
  ellipse("s5_lidar", ex, ey, 190, 190, { strokeColor: BLUE, strokeStyle: "dashed", roughness: 0.4, strokeWidth: 1.5 });
  fadeIn("s5_lidar", t + 300, 400);
  S.shape("s5_fov", [[ex + 34, ey], [ex + 390, ey - 190], [ex + 390, ey + 190]],
    { strokeColor: ORANGE, backgroundColor: ORANGE, fillStyle: "hachure", roughness: 0.6 });
  fadeIn("s5_fov", t + 500, 500, 0.35);
  rect("s5_ego", ex - 30, ey - 15, 60, 30, { strokeColor: INK, backgroundColor: INK, roughness: 0.3, roundness: { type: 3 } });
  pop("s5_ego", t + 200);
  text("s5_fovl", "camera view", ex + 270, ey + 140, 15, { color: ORANGE });
  text("s5_lidarl", "lidar: all around", ex - 170, ey + 200, 15, { color: BLUE });
  fadeIn("s5_fovl", t + 700, 300); fadeIn("s5_lidarl", t + 800, 300);

  const pathPts = [[ex + 300, ey - 20], [ex + 190, ey - 40], [ex + 80, ey - 100], [ex - 40, ey - 110]];
  const t0 = t + 1300, dt = 1000;
  pathPts.forEach(([x, y], i) => {
    const inView = i < 2;
    rect(`s5_car${i}`, x - 28, y - 14, 56, 28, { strokeColor: GREEN, strokeWidth: 3, roughness: 0.3 });
    text(`s5_cl${i}`, inView ? "car #12 · camera + lidar" : "car #12 · lidar only", x - 28, y - 40, 14, { color: GREEN });
    const end = i < pathPts.length - 1 ? t0 + (i + 1) * dt : undefined;
    show(`s5_car${i}`, t0 + i * dt, end); show(`s5_cl${i}`, t0 + i * dt, end);
    if (i) {
      const [px, py] = pathPts[i - 1];
      poly(`s5_tr${i}`, [[px, py], [x, y]], { strokeColor: GREEN, strokeStyle: "dashed", strokeWidth: 1.5, roughness: 0 });
      show(`s5_tr${i}`, t0 + i * dt);
    }
  });

  lines("s5_n", [
    ["state: [x y z yaw l w h vx vy vz] in the map frame", INK],
    ["   (gps/ins, so speeds are over the ground)", MUTED],
    ["predict: x⁻ = F x,  P⁻ = F P Fᵀ + Q", PURPLE],
    ["cost = bird's-eye distance, gated 3 m for", INK],
    ["   vehicles, 1.5 m for pedestrians / cyclists", INK],
    ["match: hungarian (scipy linear_sum_assignment)", INK],
    ["update: K = P⁻Hᵀ (H P⁻ Hᵀ + R)⁻¹", PURPLE],
    ["confirmed after 3 hits · dropped after 0.8 s", MUTED],
    ["class votes decay ×0.92; lidar-only vote = 0.05", GREEN],
    ["   → a named car stays a car out of view", GREEN],
  ], X + 640, 90, 15, 40, t + 1300, 400);
  t += 8200;
}

// ==================================================================== 6 · foxglove
t = goTo(6, t);
{
  const X = 6 * SW;
  title(6, "6 · streaming it live: my own foxglove bridge", t);
  const topics = ["/perception/semantic_cloud", "/perception/tracks/markers", "/perception/fusion/overlay"];
  topics.forEach((s, i) => {
    box(`s6_tp${i}`, X + 40, 110 + i * 74, 330, 54, STEEL, s, 15);
    pop(`s6_tp${i}`, t + 300 + i * 200);
    arrow(`s6_ta${i}`, [X + 375, 137 + i * 74], [X + 505, 211]);
    draw(`s6_ta${i}`, t + 900, 300);
  });
  box("s6_br", X + 510, 170, 230, 84, PURPLE, "foxglove_bridge\n(foxglove-sdk)", 17);
  pop("s6_br", t + 1100);
  arrow("s6_ws", [X + 745, 212], [X + 885, 212]); draw("s6_ws", t + 1400, 300);
  text("s6_wsl", "ws://localhost:8765", X + 744, 180, 14, { color: MUTED });
  fadeIn("s6_wsl", t + 1500, 300);
  box("s6_fox", X + 890, 170, 230, 84, BLUE, "foxglove", 22);
  pop("s6_fox", t + 1600);

  lines("s6_n", [
    ["the ready-made bridge needed a newer ros build than my env, so i wrote one", MUTED],
    ["each topic is advertised with its full ros2msg schema", INK],
    ["messages go out as raw cdr bytes: no python deserialisation", INK],
    ["a ros subscription exists only while foxglove watches that topic", INK],
    ["latched /tf_static is replayed for anyone who joins late", INK],
    ["cyclone dds moves a 2 mb cloud in 31 ms (fast dds: 61 ms)", GREEN],
  ], X + 60, 360, 16, 44, t + 2000, 400);
  t += 6400;
}

// ==================================================================== 7 · results
t = goTo(7, t);
{
  const X = 7 * SW;
  title(7, "7 · results on a real kitti drive (154 frames)", t);
  const bx = X + 60, bw = 380;
  const rows = [
    ["objects found", 0.994, "99.4%", BLUE],
    ["found and named", 0.970, "97.0%", BLUE],
    ["class per frame", 0.855, "85.5%", YELLOW],
    ["class per track", 0.973, "97.3%", GREEN],
  ];
  rows.forEach(([name, v, lab, col], i) => {
    const y = 100 + i * 78;
    text(`s7_n${i}`, name, bx, y, 18, { color: MUTED });
    rect(`s7_bg${i}`, bx, y + 28, bw, 24, { strokeColor: MUTED, roughness: 0.3 });
    rect(`s7_b${i}`, bx, y + 28, bw * v, 24, { strokeColor: col, backgroundColor: col, fillStyle: "hachure", roughness: 0.4 });
    text(`s7_v${i}`, lab, bx + bw + 14, y + 26, 20, { color: col });
    fadeIn(`s7_n${i}`, t + 300 + i * 450, 300); fadeIn(`s7_bg${i}`, t + 300 + i * 450, 300);
    grow(`s7_b${i}`, t + 500 + i * 450, 700);
    fadeIn(`s7_v${i}`, t + 1100 + i * 450, 300);
  });
  text("s7_why", "the track's class vote fixes most per-frame\nmistakes (a cyclist whose bike yolo missed)", bx, 420, 15, { color: MUTED });
  fadeIn("s7_why", t + 2600, 400);
  text("s7_more", "0.45 m mean centre error · 8 id switches\n0.81 m/s velocity error on moving objects", bx, 500, 16, { color: INK });
  fadeIn("s7_more", t + 3000, 400);

  const lx = X + 640, ly = 140, scale = 4.2;
  text("s7_lh", "ms per frame on an apple silicon mac", lx, ly - 40, 17, { color: MUTED });
  fadeIn("s7_lh", t + 3400, 300);
  let x = lx;
  [["lidar", 28, BLUE], ["yolo", 45, ORANGE], ["fusion", 14, PURPLE], ["track", 7, GREEN]].forEach(([n, ms, col], i) => {
    const w = ms * scale;
    rect(`s7_l${i}`, x, ly, w, 44, { strokeColor: col, backgroundColor: col, fillStyle: "hachure", roughness: 0.4 });
    text(`s7_ll${i}`, `${n}\n${ms}`, x + w / 2, ly + 52 + (i === 3 ? 40 : 0), 14, { align: "center", color: col });
    grow(`s7_l${i}`, t + 3700 + i * 400, 400);
    fadeIn(`s7_ll${i}`, t + 3900 + i * 400, 300);
    x += w + 2;
  });
  text("s7_e2e", "≈ 117 ms from sensor reading to published tracks", lx, ly + 150, 18, { color: INK });
  fadeIn("s7_e2e", t + 5500, 400);
  text("s7_hz", "every topic keeps up with the 10 hz sensors", lx, ly + 194, 17, { color: GREEN });
  fadeIn("s7_hz", t + 5900, 400);
  t += 8000;
}

shot(t, camAt, 340, 1200);
const DURATION = t;

const info = writeSiteData(S, SITE_OUT, { duration: DURATION });
console.log("site data", SITE_OUT, info, "duration", DURATION);

if (process.argv.includes("--push")) {
  const r = await pushToExcalimate(S, {
    duration: DURATION, name: "semantic perception explainer",
    projectFile: path.join(os.homedir(), "Desktop", "semantic-explainer.json"),
    session: process.env.SESSION, preview: process.env.PREVIEW,
  });
  console.log(r.log.filter((l) => /valid|created|cleared/i.test(l)).join("\n"));
  console.log("session", r.session);
  console.log("preview", r.preview);
}
