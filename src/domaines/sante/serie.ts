/** Une mesure et son jour (AAAA-MM-JJ). */
export type Mesure = { date: string; valeur: number };

/** Mesures connues, de la plus ancienne à la plus récente. Vide : rien reçu. */
export type EtatSante = Record<"recuperation" | "vfcMs" | "fcRepos" | "sommeilMin", Mesure[]>;

export const derniere = (serie: Mesure[]): Mesure | undefined => serie.at(-1);

/** Écart entre la dernière mesure et la moyenne des précédentes. */
export function ecartHabitude(serie: Mesure[]): number | null {
  if (serie.length < 3) return null; // trop peu pour parler d'habitude
  const avant = serie.slice(0, -1);
  const moyenne = avant.reduce((total, m) => total + m.valeur, 0) / avant.length;
  return Math.round(serie[serie.length - 1].valeur - moyenne);
}
