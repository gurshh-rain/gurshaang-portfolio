// Builds the scroll-driven pipeline figure for the rl robotic arm post
// (src/app/projects/rl-arm/pipeline.tsx) and writes pipeline-data.json next to it.
//
//   node scripts/rl-arm-explainer.mjs            write the site data only
//   node scripts/rl-arm-explainer.mjs --push     also load it into a local Excalimate MCP server
//                                                and save ~/Desktop/rl-arm-pipeline.{json,excanim}
//                                                (SESSION / PREVIEW env vars reuse a live session)
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createScene, writeSiteData, pushToExcalimate, INK, MUTED } from "./lib/scene-kit.mjs";

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SITE_OUT = `${REPO}/src/app/projects/rl-arm/pipeline-data.json`;

const BLUE = "#1971c2", ORANGE = "#e8590c", GREEN = "#2f9e44", RED = "#e03131", PURPLE = "#9c36b5";
const STEEL = "#495057", ON_STEEL = "#dee2e6";

const S = createScene();
const { rect, ellipse, poly, text, group, kf, fadeIn, fadeOut, draw, pop, grow, shot } = S;

// ------------------------------------------------------------------ layout + camera
const SW = 1600; // scene spacing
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
  const l = text(`${id}_lbl`, label, x + w / 2, y + h / 2 - size * 0.62, size, { align: "center", color: o.textColor ?? INK });
  return group([b, l], id);
}
const arrow = (id, a, b, o = {}) => poly(id, [a, b], { arrow: true, roughness: 0.6, ...o });
function lines(prefix, items, x, y, size, gap, t, step = 160, o = {}) {
  items.forEach((s, i) => {
    text(`${prefix}_${i}`, s, x, y + i * gap, size, o);
    fadeIn(`${prefix}_${i}`, t + i * step, 300);
  });
  return t + items.length * step;
}

// ==================================================================== 0 · title
{
  text("s0_title", "teaching a two-joint arm to get back up", cx(0), 130, 46, { align: "center" });
  text("s0_sub", "the full pipeline, from cad to a microcontroller", cx(0), 200, 22, { align: "center", color: MUTED });
  fadeIn("s0_title", 100, 600); fadeIn("s0_sub", 400, 500);
  const chips = ["model", "rl loop", "sense · act", "reward", "ppo", "randomize", "checkpoint", "deploy"];
  const w = 136, gap = 8, x0 = cx(0) - (chips.length * w + (chips.length - 1) * gap) / 2;
  chips.forEach((c, i) => {
    box(`s0_chip${i}`, x0 + i * (w + gap), 290, w, 56, i % 2 ? BLUE : ORANGE, `${i + 1} · ${c}`, 13);
    pop(`s0_chip${i}`, 900 + i * 150);
    if (i < chips.length - 1) { arrow(`s0_ca${i}`, [x0 + i * (w + gap) + w, 318], [x0 + (i + 1) * (w + gap), 318], { strokeWidth: 1.5 }); draw(`s0_ca${i}`, 1000 + i * 150, 200); }
  });
  text("s0_goal", "goal: a robot knocked onto its side uses its own arm to lever itself back upright", cx(0), 420, 20, { align: "center", color: MUTED });
  fadeIn("s0_goal", 2300, 500);
  shot(0, cx(0), 340, 1200);
}

// ==================================================================== 1 · model
let t = goTo(1, 4600);
{
  const X = SW;
  title(1, "1 · solidworks → urdf → mujoco", t);
  box("s1_pa", X + 30, 90, 350, 440, ORANGE, "", 1);
  box("s1_pb", X + 440, 90, 340, 440, MUTED, "", 1);
  box("s1_pc", X + 840, 90, 340, 440, BLUE, "", 1);
  text("s1_ha", "solidworks", X + 205, 105, 22, { align: "center", color: ORANGE });
  text("s1_hb", "urdf (xml)", X + 610, 105, 22, { align: "center" });
  text("s1_hc", "mujoco (mjcf)", X + 1010, 105, 22, { align: "center", color: BLUE });
  ["s1_pa", "s1_ha"].forEach((id) => fadeIn(id, t + 200, 400));

  // the cad assembly as a kinematic tree: links joined by revolute joints
  const links = [["base_link · 137 g", 160], ["lower_arm · 55 g", 290], ["upper_arm · 70 g", 420]];
  links.forEach(([name, y], i) => {
    box(`s1_k${i}`, X + 85, y, 240, 50, ORANGE, name, 18);
    pop(`s1_k${i}`, t + 500 + i * 450);
    if (i) {
      arrow(`s1_kj${i}`, [X + 205, y - 76], [X + 205, y - 4], { strokeColor: ORANGE });
      draw(`s1_kj${i}`, t + 350 + i * 450, 300);
      text(`s1_kl${i}`, `${i === 1 ? "lower_link" : "upper_link"}\nrevolute ±90°`, X + 215, y - 66, 13, { color: MUTED });
      fadeIn(`s1_kl${i}`, t + 450 + i * 450, 300);
    }
  });
  text("s1_kn", "mesh + mass + inertia per link", X + 205, 486, 14, { align: "center", color: MUTED });
  fadeIn("s1_kn", t + 1500, 300);

  arrow("s1_ab", [X + 385, 310], [X + 435, 310]); draw("s1_ab", t + 1600, 300);
  ["s1_pb", "s1_hb"].forEach((id) => fadeIn(id, t + 1700, 400));
  const xml = ['<link name="base_link">', "  mass 0.137 kg, inertia", '<joint name="lower_link"', '       type="revolute">',
    "  limit ±π/2  (±90°)", '<link name="lower_arm">', '<joint name="upper_link" …>', '<link name="upper_arm">'];
  lines("s1_x", xml, X + 465, 160, 16, 40, t + 1900, 150, { color: INK });

  arrow("s1_bc", [X + 785, 310], [X + 835, 310]); draw("s1_bc", t + 3200, 300);
  ["s1_pc", "s1_hc"].forEach((id) => fadeIn(id, t + 3300, 400));
  const mj = ["+ free joint (can fall, roll)", "+ joint damping", "+ position servos", "+ floor friction",
    "+ box collider for the base", "− off-diag inertia (< 3e-6)"];
  lines("s1_j", mj, X + 865, 165, 16, 48, t + 3500, 180, { color: INK });

  text("s1_math", "origin shift:   c′ = c − p_j ,   p_j = (1.294, −0.934, 0.682) m", cx(1), 560, 22, { align: "center", color: PURPLE });
  fadeIn("s1_math", t + 4800, 500);
  text("s1_note", "every part re-centred on the first joint, checked in rviz before any training", cx(1), 600, 16, { align: "center", color: MUTED });
  fadeIn("s1_note", t + 5200, 400);
  t += 6800;
}

