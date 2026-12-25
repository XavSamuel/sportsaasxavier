import { ajouterJours, lundiDe } from "@/lib/dates";
import type { Seance } from "./seance";
import type { CodeSport } from "./sports";

export type JourFait = {
  date: string;
  seances: Seance[];
  dureeS: number;
  /** Sport de la séance la plus longue du jour ; null sans séance. */
  sport: CodeSport | null;
};

const somme = (seances: Seance[], cle: "dureeS" | "distanceM" | "deniveleM") =>
  seances.reduce((total, s) => total + s[cle], 0);

/** Les sept jours à partir de `lundi`, avec les séances réellement faites. */
export function joursFaits(seances: Seance[], lundi: string): JourFait[] {
  return Array.from({ length: 7 }, (_, i) => {
    const date = ajouterJours(lundi, i);
    const duJour = seances.filter((s) => s.date === date);
    const principale = [...duJour].sort((a, b) => b.dureeS - a.dureeS)[0];
    return { date, seances: duJour, dureeS: somme(duJour, "dureeS"), sport: principale?.sport ?? null };
  });
}

export function totaux(jours: JourFait[]) {
  const seances = jours.flatMap((j) => j.seances);
  return {
    nombre: seances.length,
    dureeS: somme(seances, "dureeS"),
    distanceM: somme(seances, "distanceM"),
    deniveleM: somme(seances, "deniveleM"),
  };
}

/** Temps d'entraînement des `nombre` dernières semaines, celle en cours à la fin. */
export function volumeParSemaine(seances: Seance[], aujourdhui: string, nombre: number) {
  const lundi = lundiDe(aujourdhui);
  return Array.from({ length: nombre }, (_, i) => {
    const debut = ajouterJours(lundi, (i + 1 - nombre) * 7);
    return { lundi: debut, dureeS: totaux(joursFaits(seances, debut)).dureeS };
  });
}

/** Temps par sport sur les derniers jours, du plus pratiqué au moins pratiqué. */
export function tempsParSport(seances: Seance[], aujourdhui: string, jours: number) {
  const debut = ajouterJours(aujourdhui, 1 - jours);
  const recentes = seances.filter((s) => s.date >= debut && s.date <= aujourdhui);
  return [...new Set(recentes.map((s) => s.sport))]
    .map((sport) => {
      const siennes = recentes.filter((s) => s.sport === sport);
      return { sport, nombre: siennes.length, dureeS: somme(siennes, "dureeS") };
    })
    .sort((a, b) => b.dureeS - a.dureeS);
}
