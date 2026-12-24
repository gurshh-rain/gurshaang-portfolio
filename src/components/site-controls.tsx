"use client";

import { useEffect, useSyncExternalStore } from "react";

const THEME_EVENT = "theme-change";

function subscribe(onChange: () => void) {
  const events = ["storage", THEME_EVENT];
  events.forEach((e) => window.addEventListener(e, onChange));
  return () => events.forEach((e) => window.removeEventListener(e, onChange));
}

/**
 * Reads a saved setting straight from localStorage. Each page renders its own header, so
 * these controls remount on every navigation; reading synchronously (instead of in an
 * effect) keeps them from flashing their defaults mid page transition. The server
 * snapshot is the default, so hydration still matches.
 */
function useSetting<T>(read: () => T, fallback: T): T {
  return useSyncExternalStore(subscribe, read, () => fallback);
}

// pixel art on a 7x7 grid, one run of pixels per subpath
const SUN = "M3 0h1v1h-1zM1 1h1v1h-1zM5 1h1v1h-1zM2 2h3v1h-3zM0 3h1v1h-1zM2 3h3v1h-3zM6 3h1v1h-1zM2 4h3v1h-3zM1 5h1v1h-1zM5 5h1v1h-1zM3 6h1v1h-1z";
const MOON = "M2 0h2v1h-2zM1 1h2v1h-2zM0 2h3v1h-3zM0 3h3v1h-3zM0 4h4v1h-4zM6 4h1v1h-1zM1 5h6v1h-6zM2 6h4v1h-4z";

const readDark = () => localStorage.getItem("theme") !== "light";

export function SiteControls() {
  const dark = useSetting(readDark, true);

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [dark]);

  const toggleTheme = () => {
    localStorage.setItem("theme", dark ? "light" : "dark");
    window.dispatchEvent(new Event(THEME_EVENT));
  };

  return (
    <button
      type="button"
      className="icon-link"
      onClick={toggleTheme}
      aria-label={dark ? "switch to light theme" : "switch to dark theme"}
      title={dark ? "light mode" : "dark mode"}
    >
      {/* a sun or a moon: whichever theme the button switches to */}
      <svg className="nav-icon pixel-icon" viewBox="0 0 7 7" shapeRendering="crispEdges" aria-hidden="true">
        <path fill="currentColor" d={dark ? SUN : MOON} />
      </svg>
    </button>
  );
}
