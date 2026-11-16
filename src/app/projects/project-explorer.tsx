"use client";

import { useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { projects } from "../data";
import styles from "./projects.module.css";

export function ProjectExplorer() {
  const [active, setActive] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  function activate(index: number, focus = false) {
    const next = (index + projects.length) % projects.length;
    setActive(next);
    if (focus) requestAnimationFrame(() => tabs.current[next]?.focus());
  }

  function handleKeys(event: KeyboardEvent, index: number) {
    const keys: Record<string, number> = {
      ArrowDown: index + 1,
      ArrowRight: index + 1,
      ArrowUp: index - 1,
      ArrowLeft: index - 1,
      Home: 0,
      End: projects.length - 1,
    };
    if (!(event.key in keys)) return;
    event.preventDefault();
    activate(keys[event.key], true);
  }

  return (
    <div className={styles.explorer}>
      <div className={styles.selector}>
        <div className={styles.selectorHeader} aria-hidden="true">
          <span>project signal</span>
          <span>{String(active + 1).padStart(2, "0")} / {String(projects.length).padStart(2, "0")}</span>
        </div>
        <div className={styles.tabs} role="tablist" aria-label="select a project" aria-orientation="vertical">
          {projects.map((project, index) => (
            <button
              key={project.number}
              ref={(element) => { tabs.current[index] = element; }}
              className={styles.tab}
              type="button"
              role="tab"
              id={`project-tab-${index}`}
              aria-controls={`project-panel-${index}`}
              aria-selected={active === index}
              tabIndex={active === index ? 0 : -1}
              onClick={() => activate(index)}
              onFocus={() => activate(index)}
              onPointerEnter={(event) => {
                if (event.pointerType === "mouse") activate(index);
              }}
              onKeyDown={(event) => handleKeys(event, index)}
            >
              <span className={styles.tabNumber}>{String(index + 1).padStart(2, "0")}</span>
              <span className={styles.tabText}>
                <span>{project.title}</span>
                <small>{project.category}</small>
              </span>
              <span className={styles.tabMarker} aria-hidden="true">{active === index ? "●" : "·"}</span>
            </button>
          ))}
        </div>
      </div>

      <div className={styles.workspace}>
        {projects.map((project, index) => (
          <section
            className={styles.panel}
            key={project.number}
            id={`project-panel-${index}`}
            role="tabpanel"
            aria-labelledby={`project-tab-${index}`}
            hidden={active !== index}
          >
            <div className={styles.readout}>
              <span>signal locked</span>
              <span>{project.category}</span>
              <span>{project.number.toLowerCase()}</span>
            </div>

            <figure className={styles.schematic} aria-label={`${project.title} schematic`}>
              <span className={styles.largeNumber} aria-hidden="true">
                {String(index + 1).padStart(2, "0")}
              </span>
              <span className={styles.axisX} aria-hidden="true" />
              <span className={styles.axisY} aria-hidden="true" />
              <pre aria-hidden="true">{project.glyph}</pre>
              <figcaption>live schematic / fig. {String(index + 1).padStart(2, "0")}</figcaption>
            </figure>

            <div className={styles.projectCopy}>
              <h2>{project.title}</h2>
              <p>{project.description}</p>
              <ul className={styles.stack} aria-label="technologies">
                {project.stack.map((tool) => <li key={tool}>{tool}</li>)}
              </ul>
            </div>

            <div className={styles.panelFooter}>
              <span aria-hidden="true">{"─".repeat(12)}</span>
              <div>
                <button type="button" onClick={() => activate(index - 1, true)} aria-label="previous project">← prev</button>
                <button type="button" onClick={() => activate(index + 1, true)} aria-label="next project">next →</button>
              </div>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
