// Builds the scroll-driven WATO navigation explainer (src/app/projects/wato-asd/explainer.tsx)
// from the real planner run in planner-data.ts, and writes explainer-data.json next to it.
//
//   node scripts/wato-explainer.mjs            write the site data only
//   node scripts/wato-explainer.mjs --push     also load it into a local Excalimate MCP server
//                                              (SESSION / PREVIEW env vars reuse a live session)
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(os.homedir(), "Desktop", "wato-nav-explainer.json");
const SITE_OUT = `${REPO}/src/app/projects/wato-asd/explainer-data.json`;
const MCP = "http://localhost:3001/mcp";

const src = fs.readFileSync(`${REPO}/src/app/projects/wato-asd/planner-data.ts`, "utf8");
const run = JSON.parse(src.slice(src.indexOf("{\"w\""), src.lastIndexOf("}") + 1));
const { w: GW, h: GH, walls, goal, frames } = run;

// ---------- palette (matches the post: ink, muted, magenta heat, green goal) ----------
const INK = "#1e1e1e", MUTED = "#868e96", FAINT = "#dee2e6";
const HEATC = "#be4bdb", ROBOT = "#1971c2", BOX = "#f08c00", GOAL = "#2f9e44", RED = "#e03131";

const els = [];
const kfs = [];
const cam = [];
let seed = 1;
const base = (o) => ({ roughness: 1, strokeWidth: 2, strokeColor: INK, backgroundColor: "transparent",
  fillStyle: "solid", opacity: 100, seed: seed++, ...o });
const rect = (id, x, y, w, h, o = {}) => els.push(base({ id, type: "rectangle", x, y, width: w, height: h, ...o }));
const ellipse = (id, cx, cy, r, o = {}) => els.push(base({ id, type: "ellipse", x: cx - r, y: cy - r, width: 2 * r, height: 2 * r, ...o }));
const diamond = (id, cx, cy, r, o = {}) => els.push(base({ id, type: "diamond", x: cx - r, y: cy - r, width: 2 * r, height: 2 * r, ...o }));
function poly(id, pts, o = {}) {
  const [x0, y0] = pts[0];
  const rel = pts.map(([x, y]) => [x - x0, y - y0]);
  const xs = rel.map((p) => p[0]), ys = rel.map((p) => p[1]);
  els.push(base({ id, type: o.arrow ? "arrow" : "line", x: x0, y: y0,
    width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys), points: rel,
    endArrowhead: o.arrow ? "arrow" : null, startArrowhead: null, ...o, arrow: undefined }));
}

// round every interior corner of a polyline with a sampled quadratic fillet of radius r
function fillet(pts, r, n = 10) {
  const q = pts.filter((p, i) => i === 0 || p[0] !== pts[i - 1][0] || p[1] !== pts[i - 1][1]);
  // drop collinear points so fillets sit only on real corners
  const c = q.filter((p, i) => {
    if (i === 0 || i === q.length - 1) return true;
    const [a, b] = [q[i - 1], q[i + 1]];
    return Math.abs((p[0] - a[0]) * (b[1] - p[1]) - (p[1] - a[1]) * (b[0] - p[0])) > 1e-6;
  });
  if (c.length < 3) return c;
  const out = [c[0]];
  for (let i = 1; i < c.length - 1; i++) {
    const [a, p, b] = [c[i - 1], c[i], c[i + 1]];
    const la = Math.hypot(a[0] - p[0], a[1] - p[1]), lb = Math.hypot(b[0] - p[0], b[1] - p[1]);
    const rr = Math.min(r, la / 2, lb / 2);
    const p1 = [p[0] + ((a[0] - p[0]) / la) * rr, p[1] + ((a[1] - p[1]) / la) * rr];
    const p2 = [p[0] + ((b[0] - p[0]) / lb) * rr, p[1] + ((b[1] - p[1]) / lb) * rr];
    for (let k = 0; k <= n; k++) {
      const t = k / n, u = 1 - t;
      out.push([u * u * p1[0] + 2 * u * t * p[0] + t * t * p2[0], u * u * p1[1] + 2 * u * t * p[1] + t * t * p2[1]]);
    }
  }
  out.push(c[c.length - 1]);
  return out.map(([x, y]) => [Math.round(x * 10) / 10, Math.round(y * 10) / 10]);
}
// same bump for small labels as scripts/lib/scene-kit.mjs
const readable = (size) => (size <= 18 ? Math.round(size * 1.25) : size <= 22 ? Math.round(size * 1.1) : size);
function text(id, str, x, y, rawSize, o = {}) {
  const size = readable(rawSize);
  const lines = str.split("\n");
  const w = Math.max(...lines.map((l) => l.length)) * size * 0.52;
  const h = lines.length * size * 1.25;
  const align = o.align ?? "left";
  const left = align === "center" ? x - w / 2 : align === "right" ? x - w : x;
  els.push(base({ id, type: "text", x: left, y, width: w, height: h, text: str, originalText: str, fontSize: size,
    fontFamily: 5, textAlign: align, verticalAlign: "top", strokeColor: o.color ?? INK, lineHeight: 1.25,
    ...o, align: undefined, color: undefined }));
}
const kf = (targetId, property, time, value, easing = "easeInOut", extra = {}) =>
  kfs.push({ targetId, property, time: Math.round(time), value, easing, ...extra });
const hidden = (id) => kf(id, "opacity", 0, 0, "step");
const fadeIn = (id, t, d = 400, to = 1) => { hidden(id); kf(id, "opacity", t, 0, "easeOut"); kf(id, "opacity", t + d, to); };
const fadeOut = (id, t, d = 300, from = 1) => { kf(id, "opacity", t, from, "easeIn"); kf(id, "opacity", t + d, 0); };
const draw = (id, t, d = 600) => { kf(id, "drawProgress", 0, 0, "step"); kf(id, "drawProgress", t, 0, "easeInOut"); kf(id, "drawProgress", t + d, 1); };
function pop(id, t, d = 450) {
  hidden(id); kf(id, "opacity", t, 0, "easeOut"); kf(id, "opacity", t + d * 0.5, 1);
  for (const p of ["scaleX", "scaleY"]) { kf(id, p, 0, 0.3, "step", { scaleOrigin: "center" }); kf(id, p, t, 0.3, "easeOutBack", { scaleOrigin: "center" }); kf(id, p, t + d, 1, "easeOutBack", { scaleOrigin: "center" }); }
}
// camera: base frame centred at (CX0, CY0), width CW0; keyframes are offsets / zoom factors
const CX0 = 600, CY0 = 340, CW0 = 1200;
function shot(t, cx, cy, width, easing = "easeInOutCubic") {
  cam.push({ property: "translateX", time: t, value: cx - CX0, easing });
  cam.push({ property: "translateY", time: t, value: cy - CY0, easing });
  cam.push({ property: "scaleX", time: t, value: width / CW0, easing });
  cam.push({ property: "scaleY", time: t, value: width / CW0, easing });
}

