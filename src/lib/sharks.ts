import { SHARED_TUNING, type Animal } from "ascii-animals";
import type { Creature } from "ascii-animals/src/flock";
import { INK_DARK, INK_GLASS, INK_SCALE, INK_SHIMMER, INK_SPOT, ink } from "ascii-animals/src/ink";
import { rand, TAU } from "ascii-animals/src/math";

interface Shark extends Creature {
  phase: number;
  wander: number;
}

type RGB = [number, number, number];

const DEFAULTS = {
  ...SHARED_TUNING,
  density: 0.9,
  speed: 0.9,
  sway: 0.08,
  spread: 0.16,
  size: 1.3,
  farthest: 0.34,
  farBias: 1.25,
  grip: 1.8,
  separation: 900,
  shimmer: 0.18,
  sparkle: 0.04,
  fog: 0.68,
  trail: 2.2,
  trailFade: 0.55,
  tailBeat: 1,
  meander: 1,
};

function inTriangle(
  px: number,
  py: number,
  ax: number,
  ay: number,
  bx: number,
  by: number,
  cx: number,
  cy: number,
) {
  const d1 = (px - bx) * (ay - by) - (ax - bx) * (py - by);
  const d2 = (px - cx) * (by - cy) - (bx - cx) * (py - cy);
  const d3 = (px - ax) * (cy - ay) - (cx - ax) * (py - ay);
  const negative = d1 < 0 || d2 < 0 || d3 < 0;
  const positive = d1 > 0 || d2 > 0 || d3 > 0;
  return !(negative && positive);
}

function bodyHalfWidth(u: number) {
  const s = (0.46 - u) / 0.94;
  if (s < 0 || s > 1) return 0;
  if (s < 0.16) return 0.145 * Math.pow(Math.sin((s / 0.16) * Math.PI / 2), 0.7);
  if (s < 0.38) return 0.145 + 0.018 * Math.sin(((s - 0.16) / 0.22) * Math.PI);
  if (s < 0.82) return 0.145 - 0.105 * ((s - 0.38) / 0.44) ** 1.2;
  return 0.04 * (1 - (s - 0.82) / 0.18);
}

export const sharks: Animal<Shark> = {
  key: "sharks",
  label: "Shark",
  swatch: [112, 158, 196],
  defaults: DEFAULTS,
  controls: [
    ["Swimming", [
      { key: "tailBeat", label: "Tail beat", min: 0.2, max: 3, step: 0.05, hint: "How quickly the sharks sweep their tails." },
      { key: "meander", label: "Meander", min: 0, max: 3, step: 0.05, hint: "How widely the sharks wander from their course." },
    ]],
  ],
  area: 155000,
  scale: 1.45,
  speed: 62,
  trail: { light: [76, 130, 166], dark: [80, 174, 220] },

  create: (creature) => ({
    ...creature,
    phase: rand(0, TAU),
    wander: rand(0, TAU),
  }),

  update(shark, flock, dt) {
    const tuning = flock.tuning as typeof DEFAULTS;
    const cruise = flock.cruise(shark);
    const course =
      flock.heading +
      shark.bias * tuning.spread +
      Math.sin(flock.time * 0.28 + shark.wander) * 0.16 * tuning.meander;
    flock.begin();
    flock.steer(shark, course, cruise, tuning.grip);
    flock.separate(shark);
    const speed = flock.move(shark, dt, cruise * 1.7);
    flock.face(shark, dt, 1.8);
    shark.phase += dt * (1.25 + speed / 75) * tuning.tailBeat;
    if (flock.passed(shark, shark.span * 0.9)) flock.reenter(shark);
  },

  draw(shark, pen) {
    const dark = pen.theme === "dark";
    const body: RGB = dark ? [112, 148, 178] : [84, 104, 116];
    const light: RGB = dark ? [166, 202, 226] : [122, 145, 156];
    const shadow: RGB = dark ? [42, 65, 82] : [48, 64, 72];
    const fin: RGB = dark ? [96, 132, 160] : [76, 96, 108];
    const wave = Math.sin(shark.phase) * 0.15;
    const pose = {
      x: shark.x,
      y: shark.y,
      heading: shark.heading,
      span: shark.span,
      depth: shark.depth,
      id: shark.id,
    };

    pen.shape(pose, 0.95, (u, v) => {
      const tailInfluence = Math.max(0, Math.min(1, (-u - 0.02) / 0.65));
      const localV = v - wave * tailInfluence ** 2;
      const absoluteV = Math.abs(localV);
      const width = bodyHalfWidth(u);
      if (width && absoluteV <= width) {
        const across = absoluteV / width;
        if (u > 0.24 && u < 0.34 && across > 0.53 && across < 0.86)
          return ink(pen.ink, 10, 16, 20, INK_SPOT, "o");
        if (u > 0.08 && u < 0.2 && across > 0.62 && Math.floor((u - 0.08) * 70) % 2 === 0)
          return ink(pen.ink, ...shadow, INK_DARK);
        if (across > 0.78) return ink(pen.ink, ...shadow, INK_DARK);
        if (across < 0.2 && u > -0.22) return ink(pen.ink, ...light, INK_SHIMMER);
        return ink(pen.ink, ...body, INK_SCALE);
      }

      const side = localV < 0 ? -1 : 1;
      const sideV = absoluteV;
      if (
        inTriangle(u, sideV, 0.14, 0.07, -0.12, 0.07, -0.2, 0.4) ||
        inTriangle(u, sideV, -0.2, 0.035, -0.34, 0.025, -0.34, 0.14)
      )
        return ink(pen.ink, ...fin, side > 0 ? INK_GLASS : INK_SCALE);

      const tailV = localV - wave;
      if (
        inTriangle(u, tailV, -0.42, 0, -0.78, 0.22, -0.66, 0) ||
        inTriangle(u, tailV, -0.42, 0, -0.78, -0.22, -0.66, 0)
      )
        return ink(pen.ink, ...fin, INK_SCALE);

      return false;
    }, { light: 0.82, tilt: 0.4 + Math.sin(shark.phase) * 0.15 });

    const tail = { x: 0, y: 0 };
    pen.toWorld(pose, -0.62, wave, tail);
    pen.shed(tail.x, tail.y, 0.1 * shark.depth);
  },
};
