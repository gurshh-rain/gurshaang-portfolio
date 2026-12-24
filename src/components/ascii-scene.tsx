"use client";

import { useEffect, useRef, useState } from "react";
import { LocationHover } from "./location-hover";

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
    // the glyphs are rendered once (in their original colors) into this offscreen cache
    const image = document.createElement("canvas");
    const ink = image.getContext("2d");
    if (!ink) return;
    const controller = new AbortController();
    let groups: GlyphGroup[] = [];
    let width = 0, height = 0, ratio = 1;
    let frame = 0;
    let disposed = false;

    function schedule() {
      if (!disposed && !document.hidden && !frame)
        frame = requestAnimationFrame(draw);
    }

    function draw() {
      frame = 0;
      if (!groups.length || !width || document.hidden) return;
      ctx!.clearRect(0, 0, width, height);
      ctx!.drawImage(image, 0, 0, width, height);
    }

    function resize() {
      if (!groups.length) return;
      const rect = canvas!.getBoundingClientRect();
      width = rect.width;
      height = rect.height;
      if (!width || !height) return;
      ratio = Math.min(devicePixelRatio || 1, 2);
      canvas!.width = image.width = Math.round(width * ratio);
      canvas!.height = image.height = Math.round(height * ratio);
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
      schedule();
    }

    function onVisibility() {
      if (document.hidden) {
        cancelAnimationFrame(frame); frame = 0;
      } else schedule();
    }

    const observer = new ResizeObserver(resize);
    observer.observe(canvas);
    document.addEventListener("visibilitychange", onVisibility);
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
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return (
    <figure className="ascii-scene">
      <LocationHover className="ascii-scene-frame" place="chongqing, china">
        <canvas ref={ref} role="img" aria-label="a color ascii banner of chongqing, china at night" />
        {status !== "ready" && (
          <p className="scene-status" role="status">
            {status === "loading" ? "assembling ascii image..." : "the ascii image could not load. please refresh to try again."}
          </p>
        )}
      </LocationHover>
    </figure>
  );
}