// =====================================================================================
// ACT 1 — the pipeline (0 – 5.6 s)
// =====================================================================================
text("t1_title", "how the robot gets to the goal", 600, 70, 52, { align: "center" });
text("t1_sub", "watonomous asd · ros 2 · c++", 600, 150, 22, { align: "center", color: MUTED });
fadeIn("t1_title", 100, 600); fadeIn("t1_sub", 450, 500);

const STAGES = [
  ["lidar", "raw scans"], ["costmap", "0.1 m grid"], ["map memory", "global map"],
  ["planner", "a* → lpa* → d* lite"], ["control", "pure pursuit"],
];
const BW = 180, BH = 86, GAP = 52, BY = 290;
const bx = (i) => 600 - (5 * BW + 4 * GAP) / 2 + i * (BW + GAP);
STAGES.forEach(([name, cap], i) => {
  const g = `pipe_${i}`;
  const hot = i === 3;
  rect(`pipe_box_${i}`, bx(i), BY, BW, BH, { roundness: { type: 3 }, groupIds: [g],
    strokeColor: hot ? HEATC : INK, strokeWidth: hot ? 3 : 2,
    backgroundColor: hot ? "#f3d9fa" : "#f8f9fa", fillStyle: hot ? "hachure" : "solid" });
  text(`pipe_lbl_${i}`, name, bx(i) + BW / 2, BY + BH / 2 - 15, 24, { align: "center", groupIds: [g] });
  text(`pipe_cap_${i}`, cap, bx(i) + BW / 2, BY + BH + 18, 18, { align: "center", color: MUTED });
  pop(g, 1000 + i * 280);
  fadeIn(`pipe_cap_${i}`, 2600 + i * 80, 400);
  if (i < 4) {
    poly(`pipe_arrow_${i}`, [[bx(i) + BW + 6, BY + BH / 2], [bx(i + 1) - 6, BY + BH / 2]], { arrow: true });
    draw(`pipe_arrow_${i}`, 1200 + i * 280, 300);
  }
});
text("t1_note", "this is the part that got rewritten three times", bx(3) + BW / 2, BY - 66, 20, { align: "center", color: HEATC });
fadeIn("t1_note", 3300, 400);
for (const p of ["scaleX", "scaleY"]) {
  kf("pipe_3", p, 3300, 1, "easeInOut", { scaleOrigin: "center" });
  kf("pipe_3", p, 3600, 1.12, "easeInOut", { scaleOrigin: "center" });
  kf("pipe_3", p, 3900, 1, "easeInOut", { scaleOrigin: "center" });
}

shot(0, 600, 340, 1200);
shot(4300, 600, 340, 1200, "easeInCubic");
shot(5300, bx(3) + BW / 2, BY + BH / 2, 360, "step"); // dive into the planner box

// =====================================================================================
// ACT 2 — a* vs d* lite on the real run (5.6 – 26 s)
// =====================================================================================
const C = 30; // px per cell
const A2X = 1500, A2Y = 250;
const PANELS = [
  { key: "a", name: "a*", note: "searches from the robot, from scratch, each step", ox: A2X, oy: A2Y },
  { key: "d", name: "d* lite", note: "from the goal; repairs only changes", ox: A2X + GW * C + 90, oy: A2Y },
];
const A2CX = A2X + (2 * GW * C + 90) / 2;
text("t2_title", "incremental replanning in a partially known environment", A2CX, A2Y - 150, 36, { align: "center" });
text("t2_legend", "■ cells searched this step     ● robot     ⚑ goal     ■ moving box", A2CX, A2Y - 95, 18, { align: "center", color: MUTED });

const T_ACT2 = 5600;
fadeIn("t2_title", T_ACT2 + 300, 500);
fadeIn("t2_legend", T_ACT2 + 700, 500);

// step timing
const T_WAVE = 9000; // frame 0 search wave
const WAVE_CHUNKS = 6, WAVE_GAP = 260;
const T_STEP1 = 12000, STEP = 720;
const stepT = (f) => (f === 0 ? T_WAVE : T_STEP1 + (f - 1) * STEP);
const LAST = frames.length - 1;
const T_END2 = stepT(LAST) + STEP + 400;



// pillars: connected groups of wall cells
const pillars = (() => {
  const left = new Set(walls.map(([x, y]) => `${x},${y}`)); const out = [];
  for (const [sx, sy] of walls) {
    if (!left.delete(`${sx},${sy}`)) continue;
    const cells = [[sx, sy]]; const st = [[sx, sy]];
    while (st.length) { const [x, y] = st.pop(); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (left.delete(`${x + dx},${y + dy}`)) { st.push([x + dx, y + dy]); cells.push([x + dx, y + dy]); } }
    const xs = cells.map((c) => c[0]), ys = cells.map((c) => c[1]);
    out.push({ cells, x: Math.min(...xs), y: Math.min(...ys), w: Math.max(...xs) - Math.min(...xs) + 1, h: Math.max(...ys) - Math.min(...ys) + 1 });
  }
  return out;
})();

// merge a list of cells into horizontal runs
function runs(cells) {
  const byRow = new Map();
  for (const [x, y] of cells) { if (!byRow.has(y)) byRow.set(y, new Set()); byRow.get(y).add(x); }
  const out = [];
  for (const [y, set] of byRow) {
    const xs = [...set].sort((a, b) => a - b);
    let s = xs[0], p = xs[0];
    for (const x of xs.slice(1).concat([Infinity])) { if (x === p + 1) { p = x; continue; } out.push([s, y, p - s + 1]); s = p = x; }
  }
  return out;
}

