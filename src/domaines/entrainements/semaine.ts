import { ajouterJours } from "@/lib/dates";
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
