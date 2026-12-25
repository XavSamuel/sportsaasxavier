/**
 * DONNÉES D'EXEMPLE, reprises des maquettes. À remplacer par la lecture de la
 * table `mesures_sante`. Chaque série va du plus ancien au plus récent (7 jours).
 */
export type EtatSante = {
  recuperation: number;
  vfcMs: number[];
  fcRepos: number[];
  sommeilMin: number[];
  poidsKg: number[];
  vo2max: number;
  chargeEntrainement: string;
};

export async function lireSante(): Promise<EtatSante> {
  return {
    recuperation: 78,
    vfcMs: [55, 57, 54, 58, 60, 59, 62],
    fcRepos: [48, 47, 47, 46, 47, 46, 46],
    sommeilMin: [420, 456, 384, 480, 438, 498, 432],
    poidsKg: [73.4, 73.1, 73.2, 72.9, 72.8, 72.6, 72.4],
    vo2max: 54,
    chargeEntrainement: "Optimale",
  };
}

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
