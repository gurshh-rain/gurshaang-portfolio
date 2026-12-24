"use client";

import { useEffect, useSyncExternalStore } from "react";
import { BACKGROUND_PAUSE_EVENT, BACKGROUND_PAUSE_STORAGE } from "@/lib/background-pause";

const THEME_EVENT = "theme-change";

function subscribe(onChange: () => void) {
  const events = ["storage", THEME_EVENT, BACKGROUND_PAUSE_EVENT];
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

const readDark = () => localStorage.getItem("theme") !== "light";
const readPaused = () => localStorage.getItem(BACKGROUND_PAUSE_STORAGE) === "true";

export function SiteControls() {
  const dark = useSetting(readDark, true);
  const paused = useSetting(readPaused, false);

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [dark]);

  const toggleTheme = () => {
    localStorage.setItem("theme", dark ? "light" : "dark");
    window.dispatchEvent(new Event(THEME_EVENT));
  };

  const togglePause = () => {
    const next = !paused;
    localStorage.setItem(BACKGROUND_PAUSE_STORAGE, String(next));
    window.dispatchEvent(new CustomEvent<boolean>(BACKGROUND_PAUSE_EVENT, { detail: next }));
  };

  return (
    <>
      <button
        type="button"
        onClick={togglePause}
        aria-pressed={paused}
        aria-label={paused ? "play background animation" : "pause background animation"}
      >
        [{paused ? "play" : "pause"}]
      </button>
      <button
        type="button"
        className="icon-link"
        onClick={toggleTheme}
        aria-label={dark ? "switch to light theme" : "switch to dark theme"}
        title={dark ? "light mode" : "dark mode"}
      >
        {dark ? (
          // sun: switch to light
          <svg className="nav-icon" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="12" cy="12" r="4.2" />
            <path d="M12 1.8v2.6M12 19.6v2.6M1.8 12h2.6M19.6 12h2.6M4.8 4.8l1.8 1.8M17.4 17.4l1.8 1.8M4.8 19.2l1.8-1.8M17.4 6.6l1.8-1.8" />
          </svg>
        ) : (
          // moon: switch to dark
          <svg className="nav-icon" viewBox="0 0 24 24" aria-hidden="true">
            <path fill="currentColor" d="M20.6 14.6A8.6 8.6 0 0 1 9.4 3.4a.6.6 0 0 0-.8-.7A9.8 9.8 0 1 0 21.3 15.4a.6.6 0 0 0-.7-.8Z" />
          </svg>
        )}
      </button>
    </>
  );
}