// ==================================================================== 2 · rl loop
t = goTo(2, t);
{
  const X = 2 * SW;
  title(2, "2 · the task as an rl problem", t);
  box("s2_pi", X + 120, 110, 300, 150, BLUE, "policy  π(a | s)", 26);
  box("s2_env", X + 780, 110, 300, 150, ORANGE, "", 1);
  text("s2_envl", "mujoco env", X + 930, 122, 24, { align: "center" });
  text("s2_envd", "drops onto 1 of 4 sides\nat a random heading", X + 930, 172, 16, { align: "center", color: MUTED });
  pop("s2_pi", t + 300); pop("s2_env", t + 500);
  for (const id of ["s2_envl", "s2_envd"]) fadeIn(id, t + 600, 400);

  arrow("s2_act", [X + 425, 150], [X + 775, 150], { strokeColor: BLUE, strokeWidth: 2.5 });
  arrow("s2_obs", [X + 775, 220], [X + 425, 220], { strokeColor: ORANGE, strokeWidth: 2.5 });
  text("s2_actl", "action aₜ", cx(2), 116, 20, { align: "center", color: BLUE });
  text("s2_obsl", "next state sₜ₊₁ ,  reward rₜ", cx(2), 230, 20, { align: "center", color: ORANGE });
  // the loop, a few times: the action arrow draws toward mujoco, and as it fades the state /
  // reward arrow draws back toward the policy. on the last pass both stay.
  const CYCLES = 3, PERIOD = 1400, DRAW = 500, FADE_AT = 700, FADE = 400;
  const pulse = (id, starts) => starts.forEach((s0, k) => {
    const last = k === starts.length - 1;
    if (k === 0) { kf(id, "opacity", 0, 0, "step"); kf(id, "drawProgress", 0, 0, "step"); }
    kf(id, "opacity", s0 - 1, 0, "step"); kf(id, "opacity", s0, 1, "step");
    kf(id, "drawProgress", s0, 0, "easeInOut"); kf(id, "drawProgress", s0 + DRAW, 1, "step");
    if (last) return;
    kf(id, "opacity", s0 + FADE_AT, 1, "easeIn"); kf(id, "opacity", s0 + FADE_AT + FADE, 0, "step");
    kf(id, "drawProgress", s0 + FADE_AT + FADE + 1, 0, "step");
  });
  const actStarts = Array.from({ length: CYCLES }, (_, k) => t + 900 + k * PERIOD);
  pulse("s2_act", actStarts);
  pulse("s2_obs", actStarts.map((s0) => s0 + FADE_AT));
  fadeIn("s2_actl", t + 1100, 300); fadeIn("s2_obsl", t + 900 + FADE_AT + 200, 300);

  text("s2_J", "J(π) = E[ Σₜ γᵗ rₜ ]", cx(2), 290, 36, { align: "center", color: PURPLE });
  text("s2_Jl", "find the policy that maximizes the expected discounted return", cx(2), 340, 18, { align: "center", color: MUTED });
  fadeIn("s2_J", t + 2400, 500); fadeIn("s2_Jl", t + 2700, 400);

  // how much a reward t steps ahead counts: γ^t
  const base = 590, hmax = 150, bw = 36;
  for (let i = 0; i <= 12; i++) {
    const v = 0.995 ** (i * 50), bx = X + 222 + i * 60;
    rect(`s2_bar${i}`, bx, base - hmax * v, bw, hmax * v, { backgroundColor: PURPLE, strokeColor: PURPLE, fillStyle: "hachure", roughness: 0.5 });
    grow(`s2_bar${i}`, t + 3300 + i * 90, 500, "bottom");
  }
  text("s2_b0", "t = 0", X + 240, base + 6, 14, { align: "center", color: MUTED });
  text("s2_b1", "600 steps ahead", X + 960, base + 6, 14, { align: "center", color: MUTED });
  text("s2_bl", "weight γᵗ", X + 140, base - hmax - 4, 16, { align: "center", color: PURPLE });
  for (const id of ["s2_b0", "s2_b1", "s2_bl"]) fadeIn(id, t + 3300, 400);
  text("s2_cap", "γ = 0.995  →  horizon 1/(1−γ) = 200 steps ≈ 4 s   ·   Δt = 0.02 s,  625 steps = 12.5 s per episode", cx(2), 626, 17, { align: "center" });
  fadeIn("s2_cap", t + 4700, 500);
  t += 7000;
}

