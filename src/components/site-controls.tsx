"use client";

import { useEffect, useState } from "react";
import {
  BACKGROUND_ANIMALS,
  BACKGROUND_ANIMAL_EVENT,
  BACKGROUND_ANIMAL_STORAGE,
  isBackgroundAnimal,
  type BackgroundAnimal,
} from "@/lib/background-animals";

export function SiteControls() {
  const [dark, setDark] = useState(true);
  const [animal, setAnimal] = useState<BackgroundAnimal>("butterflies");

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const saved = localStorage.getItem("theme");
      const value = saved !== "light";
      document.documentElement.dataset.theme = value ? "dark" : "light";
      setDark(value);
      const savedAnimal = localStorage.getItem(BACKGROUND_ANIMAL_STORAGE);
      if (isBackgroundAnimal(savedAnimal)) setAnimal(savedAnimal);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  const toggleTheme = () => {
    const next = !dark;
    document.documentElement.dataset.theme = next ? "dark" : "light";
    localStorage.setItem("theme", next ? "dark" : "light");
    setDark(next);
  };

  const cycleAnimal = () => {
    const index = BACKGROUND_ANIMALS.indexOf(animal);
    const next = BACKGROUND_ANIMALS[(index + 1) % BACKGROUND_ANIMALS.length];
    localStorage.setItem(BACKGROUND_ANIMAL_STORAGE, next);
    setAnimal(next);
    window.dispatchEvent(new CustomEvent<BackgroundAnimal>(BACKGROUND_ANIMAL_EVENT, { detail: next }));
  };

  return (
    <>
      <button
        type="button"
        onClick={cycleAnimal}
        aria-label={`show next ascii animal; currently ${animal}`}
      >
        [animal: {animal}]
      </button>
      <button
        type="button"
        onClick={toggleTheme}
        aria-label={dark ? "switch to light theme" : "switch to dark theme"}
      >
        [{dark ? "light" : "dark"}]
      </button>
    </>
  );
}
