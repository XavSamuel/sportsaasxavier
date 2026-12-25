/**
 * DONNÉES D'EXEMPLE, reprises des maquettes. À remplacer par la lecture de la
 * table `series_muscu`, avec les mêmes types.
 */
export type Serie = { chargeKg: number; repetitions: number; faite: boolean };
export type Exercice = { nom: string; note: string; series: Serie[] };

const series = (n: number, chargeKg: number, repetitions: number): Serie[] =>
  Array.from({ length: n }, () => ({ chargeKg, repetitions, faite: false }));

export const SEANCE_MUSCU: { titre: string; reposS: number; exercices: Exercice[] } = {
  titre: "Force bas du corps",
  reposS: 90,
  exercices: [
    { nom: "Squat arrière", note: "Dernière fois : 4 × 6 à 80 kg", series: series(4, 82.5, 6) },
    { nom: "Fentes bulgares", note: "3 × 10 par jambe · haltères", series: series(3, 16, 10) },
    { nom: "Soulevé de terre roumain", note: "3 × 8", series: series(3, 60, 8) },
  ],
};
