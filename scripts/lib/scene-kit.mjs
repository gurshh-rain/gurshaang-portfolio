// Small toolkit for building Excalimate scenes in code: Excalidraw element helpers,
// keyframe helpers, a camera, an exporter for the site's <ScrollScene> player, and a pusher
// that loads the scene into a local Excalimate MCP server for live preview.
import fs from "node:fs";

export const INK = "#1e1e1e", MUTED = "#868e96";

/** Small labels are hard to read once a figure is scaled into the post column: bump them. */
export const readable = (size) => (size <= 18 ? Math.round(size * 1.25) : size <= 22 ? Math.round(size * 1.1) : size);

export function createScene({ frame = { x: 600, y: 340, width: 1200 } } = {}) {
  const els = [];
  const kfs = [];
  const cam = [];
  let seed = 1;

  const base = (o) => ({ roughness: 1, strokeWidth: 2, strokeColor: INK, backgroundColor: "transparent",
    fillStyle: "solid", opacity: 100, seed: seed++, ...o });
  const ids = new Set();
  const add = (e) => {
    if (ids.has(e.id)) throw new Error(`duplicate element id: ${e.id}`);
    ids.add(e.id);
    els.push(e);
    return e.id;
  };

  const s = {
    els, kfs, cam, frame,
    rect: (id, x, y, w, h, o = {}) => add(base({ id, type: "rectangle", x, y, width: w, height: h, ...o })),
    ellipse: (id, cx, cy, rx, ry = rx, o = {}) => add(base({ id, type: "ellipse", x: cx - rx, y: cy - ry, width: 2 * rx, height: 2 * ry, ...o })),
    diamond: (id, cx, cy, r, o = {}) => add(base({ id, type: "diamond", x: cx - r, y: cy - r, width: 2 * r, height: 2 * r, ...o })),
    poly(id, pts, o = {}) {
      const [x0, y0] = pts[0];
      const rel = pts.map(([x, y]) => [Math.round((x - x0) * 10) / 10, Math.round((y - y0) * 10) / 10]);
      const xs = rel.map((p) => p[0]), ys = rel.map((p) => p[1]);
      const { arrow, ...rest } = o;
      return add(base({ id, type: arrow ? "arrow" : "line", x: x0, y: y0,
        width: Math.max(...xs) - Math.min(...xs), height: Math.max(...ys) - Math.min(...ys), points: rel,
        endArrowhead: arrow ? "arrow" : null, startArrowhead: null, ...rest }));
    },
    /** closed, filled polygon */
    shape: (id, pts, o = {}) => s.poly(id, [...pts, pts[0]], { polygon: true, ...o }),
    text(id, str, x, y, rawSize, o = {}) {
      const { align = "left", color = INK, ...rest } = o;
      const size = readable(rawSize);
      const lines = str.split("\n");
      const w = Math.max(...lines.map((l) => [...l].length)) * size * 0.52;
      const h = lines.length * size * 1.25;
      const left = align === "center" ? x - w / 2 : align === "right" ? x - w : x;
      return add(base({ id, type: "text", x: left, y, width: w, height: h, text: str, originalText: str, fontSize: size,
        fontFamily: 5, textAlign: align, verticalAlign: "top", strokeColor: color, lineHeight: 1.25, ...rest }));
    },
    group(ids, gid) {
      for (const id of ids) els.find((e) => e.id === id).groupIds = [gid];
      return gid;
    },

    // ---- keyframes
    kf: (targetId, property, time, value, easing = "easeInOut", extra = {}) =>
      kfs.push({ targetId, property, time: Math.round(time), value, easing, ...extra }),
    hidden: (id) => s.kf(id, "opacity", 0, 0, "step"),
    fadeIn(id, t, d = 400, to = 1) { s.hidden(id); s.kf(id, "opacity", t, 0, "easeOut"); s.kf(id, "opacity", t + d, to); },
    fadeOut(id, t, d = 300, from = 1) { s.kf(id, "opacity", t, from, "easeIn"); s.kf(id, "opacity", t + d, 0); },
    /** visible exactly during [t0, t1) */
    show(id, t0, t1) {
      s.hidden(id); s.kf(id, "opacity", t0, 0, "step"); s.kf(id, "opacity", t0 + 1, 1, "step");
      if (t1 !== undefined) s.kf(id, "opacity", t1, 0, "step");
    },
    draw(id, t, d = 600) {
      s.show(id, t);
      s.kf(id, "drawProgress", 0, 0, "step"); s.kf(id, "drawProgress", t, 0, "easeInOut"); s.kf(id, "drawProgress", t + d, 1);
    },
    pop(id, t, d = 450) {
      s.hidden(id); s.kf(id, "opacity", t, 0, "easeOut"); s.kf(id, "opacity", t + d * 0.5, 1);
      for (const p of ["scaleX", "scaleY"]) {
        s.kf(id, p, 0, 0.3, "step", { scaleOrigin: "center" });
        s.kf(id, p, t, 0.3, "easeOutBack", { scaleOrigin: "center" });
        s.kf(id, p, t + d, 1, "easeOutBack", { scaleOrigin: "center" });
      }
    },
    /** grow from one side (bars) */
    grow(id, t, d = 700, origin = "left") {
      s.show(id, t);
      const p = origin === "left" || origin === "right" ? "scaleX" : "scaleY";
      s.kf(id, p, 0, 0.002, "step", { scaleOrigin: origin });
      s.kf(id, p, t, 0.002, "easeOutCubic", { scaleOrigin: origin });
      s.kf(id, p, t + d, 1, "easeOutCubic", { scaleOrigin: origin });
    },

    // ---- camera: keyframes are offsets from the base frame + a zoom factor
    shot(t, cx, cy, width, easing = "easeInOutCubic") {
      cam.push({ property: "translateX", time: t, value: cx - frame.x, easing });
      cam.push({ property: "translateY", time: t, value: cy - frame.y, easing });
      cam.push({ property: "scaleX", time: t, value: width / frame.width, easing });
      cam.push({ property: "scaleY", time: t, value: width / frame.width, easing });
    },
  };
  return s;
}

