"use client";

import { useEffect } from "react";

const NAV = '.site-header nav[aria-label="primary navigation"]';

type Hover = { nav: HTMLElement; marker: HTMLElement; item: HTMLElement };

/** the nav item (direct <a>/<button> child of the header nav) under an event target, if any */
function navItemFrom(target: EventTarget | null): { nav: HTMLElement; item: HTMLElement } | null {
  if (!(target instanceof Element)) return null;
  const item = target.closest<HTMLElement>("a, button");
  const nav = item?.parentElement;
  if (!item || !nav?.matches(NAV)) return null;
  return { nav, item };
}

/** the nav's highlight element, created the first time the nav is hovered */
function markerFor(nav: HTMLElement): HTMLElement {
  let marker = nav.querySelector<HTMLElement>(":scope > .nav-magnet");
  if (!marker) {
    marker = document.createElement("span");
    marker.className = "nav-magnet";
    marker.setAttribute("aria-hidden", "true");
    nav.append(marker);
    // switches the css from per-item hover backgrounds to this sliding highlight
    nav.dataset.magnet = "";
  }
  return marker;
}

function place({ nav, marker, item }: Hover) {
  const box = nav.getBoundingClientRect();
  const rect = item.getBoundingClientRect();
  marker.style.width = `${rect.width}px`;
  marker.style.height = `${rect.height}px`;
  marker.style.transform = `translate(${rect.left - box.left}px, ${rect.top - box.top}px)`;
}

/**
 * Magnetic hover for the header nav: a single highlight that slides from item to item and
 * stays on the last item while the cursor crosses the gap to the next one. It holds still
 * while an item is hovered; it only moves between items. Each page renders its own header, so this listens on the document
 * once (mounted in the root layout) instead of wiring up every page's nav.
 */
export function NavMagnet() {
  useEffect(() => {
    let hover: Hover | null = null;

    const hide = () => {
      if (hover) hover.marker.dataset.visible = "false";
      hover = null;
    };

    const onOver = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      const found = navItemFrom(event.target);
      if (!found) return;
      const marker = markerFor(found.nav);
      const next = { ...found, marker };
      if (hover?.item === next.item && marker.dataset.visible === "true") return; // moving within the icon/svg
      if (marker.dataset.visible !== "true") {
        // appearing: jump straight to the item, then fade in
        marker.dataset.instant = "";
        place(next);
        void marker.offsetWidth; // commit the position before transitions come back
        delete marker.dataset.instant;
        marker.dataset.visible = "true";
      } else {
        place(next);
      }
      hover = next;
    };

    const onOut = (event: PointerEvent) => {
      if (!hover) return;
      const to = event.relatedTarget;
      if (!(to instanceof Node) || !hover.nav.contains(to)) hide();
    };

    // the animal / play-pause / theme buttons change width when clicked
    const onClick = () => {
      if (hover) requestAnimationFrame(() => hover && place(hover));
    };

    const onResize = () => hover && place(hover);

    document.addEventListener("pointerover", onOver);
    document.addEventListener("pointerout", onOut);
    document.addEventListener("click", onClick);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("pointerover", onOver);
      document.removeEventListener("pointerout", onOut);
      document.removeEventListener("click", onClick);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return null;
}
