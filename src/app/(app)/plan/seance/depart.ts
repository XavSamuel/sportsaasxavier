import { preparerExercice, resteDuProgramme, type SeanceMuscu } from "@/domaines/entrainements/muscu";
import type { SeancePrevue } from "@/domaines/plans/prevue";
import { programmeDe } from "@/domaines/plans/programme";

/**
 * Séance prête pour le formulaire. Ce qui est lisible dans le texte du plan
 * devient de vrais champs, et quitte le texte pour ne pas se contredire ensuite.
 */
export function avecProgramme(prevue: SeancePrevue, historique: SeanceMuscu[]): SeancePrevue {
  const programme = programmeDe(prevue);
  if (!programme || prevue.programme) return prevue;
  if (programme.genre === "intervalles") {
    // Le texte écrit à la main peut contenir une consigne : on le garde.
    return { ...prevue, programme, details: prevue.duPlan ? "" : prevue.details };
  }
  return {
    ...prevue,
    details: resteDuProgramme(prevue.details),
    programme: {
      ...programme,
      exercices: programme.exercices.map((e) => {
        const { nom, mesure, series } = preparerExercice(e, historique);
        return { nom, mesure, series: series.map(({ chargeKg, quantite }) => ({ chargeKg, quantite })) };
      }),
    },
  };
}
