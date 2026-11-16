"use client";

import { useEffect, useRef, useState } from "react";

const INTRO_DURATION = 2400;
const WAVE_EXIT_DURATION = 800;
const SHADES = " .,:~-=+*#@";
const ERASE_GLYPHS = "+*x.:~^#%=<>/\\";
const smooth = (value: number) => {
  const t = Math.max(0, Math.min(1, value));
  return t * t * (3 - 2 * t);
};
const random = (seed: number) => {
  const value = Math.sin(seed * 127.1) * 43758.5453;
  return value - Math.floor(value);
};

type Drop = { x: number; y: number; hit: number; radius: number; primary?: boolean };

function makeRain(columns: number, rows: number, aspect: number): Drop[] {
  const worldWidth = columns / aspect;
  const radius = Math.min(7, worldWidth * 0.15, rows * 0.13);
  const across = Math.ceil(worldWidth / (radius * 0.9));
  const down = Math.ceil(rows / (radius * 0.9));
  // Jittered coverage keeps the rain irregular while allowing small ripples
  // to eventually reach every part of the screen.
  const sites = Array.from({ length: across * down }, (_, index) => ({
    x: ((index % across) + 0.5 + (random(index + 11) - 0.5) * 0.2) / across * worldWidth,
    y: (Math.floor(index / across) + 0.5 + (random(index + 41) - 0.5) * 0.2) / down * rows,
    order: random(index + 79),
  })).sort((a, b) => a.order - b.order);
  return [
    { x: worldWidth / 2, y: rows * 0.45, hit: 0.55, radius, primary: true },
    ...sites.map((site, index) => ({
      x: site.x,
      y: site.y,
      hit: 0.95 + (index / Math.max(1, sites.length - 1)) ** 0.45 * 2.65,
      radius: radius * (0.92 + site.order * 0.16),
    })),
  ];
}

function asciiFrame(elapsed: number, columns: number, rows: number, characterAspect: number, drops: Drop[]) {
  // Keep the water field alive while the exit wave erases it.
  const time = elapsed / 1000;
  const field = new Float32Array(columns * rows);
  const coverage = new Float32Array(columns * rows);
  const droplets = new Map<number, string>();
  const text = (x: number, y: number, value: string) => {
    const row = Math.round(y), left = Math.round(x);
    if (row < 0 || row >= rows) return;
    for (let index = 0; index < value.length; index++) {
      const column = left + index;
      if (column >= 0 && column < columns && value[index] !== " ")
        droplets.set(row * columns + column, value[index]);
    }
  };

  for (const drop of drops) {
    const age = time - drop.hit;
    const fallDuration = drop.primary ? 0.5 : 0.2;
    if (age < -fallDuration) continue;
    if (age < 0) {
      const fall = 1 + age / fallDuration;
      const y = drop.y - (1 - fall * fall) * (drop.primary ? drop.y + 3 : 5);
      const x = drop.x * characterAspect;
      if (drop.primary) {
        text(x - 1, y - 2, " . ");
        text(x - 1, y - 1, "/ \\");
        text(x - 1, y, "\\_/");
      } else {
        text(x, y - 1, ".");
        text(x, y, "o");
      }
      continue;
    }

    const front = age * drop.radius * 1.65;
    const extent = Math.min(drop.radius, front + 0.6);
    const left = Math.max(0, Math.floor((drop.x - extent) * characterAspect));
    const right = Math.min(columns - 1, Math.ceil((drop.x + extent) * characterAspect));
    const top = Math.max(0, Math.floor(drop.y - extent));
    const bottom = Math.min(rows - 1, Math.ceil(drop.y + extent));
    const damping = Math.exp(-age * 0.32);
    for (let y = top; y <= bottom; y++) {
      for (let x = left; x <= right; x++) {
        const distance = Math.hypot(x / characterAspect - drop.x, y - drop.y);
        if (distance > extent) continue;
        const edge = Math.max(0, 1 - distance / drop.radius);
        const arrived = smooth((front - distance + 0.6) / 0.9);
        const envelope = edge ** 0.55 * damping * arrived;
        const wave = Math.sin(distance * 2.8 - age * 8.5);
        const index = y * columns + x;
        // Signed waves interfere where ripples overlap, like a water surface.
        field[index] += wave * envelope * 0.9;
        coverage[index] = Math.max(coverage[index], arrived * edge);
      }
    }
    if (age < 0.14) {
      const x = drop.x * characterAspect;
      text(x - 2, drop.y, "-o-");
      text(x - 1, drop.y - 1, "\\ /");
    }
  }
  return Array.from({ length: rows }, (_, row) =>
    Array.from({ length: columns }, (_, column) => {
      const index = row * columns + column;
      if (droplets.has(index)) return droplets.get(index);
      const brightness = Math.min(0.98, Math.abs(field[index]) * 0.9 + coverage[index] * 0.12);
      return SHADES[Math.min(SHADES.length - 1, Math.floor(brightness * SHADES.length))];
    }).join(""),
  );
}

