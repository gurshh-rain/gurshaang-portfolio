export const BACKGROUND_ANIMALS = [
  "butterflies",
  "koi",
  "schooling-fish",
  "jellyfish",
  "dragonflies",
  "frogs",
  "cranes",
  "crabs",
  "sharks",
] as const;

export type BackgroundAnimal = (typeof BACKGROUND_ANIMALS)[number];

export const BACKGROUND_ANIMAL_EVENT = "background-animal-change";
export const BACKGROUND_ANIMAL_STORAGE = "background-animal";

export function isBackgroundAnimal(value: string | null): value is BackgroundAnimal {
  return BACKGROUND_ANIMALS.some((animal) => animal === value);
}
