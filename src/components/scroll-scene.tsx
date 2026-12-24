"use client";

// A pinned, scroll-driven player for scenes built by the scripts in scripts/ (the same scenes
// they load into Excalimate). Shapes are drawn once with rough.js for the hand-drawn look;
// scrolling only moves the playhead, which updates opacity / transforms / draw progress on
// each shape and pans the camera (the svg viewBox).

import { useEffect, useRef, useSyncExternalStore } from "react";
import rough from "roughjs";
import styles from "@/app/projects/blog.module.css";

type Ease = string;
type Key = [number, number, Ease];
type Track = { target: string; group: boolean; property: string; origin?: string; keys: Key[] };
type El = {
  id: string; type: string; x: number; y: number; width: number; height: number;
  strokeColor?: string; backgroundColor?: string; fillStyle?: string; strokeWidth?: number; strokeStyle?: string;
  roughness?: number; opacity?: number; seed?: number; groupIds?: string[]; roundness?: { type: number; value?: number };
  points?: [number, number][]; endArrowhead?: string; text?: string; fontSize?: number; textAlign?: string; polygon?: boolean;
};
/** the json the generator scripts write */
export type SceneData = {
  duration: number; segments?: Record<string, [number, number]>;
  frame: { x: number; y: number; width: number; aspect: number };
  camera: Record<string, Key[]>; elements: El[]; tracks: Track[];
};

