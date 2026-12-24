/**
 * Calculs des graphiques. Les vraies données peuvent être vides, tenir en un
 * seul point ou valoir toutes zéro : aucun de ces cas ne doit donner NaN.
 */

/** Part de `valeur` dans `max`, de 0 à 1. */
export function proportion(valeur: number, max: number): number {
  return max > 0 ? Math.min(1, Math.max(0, valeur / max)) : 0;
}

/** Place une série de gauche à droite ; un point seul est centré. */
export function placerPoints(
  valeurs: number[],
  cadre: { gauche: number; droite: number; haut: number; bas: number },
  { min = Math.min(...valeurs), max = Math.max(...valeurs) } = {},
): [number, number][] {
  const { gauche, droite, haut, bas } = cadre;
  return valeurs.map((v, i) => [
    gauche + (valeurs.length > 1 ? i / (valeurs.length - 1) : 0.5) * (droite - gauche),
    bas - proportion(v - min, max - min) * (bas - haut),
  ]);
}