// ---- 3d view: orthographic camera turned (yaw) and tilted (pitch) like the foxglove panel ----
const YAW = -0.22, SY = Math.sin(YAW), CY = Math.cos(YAW);
const SINP = 0.62, COSP = 0.78; // tilt: floor squash / height scale
const S = (GW * C) / (GW * CY + GH * Math.abs(SY)); // fit the room to the old panel width
const YR_MIN = GW * SY;
const project3d = (ox, oy) => (x, y, z = 0) => {
  const xr = x * CY - y * SY, yr = x * SY + y * CY;
  return [ox + S * xr, oy + 46 + S * SINP * (yr - YR_MIN) - S * COSP * z];
};
const depth = (x, y) => x * SY + y * CY; // larger = nearer the camera
function shape(id, pts, o = {}) { poly(id, [...pts, pts[0]], { roughness: 0, strokeWidth: 1, polygon: true, ...o }); }
// visible faces of an axis-aligned prism [x0,x1]×[y0,y1]×[z0,z1]: west, south, top
function prism(P, id, [x0, y0, x1, y1], z0, z1, col, o = {}) {
  const ids = [`${id}_w`, `${id}_s`, `${id}_t`];
  shape(ids[0], [P(x0, y0, z0), P(x0, y1, z0), P(x0, y1, z1), P(x0, y0, z1)], { backgroundColor: col.side, strokeColor: col.edge, ...o });
  shape(ids[1], [P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], { backgroundColor: col.front, strokeColor: col.edge, ...o });
  shape(ids[2], [P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], { backgroundColor: col.top, strokeColor: col.edge, ...o });
  return ids;
}
const PILLAR_COL = { top: "#495057", front: "#343a40", side: "#212529", edge: "#1e1e1e" };
const BOX_COL = { top: "#ffc078", front: "#f08c00", side: "#d9480f", edge: "#c2410c" };
const SLAB_COL = { top: "#e9ecef", front: "#adb5bd", side: "#868e96", edge: "#868e96" };

