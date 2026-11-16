"use client";

import { useEffect, useRef } from "react";

const glyphs = "  ·.:+*#%@";
const noiseGlyphs = "01<>/\\[]{}+=*";

const hash = (value: number) => {
  const n = Math.sin(value * 127.1) * 43758.5453;
  return n - Math.floor(n);
};

export function AsciiSkyline() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const context = canvas.getContext("2d");
    if (!context) return;

    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const pointer = { x: -10, y: -10, active: false };
    const started = performance.now();
    let frame = 0;
    let width = 0;
    let height = 0;
    let lastDraw = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const ratio = Math.min(window.devicePixelRatio || 1, 2);
      width = rect.width;
      height = rect.height;
      canvas.width = Math.round(width * ratio);
      canvas.height = Math.round(height * ratio);
      context.setTransform(ratio, 0, 0, ratio, 0, 0);
    };

    const draw = (time: number) => {
      if (time - lastDraw < 42 && !reduced) {
        frame = requestAnimationFrame(draw);
        return;
      }
      lastDraw = time;
      const styles = getComputedStyle(document.documentElement);
      const ink = styles.getPropertyValue("--ink").trim();
      const muted = styles.getPropertyValue("--muted").trim();
      const accent = styles.getPropertyValue("--accent").trim();
      const canvasColor = styles.getPropertyValue("--canvas").trim();
      const columns = Math.max(48, Math.floor(width / 7.4));
      const rows = Math.max(18, Math.floor(height / 11));
      const cellWidth = width / columns;
      const cellHeight = height / rows;
      const progress = reduced ? 1 : Math.min(1, (time - started) / 1300);
      const motion = reduced ? 0 : time * 0.001;

      context.fillStyle = canvasColor;
      context.fillRect(0, 0, width, height);
      context.font = `${Math.max(8, cellHeight * 0.92)}px "SFMono-Regular", Consolas, monospace`;
      context.textAlign = "center";
      context.textBaseline = "middle";

      for (let row = 0; row < rows; row += 1) {
        for (let column = 0; column < columns; column += 1) {
          const x = column / columns;
          const y = row / rows;
          const district = Math.floor(column / 4);
          const buildingTop = 0.49 + hash(district * 4.1) * 0.2;
          const cnDistance = Math.abs(x - 0.275);
          const cnSpire = y > 0.13 && y < 0.55 && cnDistance < 0.0045;
          const cnPod =
            y > 0.39 &&
            y < 0.46 &&
            cnDistance < 0.025 - Math.abs(y - 0.425) * 0.2;
          const cnStem =
            y >= 0.45 &&
            y < 0.79 &&
            cnDistance < 0.006 + (y - 0.45) * 0.035;
          const building =
            y > buildingTop &&
            y < 0.8 &&
            hash(district * 9.7) > 0.08;
          const ground = y >= 0.8;
          const star =
            y < 0.56 &&
            hash(column * 91 + row * 37) > 0.982 &&
            Math.sin(motion * 2 + column) > -0.5;
          const signalBand =
            y > 0.23 &&
            y < 0.65 &&
            Math.abs(
              y -
                (0.38 +
                  Math.sin(x * 10 + motion * 0.75) * 0.045 +
                  Math.sin(x * 23 - motion) * 0.014),
            ) < 0.006;

          let value = 0;
          if (star) value = 0.58;
          if (signalBand) value = Math.max(value, 0.26);
          if (building) {
            const windowOn =
              hash(column * 13 + row * 29 + Math.floor(motion * 0.8)) > 0.7;
            value = windowOn ? 0.74 : 0.34;
          }
          if (ground) {
            value = Math.max(
              0.16,
              0.5 +
                Math.sin(column * 0.7 + motion) * 0.13 -
                (y - 0.8) * 1.8,
            );
          }
          if (cnSpire || cnStem) value = 0.9;
          if (cnPod) value = 1;

          const px = (column + 0.5) * cellWidth;
          const py = (row + 0.5) * cellHeight;
          const dx = px / width - pointer.x;
          const dy = py / height - pointer.y;
          const spotlight =
            pointer.active &&
            dx * dx + dy * dy < 0.012 + Math.sin(motion) * 0.002;
          const revealAt = hash(column * 17.3 + row * 71.9) * 0.9;
          const revealed = progress >= revealAt;

          if (!revealed) {
            if (
              progress + 0.13 < revealAt ||
              hash(column + row + time) < 0.62
            )
              continue;
            const randomGlyph =
              noiseGlyphs[
                Math.floor(
                  hash(column * row + Math.floor(time / 60)) *
                    noiseGlyphs.length,
                )
              ];
            context.fillStyle = muted;
            context.fillText(randomGlyph, px, py);
            continue;
          }

          if (value <= 0.08) continue;
          const index = Math.min(
            glyphs.length - 1,
            Math.max(1, Math.floor(value * glyphs.length)),
          );
          context.fillStyle = spotlight ? accent : value > 0.62 ? ink : muted;
          context.fillText(glyphs[index], px, py);
        }
      }

      if (!reduced) frame = requestAnimationFrame(draw);
    };

    const move = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = (event.clientX - rect.left) / rect.width;
      pointer.y = (event.clientY - rect.top) / rect.height;
      pointer.active = true;
      if (reduced) draw(performance.now());
    };
    const leave = () => {
      pointer.active = false;
      if (reduced) draw(performance.now());
    };

    const observer = new ResizeObserver(() => {
      resize();
      if (reduced) draw(performance.now());
    });
    observer.observe(canvas);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerleave", leave);
    resize();
    frame = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <figure className="canvas-shell">
      <canvas
        ref={canvasRef}
        className="ascii-canvas"
        aria-label="An animated ASCII interpretation of the Toronto skyline"
      />
      <figcaption className="canvas-caption">
        <span>toronto / 43.6532°n</span>
        <span className="signal">● live signal</span>
      </figcaption>
    </figure>
  );
}
