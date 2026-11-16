"use client";

import { useEffect, useRef } from "react";
import { AnimalEngine, type Theme } from "ascii-animals";
import {
  BACKGROUND_ANIMAL_EVENT,
  BACKGROUND_ANIMAL_STORAGE,
  isBackgroundAnimal,
  type BackgroundAnimal,
} from "@/lib/background-animals";
import {
  schoolingFish,
  setSchoolingFishPointer,
} from "@/lib/schooling-fish";
import { sharks } from "@/lib/sharks";

function resolveAnimal(animal: BackgroundAnimal) {
  if (animal === "schooling-fish") return schoolingFish;
  return animal === "sharks" ? sharks : animal;
}

export function AsciiBackground() {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const currentTheme = () =>
      (document.documentElement.dataset.theme === "dark" ? "dark" : "light") satisfies Theme;
    const savedAnimal = localStorage.getItem(BACKGROUND_ANIMAL_STORAGE);
    const initialAnimal = isBackgroundAnimal(savedAnimal) ? savedAnimal : "butterflies";
    const engine = new AnimalEngine(canvas, {
      animal: resolveAnimal(initialAnimal),
      theme: currentTheme(),
      tuning: { grid: 0 },
    });
    const changeAnimal = (event: Event) => {
      const animal = (event as CustomEvent<BackgroundAnimal>).detail;
      if (isBackgroundAnimal(animal)) engine.setAnimal(resolveAnimal(animal), { grid: 0 });
    };
    const trackPointer = (event: PointerEvent) => {
      setSchoolingFishPointer(event.clientX, event.clientY, true);
    };
    const clearPointer = () => setSchoolingFishPointer(-1000, -1000, false);
    const releasePointer = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") clearPointer();
    };
    const themeObserver = new MutationObserver(() => engine.setTheme(currentTheme()));
    themeObserver.observe(document.documentElement, {
      attributes: true,
      attributeFilter: ["data-theme"],
    });
    window.addEventListener(BACKGROUND_ANIMAL_EVENT, changeAnimal);
    window.addEventListener("pointermove", trackPointer, { passive: true });
    window.addEventListener("pointerdown", trackPointer, { passive: true });
    window.addEventListener("pointerup", releasePointer, { passive: true });
    window.addEventListener("blur", clearPointer);
    document.documentElement.addEventListener("pointerleave", clearPointer);
    canvas.dataset.introReady = "true";

    return () => {
      themeObserver.disconnect();
      window.removeEventListener(BACKGROUND_ANIMAL_EVENT, changeAnimal);
      window.removeEventListener("pointermove", trackPointer);
      window.removeEventListener("pointerdown", trackPointer);
      window.removeEventListener("pointerup", releasePointer);
      window.removeEventListener("blur", clearPointer);
      document.documentElement.removeEventListener("pointerleave", clearPointer);
      clearPointer();
      engine.destroy();
    };
  }, []);

  return <canvas ref={ref} className="ascii-background" aria-hidden="true" data-intro-ready="false" />;
}
