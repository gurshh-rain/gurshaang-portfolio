import { SHARED_TUNING, type Animal } from "ascii-animals";
import type { Creature } from "ascii-animals/src/flock";
import { INK_DARK, INK_GLASS, INK_SCALE, INK_SHIMMER, INK_SPOT, ink } from "ascii-animals/src/ink";
import { rand, TAU } from "ascii-animals/src/math";

interface SchoolingFish extends Creature {
  phase: number;
  color: number;
  school: number;
  entries: number;
}

type RGB = [number, number, number];

const pointer = { x: -1000, y: -1000, active: false };

export function setSchoolingFishPointer(x: number, y: number, active: boolean) {
  pointer.x = x;
  pointer.y = y;
  pointer.active = active;
}

const DEFAULTS = {
  ...SHARED_TUNING,
  density: 1.25,
  speed: 1.05,
  sway: 0.03,
  spread: 0.12,
  size: 1.08,
  farthest: 0.45,
  farBias: 1.1,
  grip: 1.25,
  separation: 0,
  shimmer: 0.24,
  sparkle: 0.08,
  fog: 0.56,
  trail: 0.75,
  trailFade: 1.1,
  schooling: 1.35,
  avoidance: 1,
};

function bodyHalfWidth(u: number) {
  if (u < -0.34 || u > 0.38) return 0;
  if (u > 0.18) return 0.115 * Math.sqrt(Math.max(0, 1 - ((u - 0.18) / 0.2) ** 2));
  if (u > -0.12) return 0.115;
  return 0.115 - ((-0.12 - u) / 0.22) * 0.08;
}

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

