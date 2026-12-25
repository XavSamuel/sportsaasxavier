import type { CodeSport } from "./sports";

export type Tour = { distanceM: number; dureeS: number; fc: number | null; deniveleM?: number };

/** Secondes passées à chaque fréquence cardiaque : { "142": 35 }. Vide sans capteur. */
export type TempsFc = Record<string, number>;

/** À augmenter quand on extrait une nouvelle donnée : la synchro relit alors les fichiers gardés. */
export const VERSION_DETAILS = 2;

/** Détails tirés du fichier FIT, gardés dans `fichiers_fit.donnees`. */
export type DetailsSeance = {
  /** Altitudes relatives (m), à pas de distance régulier. */
  profil: number[];
  tours: Tour[];
  /** Absent tant que le fichier n'a pas été relu (séances importées avant le coach). */
  tempsFc?: TempsFc;
  /** Fréquence cardiaque du début à la fin, à pas de temps régulier. Depuis la version 2. */
  courbeFc?: number[];
  /** Pas par minute, à pied seulement. Depuis la version 2. */
  cadence?: number | null;
  version?: number;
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

/** Une séance ouverte : tout ce que la montre en a gardé. */
export type SeanceDetaillee = Seance & {
  fcMax: number | null;
  caloriesKcal: number | null;
  deniveleNegatifM: number;
  /** Intervalles suivis dans l'app, par exemple. */
  notes: string;
};