const totals = {};
for (const P of PANELS) {
  const { key, ox, oy } = P;
  const gid = `g_${key}`;
  const Pj = project3d(ox, oy);
  const cell = ([x, y], z = 0) => Pj(x + 0.5, y + 0.5, z);

  // floor slab (no grid)
  const slab = prism(Pj, `${gid}_slab`, [0, 0, GW, GH], -0.45, 0, SLAB_COL, { strokeWidth: 1.5 });
  slab.forEach((id) => (els.find((e) => e.id === id).groupIds = [`${gid}_bg`]));
  text(`${gid}_name`, P.name, ox, oy - 52, 30, { color: key === "d" ? ROBOT : INK });
  text(`${gid}_note`, P.note, ox + (key === "a" ? 50 : 120), oy - 42, 16, { color: MUTED });
  [`${gid}_bg`, `${gid}_name`, `${gid}_note`].forEach((id, i) => fadeIn(id, T_ACT2 + 900 + i * 150, 500));

  // heat on the floor
  frames.forEach((fr, f) => {
    const list = fr[key].expanded;
    if (!list.length) return;
    const chunks = f === 0 ? WAVE_CHUNKS : 1;
    for (let c = 0; c < chunks; c++) {
      const part = list.slice(Math.floor((c * list.length) / chunks), Math.floor(((c + 1) * list.length) / chunks));
      const grp = `${gid}_heat_${f}_${c}`;
      runs(part).forEach(([x, y, n], j) => {
        const i = 0.07;
        shape(`${grp}_${j}`, [Pj(x + i, y + i), Pj(x + n - i, y + i), Pj(x + n - i, y + 1 - i), Pj(x + i, y + 1 - i)],
          { backgroundColor: HEATC, strokeColor: "transparent", strokeWidth: 0, groupIds: [grp] });
      });
      const t = f === 0 ? T_WAVE + c * WAVE_GAP : stepT(f) + 300;
      const off = f === 0 ? T_WAVE + chunks * WAVE_GAP + 900 : stepT(f) + 300 + STEP * 0.7;
      hidden(grp);
      kf(grp, "opacity", t, 0, "easeOut");
      kf(grp, "opacity", t + 140, 0.8, "easeInOut");
      kf(grp, "opacity", off, 0.8, "easeInOut");
      kf(grp, "opacity", off + 380, 0, "easeInOut");
    }
  });

  // paths on the floor
  frames.forEach((fr, f) => {
    const path = fr[key].path;
    if (path.length < 2) return;
    const id = `${gid}_path_${f}`;
    // d* lite searches back from the goal, so its path is drawn goal → robot
    const ordered = key === "d" ? [...path].reverse() : path;
    poly(id, fillet(ordered.map((c) => cell(c, 0.02)), S * 0.9), { strokeColor: ROBOT, strokeWidth: 3, roughness: 0, roundness: { type: 2 } });
    const on = f === 0 ? T_WAVE + WAVE_CHUNKS * WAVE_GAP + 300 : stepT(f) + 300;
    const offT = f === LAST - 1 || f === LAST ? T_END2 + 9e3 : stepT(f + 1) + 300;
    hidden(id);
    kf(id, "opacity", on, 0, "step");
    kf(id, "opacity", on + 1, 1, "step");
    kf(id, "opacity", offT, 0, "step");
    if (f === 0) draw(id, on, 900);
  });

  // unseen pillars: dashed wireframe
  pillars.forEach((pl, i) => {
    const [x0, y0, x1, y1] = [pl.x + 0.05, pl.y + 0.05, pl.x + pl.w - 0.05, pl.y + pl.h - 0.05];
    const g = { strokeStyle: "dashed", strokeColor: MUTED, strokeWidth: 1.2, groupIds: [`${gid}_ghosts`] };
    shape(`${gid}_pil_ghost_${i}_b`, [Pj(x0, y0), Pj(x1, y0), Pj(x1, y1), Pj(x0, y1)], g);
    shape(`${gid}_pil_ghost_${i}_t`, [Pj(x0, y0, 1.7), Pj(x1, y0, 1.7), Pj(x1, y1, 1.7), Pj(x0, y1, 1.7)], g);
    for (const [k, [vx, vy]] of [[x0, y1], [x1, y1], [x0, y0]].entries())
      poly(`${gid}_pil_ghost_${i}_v${k}`, [Pj(vx, vy), Pj(vx, vy, 1.7)], { roughness: 0, ...g });
  });
  fadeIn(`${gid}_ghosts`, T_ACT2 + 1500, 500);

  // solid things, drawn back to front
  const things = [];
  pillars.forEach((pl, i) => things.push({ d: depth(pl.x + pl.w / 2, pl.y + pl.h), draw: () => {
    const id = `${gid}_pil_${i}`;
    prism(Pj, id, [pl.x + 0.05, pl.y + 0.05, pl.x + pl.w - 0.05, pl.y + pl.h - 0.05], 0, 1.7, PILLAR_COL)
      .forEach((fid) => (els.find((e) => e.id === fid).groupIds = [id]));
    const seen = frames.findIndex((fr) => fr[key].known.some(([kx, ky]) => pl.cells.some(([cx, cy]) => cx === kx && cy === ky)));
    const ts = seen < 0 ? 1e9 : stepT(seen) + 250;
    hidden(id); kf(id, "opacity", ts, 0, "easeOut"); kf(id, "opacity", ts + 300, 1);
  } }));
  things.push({ d: depth(goal[0] + 0.5, goal[1] + 0.5), draw: () => {
    const id = `${gid}_goal`;
    const [bx0, by0] = cell(goal);
    const g = { groupIds: [id] };
    els.push(base({ id: `${id}_pad`, type: "ellipse", x: bx0 - 0.45 * S, y: by0 - 0.45 * S * SINP, width: 0.9 * S, height: 0.9 * S * SINP,
      backgroundColor: "#b2f2bb", strokeColor: GOAL, roughness: 0, strokeWidth: 1.5, ...g }));
    poly(`${id}_pole`, [cell(goal), cell(goal, 1.9)], { strokeColor: INK, strokeWidth: 2, roughness: 0, ...g });
    const [tx, ty] = cell(goal, 1.9);
    shape(`${id}_flag`, [[tx, ty], [tx + 0.8 * S, ty + 0.25 * S], [tx, ty + 0.5 * S]], { backgroundColor: GOAL, strokeColor: GOAL, ...g });
    pop(id, T_ACT2 + 1900);
  } });
  frames[0].boxes.forEach((b0, i) => things.push({ d: depth(b0[0] + 0.5, 4.5), draw: () => {
    const id = `${gid}_box_${i}`;
    prism(Pj, id, [b0[0] + 0.14, b0[1] + 0.14, b0[0] + 0.86, b0[1] + 0.86], 0, 0.8, BOX_COL, { strokeWidth: 1 })
      .forEach((fid) => (els.find((e) => e.id === fid).groupIds = [id]));
    pop(id, T_ACT2 + 2100 + i * 150);
    const off = (yc) => { const [a, b] = Pj(b0[0], yc), [c0, d0] = Pj(b0[0], b0[1]); return [a - c0, b - d0]; };
    for (let f = 1; f <= LAST; f++) {
      const prv = off(frames[f - 1].boxes[i][1]), cur = off(frames[f].boxes[i][1]);
      for (const [p, ax] of [["translateX", 0], ["translateY", 1]]) {
        kf(id, p, stepT(f), prv[ax], "easeInOut");
        kf(id, p, stepT(f) + 320, cur[ax], "easeInOut");
      }
    }
  } }));
  things.sort((a, b) => a.d - b.d).forEach((t) => t.draw());

  // robot: lidar ring + shadow on the floor, a short cylinder body
  const r0 = frames[0][key].robot;
  const rid = `${gid}_robot`;
  const [fx, fy] = cell(r0);
  const flat = (id, cx, cy, r, o) => els.push(base({ id, type: "ellipse", x: cx - r, y: cy - r * SINP, width: 2 * r, height: 2 * r * SINP, roughness: 0, groupIds: [rid], ...o }));
  flat(`${gid}_robot_lidar`, fx, fy, 4.5 * S, { strokeColor: ROBOT, strokeStyle: "dotted", strokeWidth: 1.2, opacity: 45 });
  flat(`${gid}_robot_shadow`, fx, fy, 0.42 * S, { backgroundColor: "#495057", strokeColor: "transparent", opacity: 35 });
  const h = 0.55 * S * COSP, rr = 0.36 * S;
  rect(`${gid}_robot_side`, fx - rr, fy - h, 2 * rr, h, { backgroundColor: "#1864ab", strokeColor: "#1864ab", roughness: 0, strokeWidth: 1, groupIds: [rid] });
  flat(`${gid}_robot_base`, fx, fy, rr, { backgroundColor: "#1864ab", strokeColor: "#1864ab", strokeWidth: 1 });
  flat(`${gid}_robot_top`, fx, fy - h, rr, { backgroundColor: "#4dabf7", strokeColor: "#1864ab", strokeWidth: 1.5 });
  pop(rid, T_ACT2 + 2400);
  for (let f = 1; f <= LAST; f++) {
    const [cx, cy] = cell(frames[f][key].robot), [px, py] = cell(frames[f - 1][key].robot);
    kf(rid, "translateX", stepT(f), px - fx, "easeInOut"); kf(rid, "translateX", stepT(f) + 320, cx - fx, "easeInOut");
    kf(rid, "translateY", stepT(f), py - fy, "easeInOut"); kf(rid, "translateY", stepT(f) + 320, cy - fy, "easeInOut");
  }

  // running total: a bar under the map + a number that ticks
  let sum = 0;
  const tot = frames.map((fr) => (sum += fr[key].expanded.length));
  totals[key] = tot;
  const barY = oy + GH * C + 70, maxW = GW * C;
  text(`${gid}_tot_lbl`, "cells searched so far", ox, barY - 2, 16, { color: MUTED });
  fadeIn(`${gid}_tot_lbl`, T_ACT2 + 1600, 400);
  const full = Math.max(...Object.values({ a: 554, l: 524, d: 119 }));
  const bw = (maxW * tot[LAST]) / full;
  rect(`${gid}_bar`, ox, barY + 26, bw, 16, { backgroundColor: HEATC, strokeColor: HEATC, roughness: 0, fillStyle: "solid" });
  hidden(`${gid}_bar`);
  kf(`${gid}_bar`, "opacity", T_WAVE, 0, "step"); kf(`${gid}_bar`, "opacity", T_WAVE + 1, 1, "step");
  let last = -1;
  tot.forEach((v, f) => {
    if (v === last) return;
    const t = f === 0 ? T_WAVE + WAVE_CHUNKS * WAVE_GAP : stepT(f) + 300;
    kf(`${gid}_bar`, "scaleX", f === 0 ? T_WAVE : t - 1, f === 0 ? 0.002 : last / tot[LAST], f === 0 ? "easeOut" : "easeOut", { scaleOrigin: "left" });
    kf(`${gid}_bar`, "scaleX", t + (f === 0 ? 0 : 260), v / tot[LAST], "easeOut", { scaleOrigin: "left" });
    last = v;
  });
  // number labels (one text per distinct value, toggled with step easing)
  const changes = [];
  tot.forEach((v, f) => { if (!changes.length || changes[changes.length - 1].v !== v) changes.push({ v, f }); });
  changes.forEach(({ v, f }, i) => {
    const id = `${gid}_num_${i}`;
    text(id, String(v), ox + maxW, barY - 10, 26, { align: "right", color: key === "d" ? ROBOT : INK });
    const on = f === 0 ? T_WAVE + 200 : stepT(f) + 300;
    const offT = i + 1 < changes.length ? (changes[i + 1].f === 0 ? T_WAVE : stepT(changes[i + 1].f) + 300) : 1e7;
    hidden(id); kf(id, "opacity", on, 0, "step"); kf(id, "opacity", on + 1, 1, "step");
    if (offT < 1e7) kf(id, "opacity", offT, 0, "step");
  });
}