// ==================================================================== 3/4 · observe + act
t = goTo(3, t);
{
  const X = 3 * SW;
  title(3, "3 · what it sees   →   4 · what it controls", t);
  text("s3_head", "s ∈ ℝ¹³  —  only what the real robot can measure", cx(3), 84, 18, { align: "center", color: MUTED });
  fadeIn("s3_head", t + 200, 400);
  const groups = [[3, BLUE, "R⊤ẑ up"], [3, PURPLE, "ω gyro"], [2, ORANGE, "q*"], [1, MUTED, "t/T"], [4, GREEN, "fall side"]];
  const cw = 54, cg = 6, x0 = cx(3) - (13 * (cw + cg) - cg) / 2;
  let c = 0;
  groups.forEach(([n, color, label], gi) => {
    const gx0 = x0 + c * (cw + cg);
    for (let k = 0; k < n; k++, c++) {
      rect(`s3_c${c}`, x0 + c * (cw + cg), 116, cw, 44, { strokeColor: color, backgroundColor: color, fillStyle: "hachure", roughness: 0.5 });
      pop(`s3_c${c}`, t + 400 + c * 70, 350);
    }
    const gx1 = x0 + c * (cw + cg) - cg;
    poly(`s3_br${gi}`, [[gx0, 170], [gx0, 176], [gx1, 176], [gx1, 170]], { strokeColor: color, roughness: 0 });
    text(`s3_gl${gi}`, n > 1 ? `${label} (${n})` : label, (gx0 + gx1) / 2, 182, 15, { align: "center", color });
    fadeIn(`s3_br${gi}`, t + 1400 + gi * 150, 300); fadeIn(`s3_gl${gi}`, t + 1400 + gi * 150, 300);
  });
  text("s3_imu", "imu on the base gives up + gyro · servos have no encoders, so it sees its own last targets", cx(3), 212, 15, { align: "center", color: MUTED });
  fadeIn("s3_imu", t + 2300, 400);

  arrow("s3_a1", [cx(3), 240], [cx(3), 280]); draw("s3_a1", t + 2600, 300);
  box("s3_pi", cx(3) - 70, 284, 140, 50, BLUE, "π", 26); pop("s3_pi", t + 2800);
  arrow("s3_a2", [cx(3), 338], [cx(3), 372]); draw("s3_a2", t + 3000, 300);
  for (let k = 0; k < 2; k++) {
    rect(`s3_act${k}`, cx(3) - 57 + k * 60, 376, 54, 40, { strokeColor: BLUE, backgroundColor: BLUE, fillStyle: "hachure", roughness: 0.5 });
    pop(`s3_act${k}`, t + 3200 + k * 100, 350);
  }
  text("s3_actl", "a ∈ [−1, 1]²", cx(3) + 80, 384, 20, { color: BLUE }); fadeIn("s3_actl", t + 3400, 300);

  text("s3_m1", "q*_des = q_min + ½ (a + 1)(q_max − q_min)", X + 50, 450, 20, { color: PURPLE });
  text("s3_m2", "q*ₜ₊₁ = q*ₜ + clip(q*_des − q*ₜ ,  ±0.04)", X + 50, 492, 20, { color: PURPLE });
  text("s3_m3", "direct joint targets: no scripted push-up,\nno demonstrations — only the reward", X + 50, 548, 17, { color: MUTED });
  fadeIn("s3_m1", t + 3700, 400); fadeIn("s3_m2", t + 4100, 400); fadeIn("s3_m3", t + 4500, 400);

  // rate limit plot
  const ox = X + 720, oy = 630;
  arrow("s3_ax", [ox, oy], [ox + 420, oy], { strokeWidth: 1.5, strokeColor: MUTED });
  arrow("s3_ay", [ox, oy], [ox, oy - 200], { strokeWidth: 1.5, strokeColor: MUTED });
  text("s3_axl", "time", ox + 420, oy + 4, 14, { align: "right", color: MUTED });
  text("s3_ayl", "joint target", ox + 8, oy - 200, 14, { color: MUTED });
  for (const id of ["s3_ax", "s3_ay", "s3_axl", "s3_ayl"]) fadeIn(id, t + 4200, 400);
  poly("s3_want", [[ox, oy - 20], [ox + 60, oy - 20], [ox + 60, oy - 170], [ox + 400, oy - 170]], { strokeColor: MUTED, strokeStyle: "dashed", roughness: 0 });
  poly("s3_got", [[ox, oy - 20], [ox + 60, oy - 20], [ox + 210, oy - 170], [ox + 400, oy - 170]], { strokeColor: ORANGE, strokeWidth: 3, roughness: 0 });
  draw("s3_want", t + 4500, 600); draw("s3_got", t + 4900, 900);
  text("s3_wl", "asked for", ox + 300, oy - 196, 14, { color: MUTED });
  text("s3_gl", "≤ 0.04 rad / step\n= 2 rad/s (an mg995's pace)", ox + 180, oy - 90, 15, { color: ORANGE });
  fadeIn("s3_wl", t + 4900, 300); fadeIn("s3_gl", t + 5600, 400);
  t += 7000;
}

