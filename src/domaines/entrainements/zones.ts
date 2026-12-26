import type { TempsFc } from "./seance";

/** Début de chaque zone, en part de la FC max. */
const SEUILS = [0, 0.6, 0.7, 0.8, 0.9];

export type Zone = { nom: string; bornes: string; secondes: number; part: number };

/** Temps passé dans les cinq zones cardio ; vide sans fréquence cardiaque. */
export function zonesCardio(temps: TempsFc, fcMax: number): Zone[] {
  const debuts = SEUILS.map((s) => Math.ceil(fcMax * s));
  const secondes = SEUILS.map(() => 0);
  for (const [fc, duree] of Object.entries(temps)) {
    secondes[debuts.findLastIndex((d) => Number(fc) >= d)] += duree;
  }
  const total = secondes.reduce((a, b) => a + b, 0);
  if (total === 0) return [];
  return SEUILS.map((_, i) => ({
    nom: `Z${i + 1}`,
    bornes:
      i === 0 ? `sous ${debuts[1]}` : i === 4 ? `${debuts[4]} et plus` : `${debuts[i]} à ${debuts[i + 1] - 1}`,
    secondes: Math.round(secondes[i]),
    part: Math.round((secondes[i] / total) * 100),
  }));
}