// call-outs during act 2
text("c_wave", "first plan: a* floods out from the robot… d* lite floods back from the goal", A2CX, A2Y + GH * C + 150, 20, { align: "center", color: INK });
fadeIn("c_wave", T_WAVE, 400); fadeOut("c_wave", T_STEP1 - 200, 300);
text("c_steps", "now every step: the robot moves, the boxes move, the lidar sees more, and both replan", A2CX, A2Y + GH * C + 150, 20, { align: "center" });
fadeIn("c_steps", T_STEP1, 400); fadeOut("c_steps", stepT(8), 300);
text("c_repair", "d* lite only lights up where the map actually changed", A2CX, A2Y + GH * C + 150, 20, { align: "center", color: ROBOT });
fadeIn("c_repair", stepT(8) + 300, 400); fadeOut("c_repair", T_END2, 300);

shot(5301, A2CX, A2Y + 190, 1300, "step"); // hard cut while the planner box fills the frame
// gentle drift in during the step-through
shot(T_WAVE - 200, A2CX, A2Y + 190, 1300);
shot(T_STEP1, A2CX, A2Y + 200, 1250, "linear");
shot(T_END2 - 200, A2CX, A2Y + 210, 1220);

// =====================================================================================
// ACT 3 — totals (26 – 31 s)
// =====================================================================================
const A3X = 3400, A3CX = A3X + 550, A3Y = 200;
const T_ACT3 = T_END2 + 800;
text("t3_title", "total cells searched to reach the goal", A3CX, A3Y - 80, 36, { align: "center" });
fadeIn("t3_title", T_ACT3 + 200, 500);
const BARS = [
  ["a*", 554, "#adb5bd", "starts over every step"],
  ["lpa*", 524, "#ced4da", "robot moves → its costs go stale → starts over"],
  ["d* lite", 119, ROBOT, "goal never moves → keeps its work"],
];
const BARMAX = 760;
BARS.forEach(([name, v, color, note], i) => {
  const y = A3Y + 40 + i * 120;
  text(`b_name_${i}`, name, A3X + 130, y + 8, 30, { align: "right", color: i === 2 ? ROBOT : INK });
  rect(`b_bar_${i}`, A3X + 160, y, (BARMAX * v) / 554, 52, { backgroundColor: color, strokeColor: i === 2 ? "#1864ab" : MUTED, fillStyle: i === 2 ? "solid" : "hachure", roughness: 1 });
  text(`b_val_${i}`, String(v), A3X + 160 + (BARMAX * v) / 554 + 18, y + 8, 30, { color: i === 2 ? ROBOT : INK });
  text(`b_note_${i}`, note, A3X + 160, y + 60, 17, { color: MUTED });
  const t = T_ACT3 + 700 + i * 450;
  hidden(`b_bar_${i}`); kf(`b_bar_${i}`, "opacity", t, 0, "step"); kf(`b_bar_${i}`, "opacity", t + 1, 1, "step");
  kf(`b_bar_${i}`, "scaleX", 0, 0.002, "step", { scaleOrigin: "left" });
  kf(`b_bar_${i}`, "scaleX", t, 0.002, "easeOutCubic", { scaleOrigin: "left" });
  kf(`b_bar_${i}`, "scaleX", t + 800, 1, "easeOutCubic", { scaleOrigin: "left" });
  fadeIn(`b_val_${i}`, t + 650, 300);
  fadeIn(`b_note_${i}`, t + 400, 400);
  fadeIn(`b_name_${i}`, t - 150, 300);
});
text("t3_punch", "under a quarter of a*'s work", A3CX, A3Y + 410, 30, { align: "center", color: ROBOT });
fadeIn("t3_punch", T_ACT3 + 2700, 500);
shot(T_ACT3 - 100, A2CX, A2Y + 210, 1220);
shot(T_ACT3 + 600, A3CX, A3Y + 170, 1250);

// =====================================================================================
// ACT 5 — waiting for a crossing (kalman + rollout → YIELD)
// =====================================================================================
const T_ACT5 = T_ACT3 + 4600;
const A5X = 4800, A5CX = 5350, LANE = 480, CROSS = 5400;
text("t5_title", "sometimes the best move is to wait", A5CX, 30, 40, { align: "center" });
fadeIn("t5_title", T_ACT5 + 300, 500);
poly("y_lane", [[A5X, LANE], [A5X + 1100, LANE]], { strokeColor: FAINT, strokeWidth: 3, strokeStyle: "dashed" });
fadeIn("y_lane", T_ACT5 + 500, 400);
diamond("y_goal", A5X + 1100, LANE, 16, { backgroundColor: GOAL, strokeColor: GOAL });
pop("y_goal", T_ACT5 + 700);