// ==================================================================== 5 · reward
t = goTo(4, t);
{
  const X = 4 * SW;
  title(4, "5 · the reward", t);
  text("s4_head", "paid every 0.02 s:   rₜ = Σ terms", cx(4), 84, 18, { align: "center", color: MUTED });
  fadeIn("s4_head", t + 200, 400);
  const pos = [["u", "upright score 0…1"], ["+10·Δu", "net progress"], ["+3·u·v", "arm vertical"], ["+2·u·h", "joints home"],
    ["+5·stable", "held upright"], ["+0.1·tip", "lever on floor"]];
  const neg = [["−5·jump", "height > 0.25 m"], ["−0.01·spin", "‖ω‖²"], ["−0.005‖a‖²", "small actions"],
    ["−0.01‖Δa‖²", "smooth actions"], ["−u⁴‖Δq*‖²", "no chatter"]];
  const row = (items, y, w, color, prefix, t0) => {
    const gap = 14, x0 = cx(4) - (items.length * w + (items.length - 1) * gap) / 2;
    items.forEach(([m, cap], i) => {
      const x = x0 + i * (w + gap);
      const b = rect(`${prefix}${i}_b`, x, y, w, 70, { strokeColor: color, roundness: { type: 3 }, roughness: 0.6 });
      const tm = text(`${prefix}${i}_m`, m, x + w / 2, y + 9, 22, { align: "center", color });
      const tc = text(`${prefix}${i}_c`, cap, x + w / 2, y + 42, 13, { align: "center", color: MUTED });
      pop(group([b, tm, tc], `${prefix}${i}`), t0 + i * 220);
    });
  };
  row(pos, 116, 172, GREEN, "s4_p", t + 500);
  row(neg, 206, 206, RED, "s4_n", t + 2000);

  // the chatter fix: u^4 keeps the push-off free and the top calm
  const ox = X + 140, oy = 630, pw = 440, ph = 230;
  arrow("s4_ax", [ox, oy], [ox + pw + 30, oy], { strokeWidth: 1.5, strokeColor: MUTED });
  arrow("s4_ay", [ox, oy], [ox, oy - ph - 30], { strokeWidth: 1.5, strokeColor: MUTED });
  text("s4_axl", "u  (how upright)", ox + pw + 30, oy + 6, 14, { align: "right", color: MUTED });
  text("s4_ayl", "weight u⁴ on target-rate penalty", ox + 10, oy - ph - 34, 14, { color: MUTED });
  for (const id of ["s4_ax", "s4_ay", "s4_axl", "s4_ayl"]) fadeIn(id, t + 3400, 400);
  const curve = Array.from({ length: 41 }, (_, i) => { const u = i / 40; return [ox + u * pw, oy - u ** 4 * ph]; });
  poly("s4_u4", curve, { strokeColor: RED, strokeWidth: 3, roughness: 0, roundness: { type: 2 } });
  draw("s4_u4", t + 3700, 1000);
  ellipse("s4_d1", ox + 0.5 * pw, oy - 0.0625 * ph, 6, 6, { backgroundColor: RED, strokeColor: RED, roughness: 0 });
  text("s4_d1l", "u = 0.5 → 6%:\npush-off stays free", ox + 0.5 * pw - 10, oy - 80, 15, { align: "right" });
  ellipse("s4_d2", ox + pw, oy - ph, 6, 6, { backgroundColor: RED, strokeColor: RED, roughness: 0 });
  text("s4_d2l", "upright → full strength:\nlearns to hold still", ox + pw - 16, oy - ph - 2, 15, { align: "right" });
  pop("s4_d1", t + 4500); fadeIn("s4_d1l", t + 4600, 300); pop("s4_d2", t + 4900); fadeIn("s4_d2l", t + 5000, 300);

  text("s4_t1", "progress telescopes:", X + 700, 340, 18, { color: MUTED });
  text("s4_t2", "Σₜ (uₜ − uₜ₋₁) = u_T − u₀", X + 700, 372, 26, { color: GREEN });
  text("s4_t3", "rocking back and forth earns nothing", X + 700, 416, 16, { color: MUTED });
  text("s4_t4", "success = stable for 50 steps (1 s)", X + 700, 486, 18);
  text("s4_t5", "jump > 0.6 m → episode ends, −50", X + 700, 522, 16, { color: MUTED });
  text("s4_t6", "most of the design work lives here", X + 700, 580, 18, { color: PURPLE });
  [1, 2, 3, 4, 5, 6].forEach((k, i) => fadeIn(`s4_t${k}`, t + 3600 + i * 300, 300));
  t += 7200;
}