function eraseWithAsciiWave(
  context: CanvasRenderingContext2D,
  elapsed: number,
  width: number,
  height: number,
  columns: number,
  rows: number,
  cellWidth: number,
  cellHeight: number,
  fontSize: number,
  color: string,
) {
  const maxDistance = Math.hypot(width, height) || 1;
  context.save();
  context.textAlign = "center";
  context.textBaseline = "middle";
  context.fillStyle = color;

  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) {
      const index = row * columns + column;
      const x = column * cellWidth;
      const y = row * cellHeight;
      const distance = Math.hypot(x, height - y) / maxDistance;
      const delay = distance * 780 + random(index + 8119) * 180;
      const local = elapsed - delay;
      if (local <= 0) continue;

      // Characters on the front swell and shimmer, then leave a transparent
      // cell behind. Distance plus jitter creates the sibling loader's beach-wave motion.
      if (local >= 115)
        context.clearRect(x - 1, y - 1, cellWidth + 2, cellHeight + 2);
      if (local >= 225) continue;

      const progress = local / 225;
      const pulse = Math.sin(progress * Math.PI);
      context.globalAlpha = pulse * (0.35 + random(index + 1291) * 0.5);
      context.font = `${Math.round(fontSize * (0.65 + pulse * 0.8))}px monospace`;
      const glyph = ERASE_GLYPHS[Math.floor(random(index + 4513) * ERASE_GLYPHS.length)];
      context.fillText(glyph, x + cellWidth / 2, y + cellHeight / 2);
    }
  }
  context.restore();
}