// moving obstacle + kalman-predicted zones (grow with time ahead)
const OBS0 = [CROSS, 150];
const oid = "y_obs";
ellipse("y_obs_body", OBS0[0], OBS0[1], 28, { backgroundColor: BOX, strokeColor: "#e8590c", fillStyle: "solid", groupIds: [oid] });
[[70, 36], [140, 46], [210, 58]].forEach(([dy, r], i) =>
  ellipse(`y_pred_${i}`, OBS0[0], OBS0[1] + dy, r, { backgroundColor: "#ffe8cc", strokeColor: "#ffa94d", strokeStyle: "dashed", strokeWidth: 1.5, fillStyle: "solid", opacity: 55 - i * 12, groupIds: [oid] }));
// keep predicted zones under the body
const bodyIdx = els.findIndex((e) => e.id === "y_obs_body");
els.push(els.splice(bodyIdx, 1)[0]);
text("y_pred_lbl", "kalman-predicted zones\n(wider the further ahead)", OBS0[0] + 60, OBS0[1] + 20, 17, { color: "#e8590c" });
pop(oid, T_ACT5 + 900);
fadeIn("y_pred_lbl", T_ACT5 + 1000, 400);


// robot with its 4 s rollout
const RB0 = [A5X + 40, LANE];
const rid5 = "y_rob";
ellipse("y_rob_body", RB0[0], RB0[1], 26, { backgroundColor: ROBOT, strokeColor: "#1864ab", groupIds: [rid5] });
poly("y_roll_ok", [[RB0[0] + 34, LANE], [RB0[0] + 254, LANE]], { arrow: true, strokeColor: GOAL, strokeStyle: "dashed", strokeWidth: 2, groupIds: [rid5] });
poly("y_roll_bad", [[RB0[0] + 34, LANE], [RB0[0] + 254, LANE]], { arrow: true, strokeColor: RED, strokeStyle: "dashed", strokeWidth: 2.5, groupIds: [rid5] });
text("y_roll_lbl", "simulate next 4 s", RB0[0] + 90, LANE + 18, 16, { color: MUTED, groupIds: [rid5] });
pop(rid5, T_ACT5 + 1100);

const T_GO = T_ACT5 + 2000;
const STOP_X = CROSS - 70 - 254; // where the rollout tip first reaches the crossing zone
const v5 = 220; // px/s
const tStop = T_GO + ((STOP_X - RB0[0]) / v5) * 1000;
kf(rid5, "translateX", T_GO, 0, "easeIn");
kf(rid5, "translateX", tStop, STOP_X - RB0[0], "easeOutQuad");
// obstacle crosses the lane during the wait
const T_OBS = T_GO + 200;
kf(oid, "translateY", T_OBS, 0, "linear");
const obsEnd = T_OBS + 5200;
kf(oid, "translateY", obsEnd, 640, "linear");
// rollout colours: ok → bad while the predicted zone overlaps the rollout, back to ok after
const tBad = tStop - 250, tClear = T_OBS + 3700;
hidden("y_roll_bad");
kf("y_roll_bad", "opacity", tBad, 0, "step"); kf("y_roll_bad", "opacity", tBad + 1, 1, "step"); kf("y_roll_bad", "opacity", tClear, 0, "step");
kf("y_roll_ok", "opacity", tBad, 1, "step"); kf("y_roll_ok", "opacity", tBad + 1, 0, "step"); kf("y_roll_ok", "opacity", tClear, 1, "step");
text("y_yield", "YIELD  (v, ω) = (0, 0)", STOP_X - 40, LANE - 120, 28, { color: RED });
pop("y_yield", tStop - 100, 400); fadeOut("y_yield", tClear, 300);
fadeOut("y_pred_lbl", tClear, 300);
text("y_why", "every forward command collides inside the 4 s rollout,\nso standing still scores best", STOP_X - 160, LANE + 70, 18, { color: MUTED });
fadeIn("y_why", tStop + 200, 400); fadeOut("y_why", tClear, 300);
text("y_go", "path clear → go", STOP_X + 40, LANE - 120, 28, { color: GOAL });
pop("y_go", tClear + 100, 400);
const tArr5 = tClear + 400 + ((A5X + 1100 - 40 - STOP_X) / 300) * 1000;
kf(rid5, "translateX", tClear + 400, STOP_X - RB0[0], "easeInOut");
kf(rid5, "translateX", tArr5, A5X + 1100 - 40 - RB0[0], "easeInOut");
fadeOut("y_roll_ok", tArr5 - 400, 300);
fadeOut("y_roll_lbl", tClear + 300, 300);
shot(T_ACT5 - 200, A3CX, A3Y + 170, 1250);
shot(T_ACT5 + 500, A5CX, 330, 1250);

