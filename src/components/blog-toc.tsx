"use client";

import { useEffect, useState } from "react";
import styles from "./blog-toc.module.css";

export type TocItem = { id: string; label: string; children?: { id: string; label: string }[] };

// An anchor counts as "current" once its top has scrolled within this many pixels of the
// top of the viewport (a little below where a table-of-contents jump lands it).
const ACTIVE_LINE = 100;

/**
 * Fixed table of contents to the left of a blog post (wide screens only). Highlights the
 * section and subsection being read, and expands only the current section's subsections.
 */
export function BlogToc({ items }: { items: TocItem[] }) {
  const [active, setActive] = useState<{ section: string; sub: string | null }>({
    section: items[0]?.id ?? "",
    sub: null,
  });

  useEffect(() => {
    const anchors = items.flatMap((item) => [
      { section: item.id, sub: null as string | null, id: item.id },
      ...(item.children ?? []).map((child) => ({ section: item.id, sub: child.id, id: child.id })),
    ]);

    let frame = 0;
    const update = () => {
      frame = 0;
      const line = ACTIVE_LINE;
      const atBottom = window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      let current = anchors[0];
      for (const anchor of anchors) {
        const el = document.getElementById(anchor.id);
        if (el && (atBottom || el.getBoundingClientRect().top <= line)) current = anchor;
      }
      if (atBottom) current = anchors[anchors.length - 1];
      setActive((prev) =>
        prev.section === current.section && prev.sub === current.sub ? prev : { section: current.section, sub: current.sub },
      );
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
  }, [items]);

  return (
    <nav className={styles.toc} aria-label="table of contents">
      <p className={styles.heading}>contents</p>
      <ol className={styles.list}>
        {items.map((item) => {
          const open = item.id === active.section;
          return (
            <li key={item.id}>
              <a
                href={`#${item.id}`}
                className={`${styles.link} ${open ? styles.current : ""}`}
                aria-current={open && !active.sub ? "location" : undefined}
              >
                {item.label}
              </a>
              {item.children && open && (
                <ol className={styles.sublist}>
                  {item.children.map((child) => (
                    <li key={child.id}>
                      <a
                        href={`#${child.id}`}
                        className={`${styles.sublink} ${child.id === active.sub ? styles.current : ""}`}
                        aria-current={child.id === active.sub ? "location" : undefined}
                      >
                        {child.label}
                      </a>
                    </li>
                  ))}
                </ol>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