export function AsciiLoader() {
  const [phase, setPhase] = useState<"loading" | "leaving" | "hidden">("loading");
  const artRef = useRef<HTMLCanvasElement>(null);
  const skipRef = useRef<HTMLButtonElement>(null);
  const dismissRef = useRef<() => void>(() => {});

  useEffect(() => {
    const main = document.querySelector("main");
    const previousInert = main?.inert ?? false;
    const previousOverflow = document.body.style.overflow;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const canvas = artRef.current;
    const context = canvas?.getContext("2d");
    const started = performance.now();
    let width = 0, height = 0, columns = 0, rows = 0;
    let cellWidth = 0, cellHeight = 0, fontSize = 12;
    let accent = "", paper = "";
    let drops: Drop[] = [];
    let frame = 0, last = 0;
    let minTimer = 0, maxTimer = 0, exitTimer = 0;
    let exitStarted = 0;
    let finishing = false, finished = false;
    if (main) main.inert = true;
    document.body.style.overflow = "hidden";

    function release() {
      if (main) main.inert = previousInert;
      document.body.style.overflow = previousOverflow;
    }
    function finish() {
      finished = true;
      cancelAnimationFrame(frame);
      observer.disconnect();
      window.removeEventListener("resize", resize);
      clearTimeout(minTimer);
      clearTimeout(maxTimer);
      clearTimeout(exitTimer);
      release();
      // Keep keyboard focus in the document when the focused skip button leaves.
      if (document.activeElement === skipRef.current)
        main?.querySelector<HTMLAnchorElement>("a")?.focus({ preventScroll: true });
      setPhase("hidden");
    }
    function dismiss(immediate = false) {
      if (finishing || finished) return;
      finishing = true;
      if (immediate || motion.matches) { finish(); return; }
      exitStarted = performance.now();
      setPhase("leaving");
      exitTimer = window.setTimeout(finish, WAVE_EXIT_DURATION);
    }
    function checkReady() {
      const assets = document.querySelectorAll<HTMLElement>("[data-intro-ready]");
      const ready = Array.from(assets).every((asset) => asset.dataset.introReady === "true");
      if (performance.now() - started >= INTRO_DURATION && ready) dismiss();
    }
    function animate(now: number) {
      if (finished) return;
      if (now - last >= 45 && context && columns && rows) {
        last = now;
        context.clearRect(0, 0, width, height);
        context.fillStyle = paper;
        context.fillRect(0, 0, width, height);
        context.fillStyle = accent;
        const lines = asciiFrame(now - started, columns, rows, cellHeight / cellWidth, drops);
        for (let row = 0; row < lines.length; row++)
          context.fillText(lines[row], 0, row * cellHeight);
        if (exitStarted)
          eraseWithAsciiWave(
            context, now - exitStarted, width, height, columns, rows,
            cellWidth, cellHeight, fontSize, accent,
          );
      }
      frame = requestAnimationFrame(animate);
    }
    function resize() {
      if (!canvas || !context) return;
      width = window.innerWidth;
      height = window.innerHeight;
      const ratio = Math.min(devicePixelRatio || 1, 2);
      fontSize = width < 600 ? 10 : 12;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
      context.font = `${fontSize}px monospace`;
      context.textBaseline = "top";
      const styles = getComputedStyle(canvas);
      accent = styles.getPropertyValue("--accent").trim();
      paper = styles.getPropertyValue("--paper").trim();
      context.fillStyle = accent;
      cellWidth = context.measureText("M").width;
      cellHeight = fontSize * 1.2;
      columns = Math.ceil(width / cellWidth);
      rows = Math.ceil(height / cellHeight);
      drops = makeRain(columns, rows, cellHeight / cellWidth);
    }
    function onKey(event: KeyboardEvent) {
      if (finished) return;
      if (event.key === "Escape") dismiss(true);
      if (event.key === "Tab") {
        event.preventDefault();
        skipRef.current?.focus();
      }
    }
    function onMotionChange() { if (motion.matches) dismiss(true); }

    const observer = new MutationObserver(checkReady);
    observer.observe(document.body, {
      subtree: true, attributes: true, attributeFilter: ["data-intro-ready"],
    });
    dismissRef.current = () => dismiss(true);
    resize();
    window.addEventListener("resize", resize);
    frame = requestAnimationFrame((now) => {
      if (motion.matches) { dismiss(true); return; }
      skipRef.current?.focus({ preventScroll: true });
      animate(now);
    });
    // The intro has time to resolve, but slow/failed assets never trap visitors.
    minTimer = window.setTimeout(checkReady, INTRO_DURATION + 50);
    maxTimer = window.setTimeout(() => dismiss(), INTRO_DURATION + 600);
    document.addEventListener("keydown", onKey);
    motion.addEventListener("change", onMotionChange);
    return () => {
      finished = true;
      cancelAnimationFrame(frame);
      clearTimeout(minTimer);
      clearTimeout(maxTimer);
      clearTimeout(exitTimer);
      observer.disconnect();
      window.removeEventListener("resize", resize);
      document.removeEventListener("keydown", onKey);
      motion.removeEventListener("change", onMotionChange);
      release();
      dismissRef.current = () => {};
    };
  }, []);

  if (phase === "hidden") return null;
  return (
    <div className={`intro-loader ${phase === "leaving" ? "intro-leaving" : ""}`}
      role="dialog" aria-modal="true" aria-label="loading portfolio">
      <canvas ref={artRef} className="intro-ascii" aria-hidden="true" />
      <div className="intro-topline" aria-hidden="true">
        <span>gurshaan gill</span>
        <span>ripples / 001</span>
      </div>
      <div className="intro-bottomline">
        <p role="status">{phase === "leaving" ? "welcome in." : "a drop becomes a current..."}</p>
        <button ref={skipRef} type="button" onClick={() => dismissRef.current()}>
          [skip intro]
        </button>
      </div>
    </div>
  );
}