// =====================================================================================
// End — hold on the last scene (no zoom out)
// =====================================================================================
const T_TOTAL = tArr5 + 1500; // end of the main figure
shot(T_TOTAL, A5CX, 330, 1250, "step");
// =====================================================================================
// ACT 4 — corners & inflation: a separate figure in section 3 (own time range + place)
// =====================================================================================
const T_ACT4 = T_TOTAL + 1000;
const A4_FIRST = els.length;
const A4CX = 5280, A4Y = 0;
text("t4_title", "the robot isn't a point", A4CX, A4Y + 10, 40, { align: "center" });
fadeIn("t4_title", T_ACT4 + 300, 500);
const OB = { x: 5100, y: 230, w: 160, h: 160 }; // a 2 m box → 80 px per metre
const CORNER = [OB.x + OB.w, OB.y + OB.h];
const RBODY = 72; // 0.9 m body radius
const RF = 96; // r_f = 1.2 m
rect("inf_zone", OB.x - RF, OB.y - RF, OB.w + 2 * RF, OB.h + 2 * RF, { roundness: { type: 3, value: RF }, backgroundColor: "#e7f5ff", strokeColor: ROBOT, strokeStyle: "dashed", fillStyle: "solid", strokeWidth: 2 });
rect("inf_soft", OB.x - 28, OB.y - 28, OB.w + 56, OB.h + 56, { roundness: { type: 3, value: 28 }, backgroundColor: "#fff0f6", strokeColor: "#f783ac", strokeStyle: "dashed", fillStyle: "solid", strokeWidth: 1.5 });
rect("inf_box", OB.x, OB.y, OB.w, OB.h, { backgroundColor: "#343a40", strokeColor: INK, fillStyle: "solid" });
const GOAL4 = [5720, 120];
diamond("inf_goal", GOAL4[0], GOAL4[1], 16, { backgroundColor: GOAL, strokeColor: GOAL });
pop("inf_box", T_ACT4 + 600); pop("inf_goal", T_ACT4 + 800);
fadeIn("inf_soft", T_ACT4 + 1100, 400, 1);
text("inf_soft_lbl", "old rule: only refuse cells within 0.35 m", OB.x - 300, OB.y + OB.h + 120, 18, { color: "#c2255c" });
fadeIn("inf_soft_lbl", T_ACT4 + 1200, 400);

const BEFORE = [[4780, 480], [5180, 480], [CORNER[0] + 22, CORNER[1] + 22], [5310, 330], [5310, 170], [GOAL4[0], GOAL4[1]]];
const ANG = Array.from({ length: 19 }, (_, i) => 90 - i * 5).map((a) => (a * Math.PI) / 180);
const RA = RF + 26;
const AFTER = [[4780, CORNER[1] + RA], ...ANG.map((a) => [CORNER[0] + RA * Math.cos(a), CORNER[1] + RA * Math.sin(a)]), [CORNER[0] + RA, 140], [GOAL4[0], GOAL4[1]]];
AFTER.splice(1, 0, [CORNER[0], CORNER[1] + RA]);
AFTER.splice(2, 1); // the 90° point duplicates the one above
const BEFORE_S = fillet(BEFORE, 60);
const AFTER_S = fillet(AFTER, 70);
poly("inf_before", BEFORE_S, { strokeColor: RED, strokeWidth: 2.5, roughness: 0, roundness: { type: 2 } });
poly("inf_after", AFTER_S, { strokeColor: ROBOT, strokeWidth: 3, roughness: 0, roundness: { type: 2 } });
const T_B = T_ACT4 + 1800;
hidden("inf_before"); kf("inf_before", "opacity", T_B, 0, "step"); kf("inf_before", "opacity", T_B + 1, 1, "step");
draw("inf_before", T_B, 900);

// robot driving the "before" path
function drive(id, pts, t0, speed) {
  const [x0, y0] = pts[0];
  let t = t0;
  kf(id, "translateX", t0, 0, "linear"); kf(id, "translateY", t0, 0, "linear");
  for (let i = 1; i < pts.length; i++) {
    t += (Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) / speed) * 1000;
    kf(id, "translateX", t, pts[i][0] - x0, "linear"); kf(id, "translateY", t, pts[i][1] - y0, "linear");
  }
  return t;
}
ellipse("inf_rob1", BEFORE[0][0], BEFORE[0][1], RBODY, { backgroundColor: "#a5d8ff", strokeColor: ROBOT, fillStyle: "solid", opacity: 70 });
fadeIn("inf_rob1", T_B + 900, 300, 0.75);
text("inf_body_lbl", "body radius 0.9 m", BEFORE[0][0] - 70, BEFORE[0][1] + 82, 16, { color: ROBOT });
fadeIn("inf_body_lbl", T_B + 900, 300); fadeOut("inf_body_lbl", T_B + 1700, 300);
const hit = drive("inf_rob1", BEFORE_S.slice(0, BEFORE_S.findIndex((p) => p[0] >= BEFORE[2][0] - 2 && p[1] <= BEFORE[2][1] + 30) + 1), T_B + 1300, 260);
// crash beat: wobble + label
for (const [dt, v] of [[0, 0], [80, 0.12], [160, -0.12], [240, 0.08], [320, 0]]) kf("inf_rob1", "rotation", hit + dt, v, "linear");
text("inf_crash", "clips the corner → stuck", CORNER[0] + 70, CORNER[1] + 40, 24, { color: RED });
pop("inf_crash", hit + 50, 400);

// fix: grow the obstacle by r_f
const T_FIX = hit + 1500;
fadeOut("inf_rob1", T_FIX, 400, 0.75); fadeOut("inf_crash", T_FIX, 300); fadeOut("inf_before", T_FIX, 400);
fadeOut("inf_soft", T_FIX, 400); fadeOut("inf_soft_lbl", T_FIX, 300);
hidden("inf_zone"); kf("inf_zone", "opacity", T_FIX + 300, 0, "step"); kf("inf_zone", "opacity", T_FIX + 301, 1, "step");
for (const p of ["scaleX", "scaleY"]) {
  kf("inf_zone", p, 0, OB.w / (OB.w + 2 * RF), "step", { scaleOrigin: "center" });
  kf("inf_zone", p, T_FIX + 300, OB.w / (OB.w + 2 * RF), "easeOutCubic", { scaleOrigin: "center" });
  kf("inf_zone", p, T_FIX + 1300, 1, "easeOutCubic", { scaleOrigin: "center" });
}
text("inf_fix_lbl", "fix: grow every obstacle by r_f = 1.2 m,\nthen plan for a point (configuration space)", OB.x - 330, OB.y + OB.h + 150, 18, { color: ROBOT });
fadeIn("inf_fix_lbl", T_FIX + 900, 400);
const T_A = T_FIX + 1700;
hidden("inf_after"); kf("inf_after", "opacity", T_A, 0, "step"); kf("inf_after", "opacity", T_A + 1, 1, "step");
draw("inf_after", T_A, 1000);
ellipse("inf_rob2", AFTER[0][0], AFTER[0][1], RBODY, { backgroundColor: "#a5d8ff", strokeColor: ROBOT, fillStyle: "solid", opacity: 70 });
fadeIn("inf_rob2", T_A + 900, 300, 0.75);
const arrive4 = drive("inf_rob2", AFTER_S, T_A + 1200, 340);
text("inf_ok", "clears it ✓", GOAL4[0] - 40, GOAL4[1] + 30, 24, { color: GOAL });
pop("inf_ok", arrive4 - 150, 400);
// shift the whole act to the right of everything else, so the main figure's finale doesn't include it
const DX4 = 3000;
for (const e of els.slice(A4_FIRST)) e.x += DX4;
shot(T_ACT4, A4CX + DX4, 300, 1250, "step");
const T_INF_END = arrive4 + 1500;


