import type { CodeSport } from "./sports";

export type Tour = { distanceM: number; dureeS: number; fc: number | null };

/** Détails tirés du fichier FIT, gardés dans `fichiers_fit.donnees`. */
export type DetailsSeance = {
  /** Altitudes relatives (m), à pas de distance régulier. */
  profil: number[];
  tours: Tour[];
};

export type Seance = DetailsSeance & {
  id: string;
  /** Jour de la séance dans le fuseau de l'utilisateur. */
  date: string;
  sport: CodeSport;
  titre: string;
  source: "coros" | "manuel" | "import_fit";
  dureeS: number;
  distanceM: number;
  deniveleM: number;
  fcMoyenne: number | null;
};