/** Compact json for src/components/scroll-scene.tsx. */
export function writeSiteData(scene, file, { duration, segments } = {}) {
  const { els, kfs, cam, frame } = scene;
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
  const data = { duration: Math.round(duration), ...(segments ? { segments } : {}),
    frame: { x: frame.x, y: frame.y, width: frame.width, aspect: 16 / 9 }, camera, elements, tracks };
  fs.writeFileSync(file, JSON.stringify(data));
  return { elements: elements.length, tracks: tracks.length, bytes: fs.statSync(file).size };
}

/**
 * Load the scene into a local Excalimate MCP server (clearing what that session had) and save
 * an importable project file. Pass `session` to reuse a live session whose preview is paired.
 */
export async function pushToExcalimate(scene, { duration, projectFile, name, session, preview,
  mcp = "http://localhost:3001/mcp" }) {
  const { els, kfs, cam, frame } = scene;
  const headers = { "Content-Type": "application/json", Accept: "application/json, text/event-stream" };
  let sid = session, url = preview, nextId = 1;
  async function rpc(method, params, notify = false) {
    const res = await fetch(mcp, { method: "POST", headers: { ...headers, ...(sid ? { "mcp-session-id": sid } : {}) },
      body: JSON.stringify({ jsonrpc: "2.0", ...(notify ? {} : { id: nextId++ }), method, params }) });
    sid ??= res.headers.get("mcp-session-id");
    url ??= res.headers.get("x-excalimate-preview-url");
    const body = await res.text();
    if (notify) return;
    const json = JSON.parse(body.startsWith("event:") || body.startsWith("data:") ? body.split("data: ").pop() : body);
    if (json.error) throw new Error(`${method}: ${JSON.stringify(json.error)}`);
    return json.result;
  }
  const call = async (tool, args) => {
    const r = await rpc("tools/call", { name: tool, arguments: args });
    const t = r.content?.map((c) => c.text).join("\n") ?? "";
    if (r.isError) throw new Error(`${tool}: ${t}`);
    return t;
  };
  if (!sid) {
    await rpc("initialize", { protocolVersion: "2025-03-26", capabilities: {}, clientInfo: { name: "scene-kit", version: "1" } });
    await rpc("notifications/initialized", {}, true);
  }
  const log = [];
  log.push(await call("clear_scene", {}));
  log.push(await call("create_scene", { elements: els }));
  for (let i = 0; i < kfs.length; i += 1500) log.push(await call("add_keyframes_batch", { keyframes: kfs.slice(i, i + 1500) }));
  log.push(await call("set_camera_frame", { x: frame.x, y: frame.y, width: frame.width, aspectRatio: "16:9" }));
  log.push(await call("add_camera_keyframes_batch", { keyframes: cam }));
  log.push(await call("set_clip_range", { start: 0, end: duration }));
  log.push(await call("validate_project", {}));
  const state = JSON.parse(await (await fetch(url.replace(/\/?$/, "") + "/state")).text());
  for (const k of ["clipStart", "clipEnd", "cameraFrame", "revision", "sequence"]) delete state[k];
  state.timeline.duration = Math.ceil(duration / 1000) * 1000;
  state.metadata.name = name;
  log.push(await call("validate_project", { input: { project: state } }));
  if (projectFile) {
    fs.writeFileSync(projectFile, JSON.stringify(state));
    fs.copyFileSync(projectFile, projectFile.replace(/\.json$/, ".excanim"));
  }
  return { session: sid, preview: url, log };
}