// ---------------------------------------------------------------------------------
// compact data for the site's player
// ---------------------------------------------------------------------------------
{
  const r1 = (v) => (typeof v === "number" ? Math.round(v * 10) / 10 : v);
  const KEEP = ["id", "type", "x", "y", "width", "height", "strokeColor", "backgroundColor", "fillStyle", "strokeWidth",
    "strokeStyle", "roughness", "opacity", "seed", "groupIds", "roundness", "points", "endArrowhead", "text", "fontSize",
    "textAlign", "polygon"];
  const elements = els.map((e) => {
    const o = {};
    for (const k of KEEP) {
      const v = e[k];
      if (v === undefined || v === null || (Array.isArray(v) && !v.length)) continue;
      if (k === "strokeStyle" && v === "solid") continue;
      if (k === "opacity" && v === 100) continue;
      o[k] = k === "points" ? v.map(([x, y]) => [r1(x), r1(y)]) : r1(v);
    }
    return o;
  });
  const groups = new Set(els.flatMap((e) => e.groupIds ?? []));
  const byTrack = new Map();
  for (const k of kfs) {
    const key = `${k.targetId}|${k.property}`;
    if (!byTrack.has(key)) byTrack.set(key, { target: k.targetId, group: groups.has(k.targetId), property: k.property, keys: [] });
    const tr = byTrack.get(key);
    if (k.scaleOrigin && !tr.origin) tr.origin = k.scaleOrigin;
    tr.keys.push([Math.round(k.time), Math.round(k.value * 1e4) / 1e4, k.easing]);
  }
  const tracks = [...byTrack.values()].map((t) => ({ ...t, keys: t.keys.sort((a, b) => a[0] - b[0]) }));
  const camera = {};
  for (const c of cam) (camera[c.property] ??= []).push([Math.round(c.time), Math.round(c.value * 1e4) / 1e4, c.easing]);
  for (const k in camera) camera[k].sort((a, b) => a[0] - b[0]);
  fs.writeFileSync(SITE_OUT, JSON.stringify({ duration: Math.round(T_TOTAL), segments: { main: [0, Math.round(T_TOTAL)], inflation: [Math.round(T_ACT4), Math.round(T_INF_END)] }, frame: { x: CX0, y: CY0, width: CW0, aspect: 16 / 9 }, camera, elements, tracks }));
  console.log("site data", SITE_OUT, elements.length, "elements", tracks.length, "tracks");
}
if (!process.argv.includes("--push")) process.exit(0);

// ---------------------------------------------------------------------------------
// push to the server over MCP
// ---------------------------------------------------------------------------------
const headers = { "Content-Type": "application/json", Accept: "application/json, text/event-stream" };
let sid = process.env.SESSION, preview = process.env.PREVIEW;
let nextId = 1;
async function rpc(method, params, notify = false) {
  const res = await fetch(MCP, { method: "POST", headers: { ...headers, ...(sid ? { "mcp-session-id": sid } : {}) },
    body: JSON.stringify({ jsonrpc: "2.0", ...(notify ? {} : { id: nextId++ }), method, params }) });
  sid ??= res.headers.get("mcp-session-id");
  preview ??= res.headers.get("x-excalimate-preview-url");
  const body = await res.text();
  if (notify) return;
  const json = JSON.parse(body.startsWith("event:") || body.startsWith("data:") ? body.split("data: ").pop() : body);
  if (json.error) throw new Error(`${method}: ${JSON.stringify(json.error)}`);
  return json.result;
}
const call = async (name, args) => {
  const r = await rpc("tools/call", { name, arguments: args });
  const t = r.content?.map((c) => c.text).join("\n") ?? "";
  if (r.isError) throw new Error(`${name}: ${t}`);
  return t;
};

if (!sid) {
await rpc("initialize", { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "wato-gen", version: "1" } });
await rpc("notifications/initialized", {}, true);
}
console.log("elements", els.length, "keyframes", kfs.length, "camera", cam.length, "duration", T_TOTAL);
console.log(await call("clear_scene", {}));
console.log(await call("create_scene", { elements: els }));
for (let i = 0; i < kfs.length; i += 1500) console.log(await call("add_keyframes_batch", { keyframes: kfs.slice(i, i + 1500) }));
console.log(await call("set_camera_frame", { x: CX0, y: CY0, width: CW0, aspectRatio: "16:9" }));
console.log(await call("add_camera_keyframes_batch", { keyframes: cam }));
console.log(await call("set_clip_range", { start: 0, end: T_INF_END }));
console.log(await call("validate_project", {}));
for (const t of [1000, 4000, 7000, 15000, T_ACT3 + 2000, T_ACT4 + 3000, T_ACT5 + 3000, T_TOTAL - 200])
  console.log(t, (await call("items_visible_in_camera", { time: t })).slice(0, 160).replace(/\n/g, " | "));
console.log(await call("save_checkpoint", { id: "wato-nav-explainer" }));
const state = await (await fetch(preview.replace(/\/?$/, "") + "/state")).text();
const proj = JSON.parse(state);
for (const k of ["clipStart", "clipEnd", "cameraFrame", "revision", "sequence"]) delete proj[k];
proj.timeline.duration = Math.ceil(T_INF_END / 1000) * 1000;
proj.metadata.name = "wato navigation explainer";
console.log(await call("validate_project", { input: { project: proj } }));
fs.writeFileSync(OUT, JSON.stringify(proj));
console.log("session", sid);
console.log("preview", preview);
console.log("saved", OUT, state.length, "bytes");
// keep the session alive (server TTL is 30 min of inactivity)
if (process.env.KEEPALIVE) setInterval(() => call("get_timeline", {}).catch(() => {}), 10 * 60_000);
