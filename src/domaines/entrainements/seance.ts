import type { CodeSport } from "./sports";

export type Tour = { distanceM: number; dureeS: number; fc: number | null };

/** Secondes passées à chaque fréquence cardiaque : { "142": 35 }. Vide sans capteur. */
export type TempsFc = Record<string, number>;

/** Détails tirés du fichier FIT, gardés dans `fichiers_fit.donnees`. */
export type DetailsSeance = {
  /** Altitudes relatives (m), à pas de distance régulier. */
  profil: number[];
  tours: Tour[];
  /** Absent tant que le fichier n'a pas été relu (séances importées avant le coach). */
  tempsFc?: TempsFc;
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
