"use client";

import { useEffect, useRef, type ReactNode } from "react";

// Blocks whose text is revealed as it scrolls into view.
const BLOCKS = "h2, p, li, figcaption, .tex-block";
// Elements revealed as one unit instead of being split into words.
const ATOMIC = ".katex, .katex-display, code, svg";
// A line starts revealing when its top crosses REVEAL_AT of the viewport height, and
// finishes (left to right) after scrolling a further REVEAL_SPAN of the viewport.
const REVEAL_AT = 0.85;
const REVEAL_SPAN = 0.08;

type Split = { original: Text; parts: Node[] };
type Line = { top: number; words: HTMLElement[]; progress: number };

/**
 * Reveals text line by line, top to bottom, as the reader scrolls. After hydration the
 * words of each block are wrapped in spans and grouped into visual lines. Each line's
 * scroll progress (--p) and each word's place in its line (--i of --n) drive opacity in
 * CSS (see `.reveal-word`). The original text nodes are put back on unmount, so React's
 * DOM stays intact.
 */
export function ScrollReveal({ children, className }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = ref.current;
    if (!root || matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const splits: Split[] = [];
    const units: HTMLElement[] = [];

    const walk = (node: Node) => {
      for (const child of [...node.childNodes]) {
        if (child instanceof Element) {
          if (child.matches(ATOMIC)) {
            child.classList.add("reveal-word");
            units.push(child as HTMLElement);
          } else {
            walk(child);
          }
        } else if (child instanceof Text && child.data.trim()) {
          const parts: Node[] = child.data.split(/(\s+)/).filter(Boolean).map((piece) => {
            if (/^\s+$/.test(piece)) return document.createTextNode(piece);
            const span = document.createElement("span");
            span.className = "reveal-word";
            span.textContent = piece;
            units.push(span);
            return span;
          });
          child.replaceWith(...parts);
          splits.push({ original: child, parts });
        }
      }
    };

    for (const block of root.querySelectorAll<HTMLElement>(BLOCKS)) {
      if (!block.parentElement?.closest(BLOCKS)) walk(block);
    }

    // Group words into visual lines (in reading order) using their page position.
    let lines: Line[] = [];
    const measure = () => {
      lines = [];
      let current: Line | null = null;
      let currentBottom = -Infinity;
      for (const word of units) {
        const rect = word.getBoundingClientRect();
        const top = rect.top + window.scrollY;
        const middle = top + rect.height / 2;
        if (!current || middle > currentBottom) {
          current = { top, words: [], progress: -1 };
          currentBottom = top + rect.height;
          lines.push(current);
        }
        current.top = Math.min(current.top, top);
        currentBottom = Math.max(currentBottom, top + rect.height);
        current.words.push(word);
      }
      for (const line of lines) {
        line.words.forEach((word, i) => {
          word.style.setProperty("--i", String(i));
          word.style.setProperty("--n", String(line.words.length));
        });
      }
    };

    let frame = 0;
    const update = () => {
      frame = 0;
      const height = window.innerHeight;
      const atBottom = window.scrollY + height >= document.documentElement.scrollHeight - 2;
      for (const line of lines) {
        const raw = atBottom
          ? 1
          : (REVEAL_AT * height - (line.top - window.scrollY)) / (REVEAL_SPAN * height);
        const progress = Math.min(1, Math.max(0, raw));
        if (progress === line.progress) continue;
        line.progress = progress;
        for (const word of line.words) word.style.setProperty("--p", String(progress));
      }
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(update);
    };
    const remeasure = () => {
      measure();
      schedule();
    };

    measure();
    update();
    const resizeObserver = new ResizeObserver(remeasure);
    resizeObserver.observe(root);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", remeasure);

    return () => {
      cancelAnimationFrame(frame);
      resizeObserver.disconnect();
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", remeasure);
      for (const { original, parts } of splits) {
        parts[0].parentNode?.insertBefore(original, parts[0]);
        for (const part of parts) part.parentNode?.removeChild(part);
      }
      for (const unit of units) {
        unit.classList.remove("reveal-word");
        for (const name of ["--i", "--n", "--p"]) unit.style.removeProperty(name);
      }
    };
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
