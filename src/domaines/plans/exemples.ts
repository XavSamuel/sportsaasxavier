/**
 * DONNÉES D'EXEMPLE, reprises des maquettes, pour le parcours « nouvel
 * objectif » seulement. Le calendrier, lui, lit la base (voir prevues.ts).
 */
import type { Ton, TypeJour } from "@/domaines/entrainements/sports";

export type PlanPropose = {
  volumes: { hauteur: number; phase: "base" | "developpement" | "affutage" }[];
  premiereSemaine: { rang: number; sport: TypeJour; titre: string }[];
};

const VOLUMES = [15, 17, 19, 14, 20, 22, 24, 17, 25, 27, 29, 20, 28, 30, 31, 22, 29, 24, 18, 10];

/** `hauteur` : part du volume maximal, de 0 à 1. */
export const PLAN_PROPOSE: PlanPropose = {
  volumes: VOLUMES.map((volume, i) => ({
    hauteur: volume / Math.max(...VOLUMES),
    phase: i < 8 ? "base" : i < 16 ? "developpement" : "affutage",
  })),
  premiereSemaine: [
    { rang: 0, sport: "muscu", titre: "Force 45 min" },
    { rang: 1, sport: "trail", titre: "Facile 8 km" },
    { rang: 3, sport: "trail", titre: "Côtes 6 × 2 min" },
    { rang: 4, sport: "natation", titre: "Aérobie 1 500 m" },
    { rang: 5, sport: "trail", titre: "Longue 16 km · 500 m D+" },
  ],
};

export const TONS_PHASE: Record<
  PlanPropose["volumes"][number]["phase"],
  { nom: string; ton: Ton }
> = {
  base: { nom: "Base", ton: "orange" },
  developpement: { nom: "Développement", ton: "moutarde" },
  affutage: { nom: "Affûtage", ton: "bleu" },
};