// ==================================================================== 6 · ppo
t = goTo(5, t);
{
  const X = 5 * SW;
  title(5, "6 · learning with ppo", t);
  const cols = [[X + 80, 7, "s (13)"], [X + 210, 7, "32 · tanh"], [X + 340, 7, "32 · tanh"], [X + 470, 2, "μ (2)"]];
  const ys = (n) => (n === 2 ? [262, 318] : Array.from({ length: n }, (_, i) => 130 + i * 50));
  // edges first so nodes sit on top
  for (let l = 0; l < 3; l++) {
    const [xa, na] = cols[l], [xb, nb] = cols[l + 1];
    const ids = [];
    for (const ya of ys(na)) for (const yb of ys(nb)) ids.push(poly(`s5_e${l}_${ids.length}`, [[xa + 11, ya], [xb - 11, yb]], { strokeColor: MUTED, strokeWidth: 1, roughness: 0, opacity: 45 }));
    group(ids, `s5_e${l}`);
    draw(`s5_e${l}`, t + 1300 + l * 500, 600);
  }
  cols.forEach(([x, n, label], l) => {
    ys(n).forEach((y, i) => {
      ellipse(`s5_n${l}_${i}`, x, y, 11, 11, { backgroundColor: l === 3 ? BLUE : l === 0 ? PURPLE : "#4dabf7", strokeColor: INK, strokeWidth: 1.5, roughness: 0.4 });
      pop(`s5_n${l}_${i}`, t + 400 + l * 220 + i * 40, 300);
    });
    text(`s5_cl${l}`, label, x, 470, 15, { align: "center", color: MUTED });
    fadeIn(`s5_cl${l}`, t + 500 + l * 220, 300);
  });
  text("s5_actor", "actor", X + 275, 82, 20, { align: "center", color: BLUE });
  fadeIn("s5_actor", t + 300, 300);
  // output gaussian
  const bell = Array.from({ length: 41 }, (_, i) => { const z = -3 + (6 * i) / 40; return [X + 530 + (z + 3) * 26, 330 - 90 * Math.exp(-z * z / 2)]; });
  poly("s5_bell", bell, { strokeColor: BLUE, strokeWidth: 2.5, roughness: 0, roundness: { type: 2 } });
  draw("s5_bell", t + 2900, 700);
  text("s5_belll", "π = N(μ, σ²)\nσ₀ = 0.4", X + 608, 340, 15, { align: "center", color: BLUE });
  fadeIn("s5_belll", t + 3300, 300);
  box("s5_critic", X + 60, 510, 440, 46, PURPLE, "critic  64 → 64 → V(s)", 18);
  pop("s5_critic", t + 3300);
  text("s5_ent", "entropy bonus pushed σ to ≈ 3 → bang-bang chatter ✗   no bonus, σ₀ = 0.4 ✓", X + 60, 576, 14, { color: MUTED });
  fadeIn("s5_ent", t + 3700, 300);

  // math
  const mx = X + 700;
  text("s5_h1", "advantage (gae): better than expected?", mx, 92, 16, { color: MUTED });
  text("s5_g1", "δₜ = rₜ + γ V(sₜ₊₁) − V(sₜ)", mx, 118, 22, { color: PURPLE });
  text("s5_g2", "Âₜ = Σₗ (γλ)ˡ δₜ₊ₗ ,   λ = 0.95", mx, 154, 22, { color: PURPLE });
  text("s5_h2", "clipped objective: small, safe steps", mx, 206, 16, { color: MUTED });
  text("s5_c1", "ρ = π_θ(a|s) / π_old(a|s)", mx, 232, 22, { color: PURPLE });
  text("s5_c2", "L = E[min(ρÂ, clip(ρ, 0.8, 1.2)Â)]", mx, 268, 22, { color: PURPLE });
  ["s5_h1", "s5_g1", "s5_g2", "s5_h2", "s5_c1", "s5_c2"].forEach((id, i) => fadeIn(id, t + 3900 + i * 350, 350));
  // clip plot (Â > 0)
  const ox = mx + 30, oy = 540, sx = 170, sy = 120;
  arrow("s5_ax", [ox, oy], [ox + 370, oy], { strokeWidth: 1.5, strokeColor: MUTED });
  arrow("s5_ay", [ox, oy], [ox, oy - 200], { strokeWidth: 1.5, strokeColor: MUTED });
  text("s5_axl", "ρ", ox + 372, oy - 10, 16, { color: MUTED });
  text("s5_ayl", "L  (when Â > 0)", ox + 8, oy - 204, 14, { color: MUTED });
  text("s5_t1", "1", ox + sx, oy + 6, 13, { align: "center", color: MUTED });
  text("s5_t2", "1.2", ox + 1.2 * sx, oy + 6, 13, { align: "center", color: MUTED });
  poly("s5_v1", [[ox + sx, oy], [ox + sx, oy - 190]], { strokeColor: MUTED, strokeStyle: "dashed", strokeWidth: 1, roughness: 0 });
  for (const id of ["s5_ax", "s5_ay", "s5_axl", "s5_ayl", "s5_t1", "s5_t2", "s5_v1"]) fadeIn(id, t + 5800, 400);
  poly("s5_clip", [[ox, oy], [ox + 1.2 * sx, oy - 1.2 * sy], [ox + 2.1 * sx, oy - 1.2 * sy]], { strokeColor: GREEN, strokeWidth: 3, roughness: 0 });
  draw("s5_clip", t + 6100, 900);
  text("s5_cl", "flat: no gain past +20%", ox + 1.25 * sx, oy - 1.2 * sy - 26, 15, { color: GREEN });
  fadeIn("s5_cl", t + 6800, 300);
  text("s5_stats", "8 envs × 512 steps = 4,096 per update  ·  10 epochs  ·  batch 256  ·  lr 3e-4  ·  3M steps", cx(5), 630, 16, { align: "center", color: MUTED });
  fadeIn("s5_stats", t + 7100, 400);
  t += 8600;
}

