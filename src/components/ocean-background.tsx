"use client";

import { useEffect, useRef } from "react";
import { WaterRipples } from "@/lib/water-ripples";

// One ocean pixel is this many css pixels. The shader runs once per ocean pixel, so a
// smaller number costs more as well as looking finer.
const PIXEL = 2;
// Slow water on a coarse grid looks the same at 30 fps as at 60, for half the work.
const FRAME_MS = 1000 / 30;
// The frame shown when the animation can't run (reduced motion).
const START_SECONDS = 40;

// On load the ocean appears in random 8 css pixel blocks from top to bottom, over about as long
// as the page content takes (page-pixels in globals.css).
const REVEAL_SECONDS = 1.3;
const REVEAL_BLOCK = 8 / PIXEL;

// The mouse ripples are simulated on a coarser grid: one cell per this many ocean pixels.
const RIPPLE_CELL = 4;

const VERTEX = `
attribute vec2 corner;
void main() { gl_Position = vec4(corner, 0.0, 1.0); }
`;

// The sea from straight above: dark water with broad paler patches, and foam that goes from
// broken threads, to lace, to solid white as it gets thicker. The result is dithered to pure
// ink or nothing.
const FRAGMENT = `
precision highp float;
uniform vec2 size;     // in ocean pixels
uniform float time;
uniform float reveal;  // 0 = nothing has appeared yet, 1 = everything has
uniform vec3 ink;
uniform sampler2D moved;    // see lib/water-ripples.ts
uniform sampler2D surface;
uniform vec2 weights;       // how solid each layer of foam is
uniform vec4 seeds;

float hash(vec2 p) {
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x),
             mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}

float fbm(vec2 p) {
  float sum = 0.0, amp = 0.5;
  for (int i = 0; i < 4; i++) {
    sum += amp * noise(p);
    p = mat2(1.6, 1.2, -1.2, 1.6) * p + 7.3;
    amp *= 0.5;
  }
  return sum;
}

// Distance to the nearest border between slowly wandering cells. Foam collects
// along the borders.
float net(vec2 p, float drift) {
  vec2 home = floor(p), f = fract(p);
  float first = 8.0, second = 8.0;
  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 g = vec2(float(x), float(y));
      vec2 seed = vec2(hash(home + g), hash(home + g + 17.7));
      float d = length(g + 0.5 + 0.42 * sin(drift + 6.283 * seed) - f);
      if (d < first) { second = first; first = d; }
      else second = min(second, d);
    }
  }
  return second - first;
}

float bayer2(vec2 a) { a = floor(a); return fract(a.x / 2.0 + a.y * a.y * 0.75); }
float bayer4(vec2 a) { return bayer2(a * 0.5) * 0.25 + bayer2(a); }
float bayer8(vec2 a) { return bayer4(a * 0.5) * 0.25 + bayer2(a); }

// One sheet of water and foam at p. Returns its tone and how much of that is foam. A sheet that
// is forming or dissolving (solid < 1) has thinner, more broken foam.
vec2 sheet(vec2 p, float solid, float wake) {
  // slow, wide currents bend everything; small eddies make the edges of the foam ragged
  vec2 current = vec2(fbm(p * 0.45 + time * 0.025), fbm(p * 0.45 + 5.2 - time * 0.02)) - 0.47;
  vec2 eddy = vec2(fbm(p * 2.3 - time * 0.05), fbm(p * 2.3 + 8.1 + time * 0.04)) - 0.47;
  vec2 q = p + current * 2.6 + eddy * 0.75;

  // how much foam there is here: none over most of the water, thick in a few places
  float thick = smoothstep(0.36, 0.74, fbm(p * 0.33 + current * 0.9 + vec2(3.7, time * 0.012)));
  thick *= solid;
  // threads thin out and break along their length
  float broken = noise(q * 1.9 + 11.0) * 0.6 + noise(p * 5.0) * 0.4;

  float wide = net(q * vec2(1.0, 0.75), time * 0.22);
  float fine = net(q * 2.4 + eddy + 3.1, time * 0.3);
  float width = (thick * 0.34 + 0.05 + wake * 0.09) * (broken * 1.7 - 0.42) - (1.0 - solid) * 0.06;
  float threads = smoothstep(0.02, -0.02, wide - width);
  float lace = smoothstep(0.03, -0.03, fine - (thick - 0.4 + wake * 0.15) * (broken * 1.1 - 0.05));
  // milky water just under the foam
  float milk = pow(1.0 - smoothstep(0.0, 0.6, wide), 2.0) * thick;

  // single bubbles, scattered around the foam
  vec2 spot = floor(p * 23.0 + current * 40.0);
  float bubbles = step(0.988 - 0.03 * thick, hash(spot)) * smoothstep(0.12, 0.4, thick)
    * step(0.5, noise(p * 1.7 + 2.0));

  // broad patches of deep and shallow water, with faint streaks
  float depth = smoothstep(0.36, 0.66, fbm(p * 0.28 + current * 0.5 + 20.0));
  float streaks = fbm(q * vec2(3.0, 1.2));

  float tone = depth * (0.05 + 0.2 * streaks) * solid + milk * 0.34
    + threads * (0.5 + 0.5 * thick) + lace * 0.6 + bubbles * 0.8;
  return vec2(tone, clamp(threads + lace + bubbles, 0.0, 1.0));
}

void main() {
  vec2 cell = floor(gl_FragCoord.xy);

  // each block appears at its own random moment, later the further down the screen it is
  vec2 block = floor(cell / ${REVEAL_BLOCK.toFixed(1)});
  float turn = hash(block + 0.5) * 0.5 + (1.0 - gl_FragCoord.y / size.y) * 0.5;
  if (turn >= reveal) {
    gl_FragColor = vec4(0.0);
    return;
  }

  // the foam is drawn wherever the water has carried it to
  vec4 carried = texture2D(moved, gl_FragCoord.xy / size) * ${RIPPLE_CELL.toFixed(1)};
  vec2 touched = texture2D(surface, gl_FragCoord.xy / size).xy;
  // the two sheets swap patch by patch rather than everywhere at once
  float patchy = noise(cell / 60.0) * 0.5;
  vec2 solid = vec2(smoothstep(patchy, patchy + 0.5, weights.x), 0.0);
  solid.y = 1.0 - solid.x;

  vec2 water = vec2(0.0);
  if (solid.x > 0.001) water += sheet((cell - carried.xy) / 46.0 + seeds.xy, solid.x, touched.y);
  if (solid.y > 0.001) water += sheet((cell - carried.zw) / 46.0 + seeds.zw, solid.y, touched.y);

  // the waves brighten and darken the water that is already there
  float tone = (water.x - 0.01) * (1.0 + clamp(touched.x, -0.7, 1.0) * 1.4);
  float foam = min(water.y, 1.0);

  // Calmer water behind the text column (720 css pixels wide) and more life at the sides.
  float side = smoothstep(150.0, 260.0, abs(cell.x - size.x * 0.5));
  tone *= mix(0.4, 1.0, side);

  float on = step(bayer8(cell) + 0.008, tone);
  // foam is bright, open water is faint; both are dimmer behind the text
  float strength = mix(0.4, 1.0, foam) * mix(0.55, 1.0, side);
  gl_FragColor = vec4(ink, 1.0) * on * strength;
}
`;

