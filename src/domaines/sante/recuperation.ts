/** Lecture du score de récupération (0 à 100). */
export function lireRecuperation(score: number): { titre: string; conseil: string } {
  if (score >= 70) {
    return { titre: "En forme", conseil: "Récupération bonne. Tu peux faire ta séance comme prévu." };
  }
  if (score >= 40) {
    return { titre: "Correct", conseil: "Récupération moyenne. Garde la séance facile." };
  }
  return { titre: "À plat", conseil: "Récupération basse. Pense à repousser l’intensité." };
}
