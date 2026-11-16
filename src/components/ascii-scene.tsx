"use client";

import { useEffect, useRef, useState } from "react";

type GlyphGroup = {
  char: string;
  instances: [number, number, number, string][];
};

export function AsciiScene() {
  const ref = useRef<HTMLCanvasElement>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    const image = document.createElement("canvas");
    const ink = image.getContext("2d");
    const monochrome = document.createElement("canvas");
    const gray = monochrome.getContext("2d");
    if (!ink || !gray) return;
    const controller = new AbortController();
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const pointer = { x: 0, y: 0, active: false };
    let groups: GlyphGroup[] = [];
    let width = 0, height = 0, ratio = 1;
    let frame = 0, last = 0, strength = 0;
    let disposed = false;
    const noise = (seed: number) => {
      const value = Math.sin(seed * 127.1) * 43758.5453;
      return value - Math.floor(value);
    };

    function schedule() {
      if (!disposed && !document.hidden && !frame)
        frame = requestAnimationFrame(draw);
    }

    function draw(time: number) {
      frame = 0;
      if (!groups.length || !width || document.hidden) return;
      if (time - last < 32 && !motion.matches) { schedule(); return; }
      last = time;
      const target = pointer.active ? 1 : 0;
      strength = motion.matches ? target : strength + (target - strength) * 0.16;
      if (strength < 0.003) strength = 0;
      ctx!.clearRect(0, 0, width, height);
      ctx!.drawImage(monochrome, 0, 0, width, height);

      if (strength) {
        const radius = Math.min(115, width * 0.28);
        const tile = 5;
        const left = Math.max(0, Math.floor((pointer.x - radius) / tile) * tile);
        const top = Math.max(0, Math.floor((pointer.y - radius) / tile) * tile);
        const right = Math.min(width, pointer.x + radius);
        const bottom = Math.min(height, pointer.y + radius);
        // A stable, irregular selection of small patches scatters near the cursor.
        // Blend a little original color into those patches, keeping the rest gray.
        for (let y = top; y < bottom; y += tile) {
          for (let x = left; x < right; x += tile) {
            const dx = x + tile / 2 - pointer.x;
            const dy = y + tile / 2 - pointer.y;
            const distance = Math.hypot(dx, dy);
            if (distance >= radius) continue;
            const seed = x * 13 + y * 71;
            const random = noise(seed);
            if (random < 0.32) continue;
            const falloff = (1 - distance / radius) ** 1.2;
            const scatter = motion.matches ? 0 : 8 * falloff * strength;
            const angle = noise(seed + 9) * Math.PI * 2;
            const drift = 0.7 + Math.sin(time * 0.003 + seed) * 0.3;
            const w = Math.min(tile, width - x);
            const h = Math.min(tile, height - y);
            const sx = Math.max(0, Math.min(width - w, x + Math.cos(angle) * scatter * drift));
            const sy = Math.max(0, Math.min(height - h, y + Math.sin(angle) * scatter * drift));
            ctx!.drawImage(monochrome, sx * ratio, sy * ratio, w * ratio, h * ratio, x, y, w, h);
            ctx!.globalAlpha = (0.2 + random * 0.35) * falloff * strength;
            ctx!.drawImage(image, sx * ratio, sy * ratio, w * ratio, h * ratio, x, y, w, h);
            ctx!.globalAlpha = 1;
          }
        }
      }
      if (!motion.matches && (pointer.active || strength > 0)) schedule();
    }

    function resize() {
      if (!groups.length) return;
      const rect = canvas!.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      if (!width || !height) return;
      ratio = Math.min(devicePixelRatio || 1, 2);
      canvas!.width = image.width = monochrome.width = Math.round(width * ratio);
      canvas!.height = image.height = monochrome.height = Math.round(height * ratio);
      ctx!.setTransform(ratio, 0, 0, ratio, 0, 0);
      ink!.setTransform(ratio, 0, 0, ratio, 0, 0);
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
      for (const group of groups) {
        for (const [x, y] of group.instances) {
          minX = Math.min(minX, x); maxX = Math.max(maxX, x);
          minY = Math.min(minY, y); maxY = Math.max(maxY, y);
        }
      }
      // Cover the banner without squashing the glyphs; crop around the bridge.
      const imageWidth = maxX - minX + 0.6;
      const imageHeight = maxY - minY + 1;
      const scale = Math.max(width / imageWidth, height / imageHeight);
      const offsetX = (width - imageWidth * scale) / 2;
      const offsetY = (height - imageHeight * scale) * 0.55;
      ink!.fillStyle = "#000";
      ink!.fillRect(0, 0, width, height);
      ink!.font = `${scale}px monospace`;
      ink!.textAlign = "center";
      ink!.textBaseline = "middle";
      for (const group of groups) {
        if (!group.char.trim()) continue;
        for (const [x, y, , color] of group.instances) {
          ink!.fillStyle = color;
          ink!.fillText(group.char, offsetX + (x - minX + 0.3) * scale, offsetY + (maxY - y + 0.5) * scale);
        }
      }
      // Build the grayscale cache once, rather than filtering every frame.
      const pixels = ink!.getImageData(0, 0, image.width, image.height);
      for (let index = 0; index < pixels.data.length; index += 4) {
        const luminance = Math.round(
          pixels.data[index] * 0.2126 +
          pixels.data[index + 1] * 0.7152 +
          pixels.data[index + 2] * 0.0722,
        );
        pixels.data[index] = pixels.data[index + 1] = pixels.data[index + 2] = luminance;
      }
      gray!.putImageData(pixels, 0, 0);
      schedule();
    }

    function move(event: PointerEvent) {
      const rect = canvas!.getBoundingClientRect();
      pointer.x = event.clientX - rect.left;
      pointer.y = event.clientY - rect.top;
      pointer.active = true;
      schedule();
    }
    function leave() { pointer.active = false; schedule(); }
    function release(event: PointerEvent) { if (event.pointerType !== "mouse") leave(); }
    function onVisibility() {
      if (document.hidden) {
        cancelAnimationFrame(frame); frame = 0; pointer.active = false; strength = 0;
      } else schedule();
    }

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    canvas.addEventListener("pointermove", move);
    canvas.addEventListener("pointerdown", move);
    canvas.addEventListener("pointerleave", leave);
    canvas.addEventListener("pointerup", release);
    canvas.addEventListener("pointercancel", leave);
    document.addEventListener("visibilitychange", onVisibility);
    motion.addEventListener("change", schedule);
    fetch("/ascii/scene.json", { signal: controller.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error("Could not load ASCII image");
        const data: GlyphGroup[] = await response.json();
        if (disposed) return;
        groups = data;
        resize();
        setStatus("ready");
      })
      .catch(() => { if (!disposed) setStatus("error"); });

    return () => {
      disposed = true;
      controller.abort();
      cancelAnimationFrame(frame);
      observer.disconnect();
      canvas.removeEventListener("pointermove", move);
      canvas.removeEventListener("pointerdown", move);
      canvas.removeEventListener("pointerleave", leave);
      canvas.removeEventListener("pointerup", release);
      canvas.removeEventListener("pointercancel", leave);
      document.removeEventListener("visibilitychange", onVisibility);
      motion.removeEventListener("change", schedule);
    };
  }, []);

  return (
    <figure className="ascii-scene">
      <div className="ascii-scene-frame">
        <canvas ref={ref} data-intro-ready={status !== "loading"} role="img" aria-label="a black-and-white ascii banner of chongqing at night; hovering scatters small patches and reveals hints of color" />
        {status !== "ready" && (
          <p className="scene-status" role="status">
            {status === "loading" ? "assembling ascii image..." : "the ascii image could not load. please refresh to try again."}
          </p>
        )}
      </div>
    </figure>
  );
}