function createOcean(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", { antialias: false, depth: false, stencil: false });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type);
    if (!shader) return null;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);

  // one triangle that covers the whole screen
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const corner = gl.getAttribLocation(program, "corner");
  gl.enableVertexAttribArray(corner);
  gl.vertexAttribPointer(corner, 2, gl.FLOAT, false, 0, 0);

  const size = gl.getUniformLocation(program, "size");
  const time = gl.getUniformLocation(program, "time");
  const reveal = gl.getUniformLocation(program, "reveal");
  const ink = gl.getUniformLocation(program, "ink");
  const units = ["moved", "surface"].map((name, unit) => {
    gl.activeTexture(gl.TEXTURE0 + unit);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [setting, value] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ]) gl.texParameteri(gl.TEXTURE_2D, setting, value);
    gl.uniform1i(gl.getUniformLocation(program, name), unit);
    return unit;
  });
  const weights = gl.getUniformLocation(program, "weights");
  const seeds = gl.getUniformLocation(program, "seeds");
  return (seconds: number, water: WaterRipples, revealed: number) => {
    for (const unit of units) {
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, water.columns, water.rows, 0, gl.RGBA,
        gl.FLOAT, unit === 0 ? water.moved : water.surface);
    }
    gl.uniform2f(weights, ...water.weights());
    gl.uniform4f(seeds, ...water.layers[0].seed, ...water.layers[1].seed);
    const shade = document.documentElement.dataset.theme === "light" ? 0 : 1;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(size, canvas.width, canvas.height);
    gl.uniform1f(time, seconds);
    gl.uniform1f(reveal, revealed);
    gl.uniform3f(ink, shade, shade, shade);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