export const schoolingFish: Animal<SchoolingFish> = {
  key: "schooling-fish",
  label: "Schooling fish",
  swatch: [86, 205, 230],
  defaults: DEFAULTS,
  controls: [
    ["Schooling", [
      { key: "schooling", label: "Schooling", min: 0, max: 2.5, step: 0.05, hint: "How tightly the fish align and regroup." },
      { key: "avoidance", label: "Pointer avoidance", min: 0, max: 3, step: 0.05, hint: "How strongly the school parts around the pointer." },
    ]],
  ],
  area: 9000,
  max: 130,
  scale: 0.42,
  speed: 72,
  trail: { light: [64, 132, 158], dark: [72, 190, 220] },

  create: (creature) => {
    const school = creature.id % 3;
    return {
      ...creature,
      phase: rand(0, TAU),
      color: school % 3,
      school,
      entries: 0,
    };
  },

  enter(fish, flock) {
    fish.entries++;
    if (fish.entries > 2) return;
    const schoolmate = flock.creatures.find(
      (other) => other !== fish && other.school === fish.school && !other.gone,
    );
    if (!schoolmate) return;
    const angle = rand(0, TAU);
    const distance = rand(12, 54) * (0.65 + fish.depth * 0.35);
    fish.x = schoolmate.x + Math.cos(angle) * distance;
    fish.y = schoolmate.y + Math.sin(angle) * distance;
    fish.vx = schoolmate.vx;
    fish.vy = schoolmate.vy;
    fish.heading = schoolmate.heading;
  },

  update(fish, flock, dt) {
    const tuning = flock.tuning as typeof DEFAULTS;
    const cruise = flock.cruise(fish);
    const acceleration = flock.begin();
    const packDrift = Math.sin(flock.time * 0.16 + fish.school * 1.73) * 0.12;
    flock.steer(
      fish,
      flock.heading + fish.bias * tuning.spread * 0.35 + packDrift,
      cruise,
      tuning.grip,
    );

    const neighborRange = 190 + fish.depth * 90;
    let neighbors = 0;
    let centerX = 0;
    let centerY = 0;
    let velocityX = 0;
    let velocityY = 0;
    for (const other of flock.creatures) {
      if (
        other === fish ||
        other.school !== fish.school ||
        Math.abs(other.depth - fish.depth) > 0.3
      )
        continue;
      const dx = other.x - fish.x;
      const dy = other.y - fish.y;
      const distance = Math.hypot(dx, dy);
      if (distance <= 0.001 || distance > neighborRange) continue;
      neighbors++;
      centerX += other.x;
      centerY += other.y;
      velocityX += other.vx;
      velocityY += other.vy;
      const personalSpace = (fish.span + other.span) * 0.38 + 4;
      if (distance < personalSpace) {
        const force = (1 - distance / personalSpace) * 380;
        acceleration.x -= (dx / distance) * force;
        acceleration.y -= (dy / distance) * force;
      }
    }

    if (neighbors) {
      const schooling = tuning.schooling;
      centerX /= neighbors;
      centerY /= neighbors;
      velocityX /= neighbors;
      velocityY /= neighbors;
      acceleration.x += (centerX - fish.x) * 0.68 * schooling;
      acceleration.y += (centerY - fish.y) * 0.68 * schooling;
      acceleration.x += (velocityX - fish.vx) * 2.1 * schooling;
      acceleration.y += (velocityY - fish.vy) * 2.1 * schooling;
    }

    let evading = false;
    if (pointer.active) {
      const dx = fish.x - pointer.x;
      const dy = fish.y - pointer.y;
      const distance = Math.hypot(dx, dy) || 1;
      const radius = 230 + fish.span;
      if (distance < radius) {
        evading = true;
        const strength = (1 - distance / radius) ** 2 * 1500 * tuning.avoidance;
        acceleration.x += (dx / distance) * strength;
        acceleration.y += (dy / distance) * strength;
      }
    }

    const speed = flock.move(fish, dt, cruise * (evading ? 2.8 : 1.75));
    if (speed > 8) flock.face(fish, dt, evading ? 8 : 4);
    fish.phase += dt * (3.4 + speed / 24);
    if (flock.passed(fish, fish.span * 1.4 + 20)) flock.reenter(fish);
  },

  draw(fish, pen) {
    const dark = pen.theme === "dark";
    const darkPalettes: RGB[] = [[78, 190, 220], [118, 210, 224], [86, 154, 220]];
    const lightPalettes: RGB[] = [[44, 116, 142], [62, 132, 144], [54, 94, 156]];
    const body = (dark ? darkPalettes : lightPalettes)[fish.color];
    const shadow: RGB = dark ? [30, 72, 94] : [34, 66, 78];
    const fin: RGB = dark ? [100, 192, 210] : [72, 118, 128];
    const tailWave = Math.sin(fish.phase) * 0.11;
    const pose = {
      x: fish.x,
      y: fish.y,
      heading: fish.heading,
      span: fish.span,
      depth: fish.depth,
      id: fish.id,
    };

    pen.shape(pose, 0.62, (u, v) => {
      const localV = v - tailWave * Math.max(0, (-u - 0.05) / 0.5);
      const width = bodyHalfWidth(u);
      const absoluteV = Math.abs(localV);
      if (width && absoluteV <= width) {
        const across = absoluteV / width;
        if (u > 0.2 && across > 0.5 && across < 0.9)
          return ink(pen.ink, 8, 18, 24, INK_SPOT, "o");
        if (u > 0.08 && u < 0.16 && across > 0.5 && Math.floor((u - 0.08) * 95) % 2 === 0)
          return ink(pen.ink, ...shadow, INK_DARK, "|");
        if (u > -0.2 && u < 0.18 && across > 0.28 && across < 0.42)
          return ink(pen.ink, ...fin, INK_SHIMMER, "-");
        if (across > 0.74) return ink(pen.ink, ...shadow, INK_DARK);
        if (across < 0.22) return ink(pen.ink, ...body, INK_SHIMMER);
        return ink(pen.ink, ...body, INK_SCALE);
      }

      if (
        inTriangle(u, absoluteV, 0.08, 0.06, -0.12, 0.05, -0.18, 0.24) ||
        inTriangle(u, absoluteV, -0.14, 0.035, -0.26, 0.03, -0.28, 0.13)
      )
        return ink(pen.ink, ...fin, INK_GLASS);

      const tailV = localV - tailWave;
      if (
        inTriangle(u, tailV, -0.26, 0, -0.57, 0.2, -0.46, 0) ||
        inTriangle(u, tailV, -0.26, 0, -0.57, -0.2, -0.46, 0)
      )
        return ink(pen.ink, ...fin, INK_GLASS);

      return false;
    }, { light: 0.85, tilt: 0.5 + Math.sin(fish.phase) * 0.15 });

    const tail = { x: 0, y: 0 };
    pen.toWorld(pose, -0.42, tailWave, tail);
    pen.shed(tail.x, tail.y, 0.018 * fish.depth);
  },
};
