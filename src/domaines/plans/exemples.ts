/**
 * DONNÉES D'EXEMPLE, reprises des maquettes. À remplacer par la lecture des
 * tables `plans` et `seances_prevues` : garder les mêmes types de retour et
 * les écrans n'auront pas à changer.
 */
import { ajouterJours } from "@/lib/dates";
import type { Ton, TypeJour } from "@/domaines/entrainements/sports";
import type { JourDeSemaine, StatutJour } from "./semaine";

type Modele = Omit<JourDeSemaine, "date" | "statut">;

const SEMAINE_TYPE: Modele[] = [
  { sport: "muscu", titre: "Force bas du corps", resume: "45 min", dureeS: 2700, distanceM: 0, deniveleM: 0, seanceId: "force" },
  { sport: "natation", titre: "Technique + aérobie", resume: "1 800 m", dureeS: 2700, distanceM: 1800, deniveleM: 0, seanceId: "natation" },
  { sport: "trail", titre: "Fractionné en côte", resume: "6 × 3 min", zone: "Z4", dureeS: 3720, distanceM: 9800, deniveleM: 410, seanceId: "cotes" },
  { sport: "trail", titre: "Sortie longue en sentier", resume: "18 km · 650 m D+", zone: "Z2", dureeS: 8100, distanceM: 18000, deniveleM: 650, seanceId: "longue" },
  { sport: "muscu", titre: "Gainage et mobilité", resume: "30 min", dureeS: 1800, distanceM: 0, deniveleM: 0 },
  { sport: "repos", titre: "Repos actif", resume: "Marche, étirements", dureeS: 0, distanceM: 0, deniveleM: 0 },
  { sport: "trail", titre: "Sortie facile", resume: "10 km · Z2", zone: "Z2", dureeS: 3900, distanceM: 10000, deniveleM: 120 },
];

/** L'exemple saute la séance du vendredi, comme dans la maquette du bilan. */
const RANG_SAUTE = 4;

/** Semaine d'exemple qui commence à `lundi`, vue depuis `aujourdhui`. */
export async function lireSemaine(
  lundi: string,
  aujourdhui: string,
): Promise<JourDeSemaine[]> {
  return SEMAINE_TYPE.map((modele, i) => {
    const date = ajouterJours(lundi, i);
    let statut: StatutJour = "prevue";
    if (date === aujourdhui) statut = "aujourdhui";
    else if (date < aujourdhui) statut = i === RANG_SAUTE ? "sautee" : "faite";
    return { ...modele, date, statut };
  });
}

/** Variation de la charge par rapport à la semaine d'avant, en %. */
export async function lireVariationCharge(): Promise<number> {
  return 8;
}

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