/** A black and white pixel ocean, seen from above, that the mouse can stir. */
export function OceanBackground() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let draw = createOcean(canvas);
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let seconds = START_SECONDS;
    let shown = 0;
    // no entrance with reduced motion: the ocean is simply there
    const revealed = () => (motion.matches ? 1 : shown);
    let last = 0;
    let frame = 0;
    let water = new WaterRipples(1, 1);

    const animate = (now: number) => {
      frame = requestAnimationFrame(animate);
      // a little slack so a 60 Hz display reliably draws every other frame
      if (now - last < FRAME_MS - 4) return;
      // a long gap (a hidden tab) shouldn't make the water jump
      const passed = Math.min(now - last, 100) / 1000;
      seconds += passed;
      shown = Math.min(1, shown + passed / REVEAL_SECONDS);
      last = now;
      water.step(passed, seconds);
      draw?.(seconds, water, revealed());
    };
    const update = () => {
      cancelAnimationFrame(frame);
      draw?.(seconds, water, revealed());
      if (!motion.matches) {
        last = performance.now();
        frame = requestAnimationFrame(animate);
      }
    };
    const resize = () => {
      canvas.width = Math.ceil(window.innerWidth / PIXEL);
      canvas.height = Math.ceil(window.innerHeight / PIXEL);
      const old = water;
      water = new WaterRipples(
        Math.ceil(canvas.width / RIPPLE_CELL), Math.ceil(canvas.height / RIPPLE_CELL));
      water.copyFrom(old);
      // resizing clears the canvas, so fill it again before the next paint
      draw?.(seconds, water, revealed());
    };
    // mouse position in ripple cells, counted from the bottom like the shader does
    const locate = (event: PointerEvent) => [
      event.clientX / PIXEL / RIPPLE_CELL,
      (canvas.height - event.clientY / PIXEL) / RIPPLE_CELL,
    ] as const;
    const move = (event: PointerEvent) => { if (!motion.matches) water.moveTo(...locate(event)); };
    const splash = (event: PointerEvent) => { if (!motion.matches) water.splash(...locate(event)); };
    const leave = () => water.lift();
    const lose = (event: Event) => {
      event.preventDefault();
      draw = null;
    };
    const restore = () => {
      draw = createOcean(canvas);
      update();
    };
    const themeObserver = new MutationObserver(() => draw?.(seconds, water, revealed()));

    resize();
    update();
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    window.addEventListener("resize", resize);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", splash, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    motion.addEventListener("change", update);
    canvas.addEventListener("webglcontextlost", lose);
    canvas.addEventListener("webglcontextrestored", restore);
    return () => {
      cancelAnimationFrame(frame);
      themeObserver.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", splash);
      document.documentElement.removeEventListener("pointerleave", leave);
      motion.removeEventListener("change", update);
      canvas.removeEventListener("webglcontextlost", lose);
      canvas.removeEventListener("webglcontextrestored", restore);
    };
  }, []);

  return <canvas ref={ref} className="ocean-background" aria-hidden="true" />;
}
