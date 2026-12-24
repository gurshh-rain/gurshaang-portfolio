"use client";

import { useRef, useSyncExternalStore, type ReactNode } from "react";
import { createPortal } from "react-dom";

const noop = () => () => {};

/**
 * Wraps an image and shows where it was taken in a small frosted label that follows the
 * mouse while hovering (the .scene-location style). Used by the home banner and the blogs art.
 *
 * The label is portaled to <body> and fixed to the viewport, so it can run past the image's
 * edges instead of being clipped by the frame's `overflow: hidden`.
 */
export function LocationHover({ place, className, children }: { place: string; className?: string; children: ReactNode }) {
  const label = useRef<HTMLSpanElement>(null);
  // the portal needs document.body, so the label only renders after hydration
  const mounted = useSyncExternalStore(noop, () => true, () => false);

  return (
    <div
      className={className}
      style={{ position: "relative" }}
      onPointerMove={(event) => {
        // place the label just beside the cursor
        const tag = label.current;
        if (!tag || event.pointerType !== "mouse") return;
        const x = event.clientX;
        const y = event.clientY;
        // sit at the top right of the cursor; flip only when it would leave the window
        const flipX = x + 4 + tag.offsetWidth + 8 > window.innerWidth;
        const flipY = y - 4 - tag.offsetHeight - 8 < 0;
        tag.style.transform = `translate(${flipX ? x - tag.offsetWidth - 4 : x + 4}px, ${flipY ? y + 4 : y - tag.offsetHeight - 4}px)`;
        tag.dataset.visible = "true";
      }}
      onPointerLeave={() => {
        if (label.current) label.current.dataset.visible = "false";
      }}
    >
      {mounted &&
        createPortal(
          <span ref={label} className="scene-location" data-visible="false" aria-hidden="true">
            {place}
          </span>,
          document.body,
        )}
      {children}
    </div>
  );
}
