/** Une mesure et son jour (AAAA-MM-JJ). */
export type Mesure = { date: string; valeur: number };

/** Mesures connues, de la plus ancienne à la plus récente. Vide : rien reçu. */
export type EtatSante = Record<"recuperation" | "vfcMs" | "fcRepos" | "sommeilMin", Mesure[]>;

export const derniere = (serie: Mesure[]): Mesure | undefined => serie.at(-1);

/** Écart entre la dernière mesure et la moyenne des précédentes. */
export function ecartHabitude(serie: Mesure[]): number | null {
  if (serie.length < 3) return null; // trop peu pour parler d'habitude
  return Math.round(serie[serie.length - 1].valeur - moyenne(serie.slice(0, -1)));
}

export function moyenne(serie: Mesure[]): number {
  return serie.reduce((total, m) => total + m.valeur, 0) / serie.length;
}

/** Poids saisi, « 72,5 » ou « 72.5 ». Null s'il n'est pas plausible. */
export function lirePoids(saisi: unknown): number | null {
  if (typeof saisi !== "string" || !/^\s*\d{2,3}(?:[.,]\d{1,2})?\s*$/.test(saisi)) return null;
  const poids = Number(saisi.replace(",", "."));
  return poids >= 30 && poids <= 250 ? poids : null;
}