// ==================================================================== 7 · sim-to-real
t = goTo(6, t);
{
  const X = 6 * SW;
  title(6, "7 · closing the sim-to-real gap", t);
  text("s6_head", "domain randomization: a different, imperfect robot every episode", cx(6), 84, 18, { align: "center", color: MUTED });
  fadeIn("s6_head", t + 200, 400);
  // one random draw per episode: a stack of episode cards dealt one after another
  const draws = [["episode k", "mass × 0.94", "delay 20 ms", "backlash 0.012 rad"],
    ["episode k + 1", "mass × 1.07", "delay 60 ms", "backlash 0.026 rad"],
    ["episode k + 2", "mass × 1.02", "delay 0 ms", "backlash 0.008 rad"]];
  draws.forEach(([head, ...rows], i) => {
    const x = X + 440 + i * 16, y = 140 + i * 16;
    const ids = [rect(`s6_card${i}_b`, x, y, 280, 190, { strokeColor: ORANGE, backgroundColor: "#ffffff", fillStyle: "solid", roundness: { type: 3 }, roughness: 0.6 }),
      text(`s6_card${i}_h`, head, x + 140, y + 16, 20, { align: "center", color: ORANGE }),
      ...rows.map((r, k) => text(`s6_card${i}_${k}`, r, x + 140, y + 60 + k * 36, 17, { align: "center" }))];
    pop(group(ids, `s6_card${i}`), t + 600 + i * 700);
  });
  text("s6_ex", "(example draws)", X + 600, 372, 13, { align: "center", color: MUTED });
  fadeIn("s6_ex", t + 2000, 300);
  const left = ["mass, inertia × 0.9–1.1", "floor friction × 0.7–1.3", "servo strength × 0.75–1.25", "servo speed 1.5–2.5 rad/s"];
  const right = ["command delay 0–60 ms", "deadband 0.005–0.02 rad", "backlash 0.005–0.03 rad", "zero offset ±2°, jitter 0.5°", "imu bias + noise"];
  left.forEach((s, i) => { text(`s6_l${i}`, s, X + 370, 130 + i * 52, 17, { align: "right", color: ORANGE }); pop(`s6_l${i}`, t + 800 + i * 220, 400); });
  right.forEach((s, i) => { text(`s6_r${i}`, s, X + 800, 118 + i * 46, 17, { color: ORANGE }); pop(`s6_r${i}`, t + 900 + i * 220, 400); });

  // the servo model as a chain
  const t1 = t + 2600, y = 440, w = 168, h = 52;
  text("s6_in", "q*ₜ", X + 50, y + 12, 22, { color: BLUE });
  fadeIn("s6_in", t1, 300);
  const stages = [["delay  k steps", BLUE], ["deadband  d", PURPLE], ["backlash  b", PURPLE], ["speed ≤ v_max", ORANGE]];
  stages.forEach(([s, color], i) => {
    const x = X + 140 + i * (w + 52);
    box(`s6_s${i}`, x, y, w, h, color, s, 18);
    pop(`s6_s${i}`, t1 + 300 + i * 350);
    arrow(`s6_sa${i}`, [x - 46, y + h / 2], [x - 4, y + h / 2], { strokeWidth: 1.5 });
    draw(`s6_sa${i}`, t1 + 150 + i * 350, 200);
  });
  const xe = X + 140 + 4 * (w + 52);
  arrow("s6_sa4", [xe - 46, y + h / 2], [xe - 4, y + h / 2], { strokeWidth: 1.5 }); draw("s6_sa4", t1 + 1550, 200);
  text("s6_out", "q_servo", xe, y + 12, 22, { color: ORANGE }); fadeIn("s6_out", t1 + 1700, 300);
  ellipse("s6_tok", X + 110, y + h / 2, 7, 7, { backgroundColor: GREEN, strokeColor: GREEN, roughness: 0 });
  fadeIn("s6_tok", t1 + 1900, 200);
  kf("s6_tok", "translateX", t1 + 1900, 0, "easeInOut"); kf("s6_tok", "translateX", t1 + 3300, xe - X - 120, "easeInOut");
  fadeOut("s6_tok", t1 + 3300, 200);
  text("s6_f1", "e = q*ₜ₋ₖ − q_servo ,     e′ = 0 if |e| ≤ d,   else  sign(e) · max(|e| − b, 0)", cx(6), 520, 20, { align: "center", color: PURPLE });
  text("s6_f2", "q_servo += clip(e′, ± v_max Δt)", cx(6), 556, 20, { align: "center", color: PURPLE });
  text("s6_f3", "works on every variation → the real robot is just one more · 15% of episodes start upright", cx(6), 610, 16, { align: "center", color: MUTED });
  fadeIn("s6_f1", t1 + 2000, 400); fadeIn("s6_f2", t1 + 2400, 400); fadeIn("s6_f3", t1 + 3000, 400);
  t += 7200;
}