// ---------------------------------------------------------------- easing + sampling
const bounceOut = (t: number) => {
  const n = 7.5625, d = 2.75;
  if (t < 1 / d) return n * t * t;
  if (t < 2 / d) return n * (t -= 1.5 / d) * t + 0.75;
  if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + 0.9375;
  return n * (t -= 2.625 / d) * t + 0.984375;
};
const C1 = 1.70158, C2 = C1 * 1.525, C3 = C1 + 1;
const EASE: Record<string, (t: number) => number> = {
  linear: (t) => t,
  easeIn: (t) => t * t, easeInQuad: (t) => t * t,
  easeOut: (t) => 1 - (1 - t) * (1 - t), easeOutQuad: (t) => 1 - (1 - t) * (1 - t),
  easeInOut: (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2),
  easeInOutQuad: (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2),
  easeInCubic: (t) => t ** 3, easeOutCubic: (t) => 1 - (1 - t) ** 3,
  easeInOutCubic: (t) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2),
  easeInBack: (t) => C3 * t ** 3 - C1 * t * t,
  easeOutBack: (t) => 1 + C3 * (t - 1) ** 3 + C1 * (t - 1) ** 2,
  easeInOutBack: (t) => (t < 0.5 ? ((2 * t) ** 2 * ((C2 + 1) * 2 * t - C2)) / 2 : ((2 * t - 2) ** 2 * ((C2 + 1) * (t * 2 - 2) + C2) + 2) / 2),
  easeInElastic: (t) => (t === 0 || t === 1 ? t : -(2 ** (10 * t - 10)) * Math.sin((t * 10 - 10.75) * ((2 * Math.PI) / 3))),
  easeOutElastic: (t) => (t === 0 || t === 1 ? t : 2 ** (-10 * t) * Math.sin((t * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1),
  easeOutBounce: bounceOut,
  easeInBounce: (t) => 1 - bounceOut(1 - t),
  step: () => 0,
};

/** Value of a keyframe track at time t; each keyframe's easing shapes the move to the next one. */
function sample(keys: Key[], t: number) {
  if (t <= keys[0][0]) return keys[0][1];
  for (let i = keys.length - 1; i >= 0; i--) {
    if (keys[i][0] > t) continue;
    const [t0, v0, ease] = keys[i];
    const next = keys[i + 1];
    if (!next || next[0] === t0) return next ? next[1] : v0;
    const u = (EASE[ease] ?? EASE.linear)((t - t0) / (next[0] - t0));
    return v0 + (next[1] - v0) * u;
  }
  return keys[keys.length - 1][1];
}

// ---------------------------------------------------------------- geometry
type Box = { x0: number; y0: number; x1: number; y1: number };
function bounds(e: El): Box {
  if (e.points) {
    const xs = e.points.map((p) => e.x + p[0]), ys = e.points.map((p) => e.y + p[1]);
    return { x0: Math.min(...xs), y0: Math.min(...ys), x1: Math.max(...xs), y1: Math.max(...ys) };
  }
  return { x0: e.x, y0: e.y, x1: e.x + e.width, y1: e.y + e.height };
}
function originOf(b: Box, origin = "center"): [number, number] {
  const cx = (b.x0 + b.x1) / 2, cy = (b.y0 + b.y1) / 2;
  const x = origin.includes("left") ? b.x0 : origin.includes("right") ? b.x1 : cx;
  const y = origin.includes("top") ? b.y0 : origin.includes("bottom") ? b.y1 : cy;
  return [x, y];
}

// theme-aware colours: the scene's ink and grey follow the site's light / dark theme
const COLOR: Record<string, string> = {
  "#1e1e1e": "var(--ink)", "#868e96": "var(--muted)", "#adb5bd": "var(--line)",
  "#f8f9fa": "var(--soft)", "#e9ecef": "var(--soft)", "#ffffff": "var(--paper)",
};
const color = (c?: string) => (c && c !== "transparent" ? COLOR[c] ?? c : "none");

type Piece = { d: string; stroke: string; fill: string; width: number; dash?: string; outline: boolean; head?: boolean };

/** Hand-drawn SVG paths for one element (everything except text). */
function draw(e: El): Piece[] {
  const gen = rough.generator();
  const sw = e.strokeWidth ?? 2;
  const opts = {
    seed: e.seed ?? 1, roughness: e.roughness ?? 1, stroke: e.strokeColor ?? "#1e1e1e", strokeWidth: sw,
    fill: e.backgroundColor && e.backgroundColor !== "transparent" ? e.backgroundColor : undefined,
    fillStyle: e.fillStyle === "hachure" || e.fillStyle === "cross-hatch" ? e.fillStyle : "solid", fillWeight: sw / 2, hachureGap: sw * 4,
    disableMultiStroke: e.strokeStyle !== undefined || (e.roughness ?? 1) === 0, preserveVertices: true,
  };
  const pts = (e.points ?? []).map(([x, y]) => [e.x + x, e.y + y] as [number, number]);
  const shapes = [];
  if (e.type === "rectangle") {
    if (e.roundness) {
      const r = e.roundness.value ?? Math.min(32, 0.25 * Math.min(e.width, e.height));
      const { x, y, width: w, height: h } = e;
      shapes.push(gen.path(`M${x + r},${y} L${x + w - r},${y} Q${x + w},${y} ${x + w},${y + r} L${x + w},${y + h - r} Q${x + w},${y + h} ${x + w - r},${y + h} L${x + r},${y + h} Q${x},${y + h} ${x},${y + h - r} L${x},${y + r} Q${x},${y} ${x + r},${y} Z`, opts));
    } else shapes.push(gen.rectangle(e.x, e.y, e.width, e.height, opts));
  } else if (e.type === "ellipse") {
    shapes.push(gen.ellipse(e.x + e.width / 2, e.y + e.height / 2, e.width, e.height, opts));
  } else if (e.type === "diamond") {
    const { x, y, width: w, height: h } = e;
    shapes.push(gen.polygon([[x + w / 2, y], [x + w, y + h / 2], [x + w / 2, y + h], [x, y + h / 2]], opts));
  } else if (e.polygon) {
    shapes.push(gen.polygon(pts.slice(0, -1), opts));
  } else if (e.type === "line" || e.type === "arrow") {
    const line = { ...opts, fill: undefined };
    shapes.push(e.roundness && pts.length > 2 ? gen.curve(pts, line) : gen.linearPath(pts, line));
    if (e.type === "arrow" && pts.length > 1) {
      const [a, b] = [pts[pts.length - 2], pts[pts.length - 1]];
      const ang = Math.atan2(b[1] - a[1], b[0] - a[0]), len = 14;
      for (const s of [-1, 1]) {
        const t = ang + Math.PI - s * 0.45;
        shapes.push(gen.line(b[0], b[1], b[0] + len * Math.cos(t), b[1] + len * Math.sin(t), line));
      }
    }
  }
  const dash = e.strokeStyle === "dashed" ? `${8} ${8 + sw}` : e.strokeStyle === "dotted" ? `1.5 ${6 + sw}` : undefined;
  // for arrows, every shape after the first is part of the head
  return shapes.flatMap((s, i) => gen.toPaths(s).map((p) => ({ ...p, head: e.type === "arrow" && i > 0 }))).map((p) => {
    const outline = p.stroke === opts.stroke && (!p.fill || p.fill === "none");
    return {
      d: p.d, stroke: color(p.stroke), fill: color(p.fill), width: p.strokeWidth,
      dash: outline ? dash : undefined, outline, head: p.head,
    };
  });
}

// ---------------------------------------------------------------- precomputed scene
type Bound = Track & { box: Box };
type Prepared = { elements: El[]; byTarget: Map<string, Bound[]>; drawn: Set<string>; pieces?: Piece[][] };
const PREPARED = new WeakMap<SceneData, Prepared>();
function prepare(scene: SceneData): Prepared {
  const hit = PREPARED.get(scene);
  if (hit) return hit;
  const members = new Map<string, El[]>();
  for (const e of scene.elements) for (const g of e.groupIds ?? []) members.set(g, [...(members.get(g) ?? []), e]);
  const byTarget = new Map<string, Bound[]>();
  for (const t of scene.tracks) {
    const list = t.group ? members.get(t.target) ?? [] : scene.elements.filter((e) => e.id === t.target);
    const bs = list.map(bounds);
    const box = {
      x0: Math.min(...bs.map((b) => b.x0)), y0: Math.min(...bs.map((b) => b.y0)),
      x1: Math.max(...bs.map((b) => b.x1)), y1: Math.max(...bs.map((b) => b.y1)),
    };
    byTarget.set(t.target, [...(byTarget.get(t.target) ?? []), { ...t, box }]);
  }
  const drawn = new Set(scene.tracks.filter((t) => t.property === "drawProgress").map((t) => t.target));
  const p = { elements: scene.elements, byTarget, drawn };
  PREPARED.set(scene, p);
  return p;
}

/** hand-drawn paths for every element, built once per scene (client only) */
function piecesOf(p: Prepared) {
  return (p.pieces ??= p.elements.map((e) => (e.type === "text" ? [] : draw(e))));
}

/** SVG transform and opacity factor for one target (element or group) at time t. */
function targetState(byTarget: Map<string, Bound[]>, id: string, t: number) {
  const tracks = byTarget.get(id);
  if (!tracks) return null;
  let tx = 0, ty = 0, sx = 1, sy = 1, rot = 0, op = 1, draw: number | undefined;
  let sOrigin: [number, number] = [0, 0], rOrigin: [number, number] = [0, 0];
  for (const tr of tracks) {
    const v = sample(tr.keys, t);
    switch (tr.property) {
      case "translateX": tx = v; break;
      case "translateY": ty = v; break;
      case "scaleX": sx = v; sOrigin = originOf(tr.box, tr.origin); break;
      case "scaleY": sy = v; sOrigin = originOf(tr.box, tr.origin); break;
      case "rotation": rot = v; rOrigin = originOf(tr.box); break;
      case "opacity": op = v; break;
      case "drawProgress": draw = v; break;
    }
  }
  let tf = "";
  if (tx || ty) tf += `translate(${tx} ${ty}) `;
  if (sx !== 1 || sy !== 1) tf += `translate(${sOrigin[0]} ${sOrigin[1]}) scale(${sx} ${sy}) translate(${-sOrigin[0]} ${-sOrigin[1]}) `;
  if (rot) tf += `rotate(${(rot * 180) / Math.PI} ${rOrigin[0]} ${rOrigin[1]})`;
  return { tf, op, draw };
}

function cameraBox(scene: SceneData, t: number) {
  const c = scene.camera, f = scene.frame;
  const s = c.scaleX ? sample(c.scaleX, t) : 1;
  const w = f.width * s, h = w / f.aspect;
  const cx = f.x + (c.translateX ? sample(c.translateX, t) : 0);
  const cy = f.y + (c.translateY ? sample(c.translateY, t) : 0);
  return `${cx - w / 2} ${cy - h / 2} ${w} ${h}`;
}

const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
const noop = () => () => {};

export function ScrollScene({
  scene, id, segment, scrollLength = 9, label,
}: {
  scene: SceneData;
  id?: string;
  /** play only this named time range of the scene (see the generator's `segments`) */
  segment?: string;
  /** viewport heights of scrolling for this figure while it is pinned */
  scrollLength?: number;
  label: string;
}) {
  const [t0, t1] = (segment && scene.segments?.[segment]) || [0, scene.duration];
  const prepared = prepare(scene);
  const { elements, byTarget, drawn } = prepared;
  const outer = useRef<HTMLDivElement>(null);
  const svg = useRef<SVGSVGElement>(null);
  const nodes = useRef(new Map<string, SVGGElement>());
  // rough.js geometry can differ in the last decimals between node and the browser, so the
  // shapes are only drawn on the client (they stay hidden until the first scroll paint anyway)
  const mounted = useSyncExternalStore(noop, () => true, () => false);
  const pieces = mounted ? piecesOf(prepared) : null;

  useEffect(() => {
    if (!mounted) return;
    let frame = 0;
    const paint = (t: number) => {
      svg.current?.setAttribute("viewBox", cameraBox(scene, t));
      for (const e of elements) {
        const g = nodes.current.get(e.id);
        if (!g) continue;
        let op = (e.opacity ?? 100) / 100, tf = "", drawP: number | undefined;
        for (const gid of e.groupIds ?? []) {
          const s = targetState(byTarget, gid, t);
          if (s) { op *= s.op; tf = s.tf + tf; if (s.draw !== undefined) drawP = s.draw; }
        }
        const s = targetState(byTarget, e.id, t);
        if (s) { op *= s.op; tf += s.tf; if (s.draw !== undefined) drawP = s.draw; }
        g.style.display = op <= 0.001 ? "none" : "";
        g.setAttribute("opacity", String(Math.min(1, op)));
        if (tf) g.setAttribute("transform", tf); else g.removeAttribute("transform");
        if (drawP !== undefined) {
          g.querySelectorAll<SVGPathElement>("path[data-outline]").forEach((p) => {
            // an arrowhead pops in once the shaft reaches it, instead of drawing alongside it
            if (p.dataset.head !== undefined) p.style.strokeDashoffset = drawP! >= 0.97 ? "0" : "1";
            else p.style.strokeDashoffset = String(1 - drawP!);
          });
        }
      }
    };
    const update = () => {
      frame = 0;
      const el = outer.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      paint(t0 + clamp01(-rect.top / Math.max(1, rect.height - window.innerHeight)) * (t1 - t0));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, [mounted, t0, t1, scene, elements, byTarget]);

  const f = scene.frame;

  return (
    <div id={id} ref={outer} className={styles.raceOuter} style={{ height: `${100 + scrollLength * 100}vh` }}>
      <div className={styles.racePin}>
        <div className={styles.raceFigure}>
          <svg
            ref={svg}
            className={styles.explainer}
            viewBox={`${f.x - f.width / 2} ${f.y - f.width / f.aspect / 2} ${f.width} ${f.width / f.aspect}`}
            role="img"
            aria-label={label}
          >
            {pieces && elements.map((e, i) => {
              const animated = drawn.has(e.id) || (e.groupIds ?? []).some((g) => drawn.has(g));
              return (
                <g key={e.id} ref={(n) => { if (n) nodes.current.set(e.id, n); }} opacity={0} style={{ display: "none" }}>
                  {e.type === "text" ? (
                    <text
                      x={e.textAlign === "center" ? e.x + e.width / 2 : e.textAlign === "right" ? e.x + e.width : e.x}
                      y={e.y}
                      fontSize={e.fontSize}
                      textAnchor={e.textAlign === "center" ? "middle" : e.textAlign === "right" ? "end" : "start"}
                      style={{ fill: color(e.strokeColor) }}
                    >
                      {(e.text ?? "").split("\n").map((line, k) => (
                        <tspan key={k} x={e.textAlign === "center" ? e.x + e.width / 2 : e.textAlign === "right" ? e.x + e.width : e.x} dy={k === 0 ? (e.fontSize ?? 20) * 0.95 : (e.fontSize ?? 20) * 1.25}>
                          {line}
                        </tspan>
                      ))}
                    </text>
                  ) : (
                    pieces[i].map((p, k) => (
                      <path
                        key={k}
                        d={p.d}
                        strokeWidth={p.width}
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        {...(animated && p.outline ? { pathLength: 1, "data-outline": "", ...(p.head ? { "data-head": "" } : {}) } : {})}
                        style={{
                          stroke: p.stroke, fill: p.fill,
                          ...(animated && p.outline ? { strokeDasharray: "1 1", strokeDashoffset: 1 } : p.dash ? { strokeDasharray: p.dash } : {}),
                        }}
                      />
                    ))
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      </div>
    </div>
  );
}
