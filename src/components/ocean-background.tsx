"use client";

import { useEffect, useRef } from "react";
import { BACKGROUND_PAUSE_EVENT, BACKGROUND_PAUSE_STORAGE } from "@/lib/background-pause";

// One ocean pixel is this many css pixels. The shader runs once per ocean pixel, so a
// smaller number costs more as well as looking finer.
const PIXEL = 2;
// Slow water on a coarse grid looks the same at 30 fps as at 60, for half the work.
const FRAME_MS = 1000 / 30;
// The frame shown when the animation can't run (paused or reduced motion).
const START_SECONDS = 40;

const VERTEX = `
attribute vec2 corner;
void main() { gl_Position = vec4(corner, 0.0, 1.0); }
`;

// The sea from straight above. A height field of travelling waves is lit from one side, foam
// is drawn as thin broken lines, and the result is dithered to pure ink or nothing.
const FRAGMENT = `
precision highp float;
uniform vec2 size;     // in ocean pixels
uniform float time;
uniform vec3 ink;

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

// Sharp-crested waves that mostly follow the wind (+x here), each one bending the next.
float swell(vec2 p) {
  float sum = 0.0, total = 0.0, amp = 1.0, freq = 0.9, speed = 0.8;
  for (int i = 0; i < 9; i++) {
    float k = float(i);
    float angle = 0.75 * sin(k * 2.4 + 0.6);
    vec2 dir = vec2(cos(angle), sin(angle));
    float phase = dot(dir, p) * freq - time * speed + k * 1.9;
    float crest = exp(sin(phase) - 1.0);
    p -= dir * crest * cos(phase) * amp * 0.3;
    sum += crest * amp;
    total += amp;
    amp *= 0.8;
    freq *= 1.36;
    speed *= 1.16;
  }
  return sum / total;
}

// Distance to the nearest border between slowly wandering cells. The borders are the net of
// bright lines that light makes on moving water.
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

void main() {
  vec2 cell = floor(gl_FragCoord.xy);
  // turn the sea so the wind blows across and down
  vec2 p = mat2(0.5, 0.87, -0.87, 0.5) * cell / 30.0;

  vec2 bend = vec2(fbm(p * 0.2 + time * 0.03), fbm(p * 0.2 + 4.7 - time * 0.02)) - 0.47;
  vec2 q = p + bend * 3.0;
  float e = 0.05;
  float h = swell(q * 0.62);
  float slope = (swell((q + vec2(e, 0.0)) * 0.62) - h) / e;
  float crest = smoothstep(0.34, 0.66, h);
  float lit = clamp(0.35 - slope * 1.6, 0.0, 1.0);
  // gusts: some stretches are rough, others nearly flat
  float gust = smoothstep(0.3, 0.66, fbm(p * 0.14 - time * 0.02));

  // the net sways with the water and is squeezed along the wind; a finer one sits inside it
  vec2 r = q + 0.28 * sin(q.yx * vec2(1.7, 1.3) + time * vec2(0.6, 0.5)) + vec2(h * 0.5, 0.0);
  r *= vec2(0.95, 0.6);
  float wide = net(r, time * 0.6);
  float fine = net(r * 2.3 + 3.1, time * 0.8);
  float glow = pow(1.0 - smoothstep(0.0, 0.55, wide), 2.0);
  float lines = 1.0 - smoothstep(0.03, 0.12, wide);
  float threads = 1.0 - smoothstep(0.03, 0.16, fine);

  // foam breaks up along the highest crests
  float foam = smoothstep(0.6, 0.9, crest * 0.75 + (fbm(q * 2.4) - 0.3) * 0.7) * gust;

  float tone = lit * lit * 0.22 + glow * (0.1 + 0.3 * crest) + lines * (0.16 + 0.6 * crest)
    + threads * crest * 0.3 + foam * 0.5 - 0.02;

  // Calmer water behind the text column (720 css pixels wide) and more life at the sides.
  float side = smoothstep(150.0, 260.0, abs(cell.x - size.x * 0.5));
  tone *= mix(0.4, 1.0, side);

  float on = step(bayer8(cell) + 0.008, tone);
  gl_FragColor = vec4(ink, 1.0) * on;
}
`;

function createOcean(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl", { antialias: false, depth: false, stencil: false });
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
  const ink = gl.getUniformLocation(program, "ink");
  return (seconds: number) => {
    const shade = document.documentElement.dataset.theme === "light" ? 0 : 1;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(size, canvas.width, canvas.height);
    gl.uniform1f(time, seconds);
    gl.uniform3f(ink, shade, shade, shade);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

/** A black and white pixel ocean, seen from above, fixed behind every page. */
export function OceanBackground() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    let draw = createOcean(canvas);
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let paused = localStorage.getItem(BACKGROUND_PAUSE_STORAGE) === "true";
    let seconds = START_SECONDS;
    let last = 0;
    let frame = 0;

    const animate = (now: number) => {
      frame = requestAnimationFrame(animate);
      // a little slack so a 60 Hz display reliably draws every other frame
      if (now - last < FRAME_MS - 4) return;
      // a long gap (a hidden tab) shouldn't make the water jump
      seconds += Math.min(now - last, 100) / 1000;
      last = now;
      draw?.(seconds);
    };
    const update = () => {
      cancelAnimationFrame(frame);
      draw?.(seconds);
      if (!paused && !motion.matches) {
        last = performance.now();
        frame = requestAnimationFrame(animate);
      }
    };
    const resize = () => {
      canvas.width = Math.ceil(window.innerWidth / PIXEL);
      canvas.height = Math.ceil(window.innerHeight / PIXEL);
      // resizing clears the canvas, so fill it again before the next paint
      draw?.(seconds);
    };
    const changePause = (event: Event) => {
      paused = (event as CustomEvent<boolean>).detail === true;
      update();
    };
    const lose = (event: Event) => {
      event.preventDefault();
      draw = null;
    };
    const restore = () => {
      draw = createOcean(canvas);
      update();
    };
    const themeObserver = new MutationObserver(() => draw?.(seconds));

    resize();
    update();
    themeObserver.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    window.addEventListener("resize", resize);
    window.addEventListener(BACKGROUND_PAUSE_EVENT, changePause);
    motion.addEventListener("change", update);
    canvas.addEventListener("webglcontextlost", lose);
    canvas.addEventListener("webglcontextrestored", restore);
    return () => {
      cancelAnimationFrame(frame);
      themeObserver.disconnect();
      window.removeEventListener("resize", resize);
      window.removeEventListener(BACKGROUND_PAUSE_EVENT, changePause);
      motion.removeEventListener("change", update);
      canvas.removeEventListener("webglcontextlost", lose);
      canvas.removeEventListener("webglcontextrestored", restore);
    };
  }, []);

  return <canvas ref={ref} className="ocean-background" aria-hidden="true" />;
}