// ==================================================================== 8 · checkpoint
t = goTo(7, t);
{
  title(7, "8 · choosing the checkpoint", t);
  text("s7_head", "every 250k steps: test all 4 sides, with and without randomization", cx(7), 84, 18, { align: "center", color: MUTED });
  fadeIn("s7_head", t + 200, 400);
  const cks = [["1.25M steps", [1.0, 0.98, 1.0, 0.42]], ["2.0M steps", [0.94, 0.96, 0.92, 0.95]], ["2.75M steps", [0.99, 0.86, 0.97, 0.93]]];
  const sides = ["+x", "−x", "+z", "−z"];
  const base = 450, hmax = 250, bw = 46, bg = 14, gw = 4 * bw + 3 * bg;
  const gx = (i) => cx(7) - (3 * gw + 2 * 110) / 2 + i * (gw + 110);
  cks.forEach(([name, vals], i) => {
    const worst = vals.indexOf(Math.min(...vals));
    vals.forEach((v, j) => {
      const x = gx(i) + j * (bw + bg);
      const id = `s7_b${i}_${j}`;
      rect(id, x, base - hmax * v, bw, hmax * v, { backgroundColor: BLUE, strokeColor: BLUE, fillStyle: "hachure", roughness: 0.5 });
      grow(id, t + 500 + i * 450 + j * 80, 600, "bottom");
      text(`${id}_s`, sides[j], x + bw / 2, base + 6, 13, { align: "center", color: MUTED });
      fadeIn(`${id}_s`, t + 500 + i * 450, 300);
      if (j === worst) {
        rect(`${id}_w`, x - 3, base - hmax * v - 3, bw + 6, hmax * v + 6, { strokeColor: RED, strokeWidth: 2.5, roughness: 0.4 });
        text(`${id}_wl`, `${Math.round(v * 100)}%`, x + bw / 2, base - hmax * v - 26, 15, { align: "center", color: RED });
        pop(`${id}_w`, t + 2400 + i * 200); fadeIn(`${id}_wl`, t + 2500 + i * 200, 300);
      }
    });
    text(`s7_n${i}`, name, gx(i) + gw / 2, base + 30, 18, { align: "center" });
    fadeIn(`s7_n${i}`, t + 500 + i * 450, 300);
  });
  text("s7_worst", "rank by the worst side, not the average", cx(7), 114, 18, { align: "center", color: RED });
  fadeIn("s7_worst", t + 2400, 400);
  rect("s7_win", gx(1) - 16, 156, gw + 32, base + 60 - 156, { strokeColor: GREEN, strokeWidth: 3, roundness: { type: 3 }, roughness: 0.6 });
  text("s7_winl", "✓ picked", gx(1) + gw / 2, 160, 18, { align: "center", color: GREEN });
  draw("s7_win", t + 3400, 700); fadeIn("s7_winl", t + 3900, 300);
  text("s7_r", "1) no chatter (target rate < 25%)   2) worst-side success   3) mean success   4) ends near home", cx(7), 548, 16, { align: "center" });
  text("s7_v", "validated: ≥ 90% on every side (≥ 80% randomized)", cx(7), 584, 18, { align: "center", color: GREEN });
  text("s7_i", "(bar heights are illustrative)", cx(7), 624, 13, { align: "center", color: MUTED });
  fadeIn("s7_r", t + 4300, 400); fadeIn("s7_v", t + 4700, 400); fadeIn("s7_i", t + 4700, 400);
  t += 6600;
}

