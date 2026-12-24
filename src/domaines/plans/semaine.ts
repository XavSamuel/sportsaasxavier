import type { TypeJour } from "@/domaines/entrainements/sports";

export type StatutJour = "faite" | "sautee" | "aujourdhui" | "prevue";

export type JourDeSemaine = {
  date: string;
  sport: TypeJour;
  titre: string;
  /** Résumé d'une ligne : « 18 km · 650 m D+ ». */
  resume: string;
  statut: StatutJour;
  /** Zone ou intensité visée : « Z2 ». */
  zone?: string;
  /** Prévu. */
  dureeS: number;
  distanceM: number;
  deniveleM: number;
  /** Séance réalisée correspondante, s'il y en a une. */
  seanceId?: string;
};

export type TotauxSemaine = {
  distanceM: number;
  dureeS: number;
  deniveleM: number;
  faites: number;
  prevues: number;
};

/** Totaux des séances faites (le repos compte comme un jour respecté). */
export function totauxSemaine(jours: JourDeSemaine[]): TotauxSemaine {
  const faits = jours.filter((j) => j.statut === "faite");
  const somme = (cle: "distanceM" | "dureeS" | "deniveleM") =>
    faits.reduce((total, j) => total + j[cle], 0);
  return {
    distanceM: somme("distanceM"),
    dureeS: somme("dureeS"),
    deniveleM: somme("deniveleM"),
    faites: faits.length,
    prevues: jours.length,
  };
}