// ==================================================================== 9 · deploy
t = goTo(8, t);
{
  const X = 8 * SW;
  title(8, "9 · running it on the robot", t);
  // the actor's weights, to scale (4 px per entry)
  const mats = [["W₁ 13×32", 128, 52], ["W₂ 32×32", 128, 128], ["W₃ 32×2", 128, 8]];
  let mx = X + 50;
  mats.forEach(([name, w, h], i) => {
    rect(`s8_m${i}`, mx, 110, w, Math.max(h, 8), { backgroundColor: BLUE, strokeColor: BLUE, fillStyle: "cross-hatch", roughness: 0.4 });
    text(`s8_ml${i}`, name, mx + w / 2, 250, 15, { align: "center", color: BLUE });
    pop(`s8_m${i}`, t + 400 + i * 250); fadeIn(`s8_ml${i}`, t + 500 + i * 250, 300);
    mx += w + 24;
  });
  text("s8_floats", "≈ 1,600 floats → rl_actor_weights.h", X + 50, 286, 17, { color: MUTED });
  fadeIn("s8_floats", t + 1200, 300);
  arrow("s8_a1", [X + 500, 170], [X + 560, 170], { strokeWidth: 2 }); draw("s8_a1", t + 1400, 300);
  // the esp32
  rect("s8_chip", X + 570, 115, 190, 120, { backgroundColor: STEEL, strokeColor: INK, roughness: 0.5, roundness: { type: 3, value: 8 } });
  const pins = [];
  for (let i = 0; i < 6; i++) {
    const px = X + 590 + i * 30;
    pins.push(poly(`s8_pt${i}`, [[px, 105], [px, 115]], { strokeWidth: 2, roughness: 0 }));
    pins.push(poly(`s8_pb${i}`, [[px, 235], [px, 245]], { strokeWidth: 2, roughness: 0 }));
  }
  const chipL = text("s8_chipl", "esp32", X + 665, 160, 24, { align: "center", color: ON_STEEL });
  group(["s8_chip", chipL, ...pins], "s8_esp");
  pop("s8_esp", t + 1600);
  arrow("s8_a2", [X + 765, 175], [X + 830, 175], { strokeWidth: 2 }); draw("s8_a2", t + 2000, 300);
  text("s8_servo", "2 × mg995\nservos", X + 840, 150, 18, { color: ORANGE }); fadeIn("s8_servo", t + 2200, 300);
  text("s8_pol", "a = clip( W₃ tanh( W₂ tanh( W₁ s + b₁ ) + b₂ ) + b₃ ,  −1, 1 )", X + 50, 320, 24, { color: PURPLE });
  fadeIn("s8_pol", t + 2400, 500);
  text("s8_pol2", "three small matrix multiplies · only the mean μ, so it is deterministic · checked against pytorch", X + 50, 360, 15, { color: MUTED });
  fadeIn("s8_pol2", t + 2800, 300);

  // which way is up: complementary filter
  const t2 = t + 3200;
  box("s8_gyro", X + 50, 410, 280, 48, PURPLE, "gyro ω  · smooth, but drifts", 16);
  box("s8_acc", X + 50, 478, 280, 48, PURPLE, "accel · noisy in the push-off", 16);
  ellipse("s8_alpha", X + 420, 468, 30, 30, { strokeColor: PURPLE, roughness: 0.5 });
  text("s8_alphal", "α", X + 420, 454, 24, { align: "center", color: PURPLE });
  group(["s8_alpha", "s8_alphal"], "s8_blend");
  box("s8_up", X + 510, 444, 230, 48, BLUE, "û  which way is up", 18);
  pop("s8_gyro", t2); pop("s8_acc", t2 + 200);
  arrow("s8_g1", [X + 335, 434], [X + 392, 456], { strokeWidth: 1.5 }); draw("s8_g1", t2 + 400, 250);
  arrow("s8_g2", [X + 335, 502], [X + 392, 480], { strokeWidth: 1.5 }); draw("s8_g2", t2 + 500, 250);
  pop("s8_blend", t2 + 700);
  arrow("s8_g3", [X + 452, 468], [X + 506, 468], { strokeWidth: 1.5 }); draw("s8_g3", t2 + 900, 250);
  pop("s8_up", t2 + 1100);
  text("s8_cf", "û ← normalize( û⁻ + α (a_acc − û⁻) ),   α = Δt / (τ + Δt),   τ = 0.35 s", X + 50, 552, 18, { color: PURPLE });
  fadeIn("s8_cf", t2 + 1400, 400);
  text("s8_safe", "still for 500 ms → pick the side → run at 50 Hz · can't settle in 3 s → release the servos", X + 50, 600, 15, { color: MUTED });
  fadeIn("s8_safe", t2 + 1800, 400);

  // the outcome: the upright score climbs to 1 and stays there
  const gx = X + 840, gy = 440, gw = 300;
  text("s8_gl", "upright score u", gx, gy - 40, 16, { color: MUTED });
  rect("s8_gauge", gx, gy, gw, 22, { strokeColor: MUTED, roughness: 0.4 });
  rect("s8_fill", gx, gy, gw, 22, { strokeColor: GREEN, backgroundColor: GREEN, fillStyle: "hachure", roughness: 0.4 });
  text("s8_gz0", "0", gx, gy + 28, 13, { color: MUTED });
  text("s8_gz1", "1", gx + gw, gy + 28, 13, { align: "right", color: MUTED });
  for (const id of ["s8_gl", "s8_gauge", "s8_gz0", "s8_gz1"]) fadeIn(id, t2 + 2200, 300);
  grow("s8_fill", t2 + 2600, 2200);
  const end = t2 + 4800;
  text("s8_ok", "✓ upright, holding still", gx + gw / 2, gy + 56, 22, { align: "center", color: GREEN });
  pop("s8_ok", end + 100);
  t = end + 1800;
}

// end on the last scene: hold the camera there
shot(t, camAt, 340, 1200);
const DURATION = t;

const info = writeSiteData(S, SITE_OUT, { duration: DURATION });
console.log("site data", SITE_OUT, info, "duration", DURATION);

if (process.argv.includes("--push")) {
  const r = await pushToExcalimate(S, {
    duration: DURATION, name: "rl arm pipeline",
    projectFile: path.join(os.homedir(), "Desktop", "rl-arm-pipeline.json"),
    session: process.env.SESSION, preview: process.env.PREVIEW,
  });
  console.log(r.log.filter((l) => /valid|created|cleared/i.test(l)).join("\n"));
  console.log("session", r.session);
  console.log("preview", r.preview);
}
