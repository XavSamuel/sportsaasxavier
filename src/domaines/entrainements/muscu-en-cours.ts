import type { Exercice, SaisieMuscu, Serie } from "./muscu";
import { dureeSeance } from "./muscu";

/** Séance de muscu commencée, gardée sur l'appareil. Les heures sont en millisecondes. */
export type MuscuEnCours = {
  cle: string;
  /** Séance du calendrier ; absente pour une séance libre. */
  prevue?: string;
  titre: string;
  debut: number;
  derniereSerie: number;
  reposS: number;
  /** Fin du repos ou de l'effort minuté : une heure, donc juste même après un verrouillage. */
  reposFin: number | null;
  effortFin: number | null;
  pleinEcran: boolean;
  exercices: Exercice[];
};

/** Prochaine série à faire ; null quand tout est fait. */
export function position(exercices: Exercice[]): { exercice: number; serie: number } | null {
  for (const [i, e] of exercices.entries()) {
    const j = e.series.findIndex((s) => !s.faite);
    if (j >= 0) return { exercice: i, serie: j };
  }
  return null;
}

/**
 * Change une série. Une nouvelle charge suit dans les séries d'après qui avaient
 * la même : une pyramide prévue garde donc ses paliers.
 */
export function changerSerie(
  exercices: Exercice[],
  iExercice: number,
  iSerie: number,
  changement: Partial<Serie>,
): Exercice[] {
  return exercices.map((e, i) => {
    if (i !== iExercice) return e;
    const avant = e.series[iSerie];
    return {
      ...e,
      series: e.series.map((s, j) => {
        if (j === iSerie) return { ...s, ...changement };
        const suit =
          j > iSerie && !s.faite && changement.chargeKg !== undefined && s.chargeKg === avant.chargeKg;
        return suit ? { ...s, chargeKg: changement.chargeKg! } : s;
      }),
    };
  });
}

/** Note une série faite et lance le repos, sauf après la toute dernière. */
export function valider(
  s: MuscuEnCours,
  ou: { exercice: number; serie: number },
  maintenant: number,
  valeurs: Partial<Serie> = {},
): MuscuEnCours {
  const exercices = changerSerie(s.exercices, ou.exercice, ou.serie, { ...valeurs, faite: true });
  return {
    ...s,
    exercices,
    derniereSerie: maintenant,
    effortFin: null,
    reposFin: position(exercices) ? maintenant + s.reposS * 1000 : null,
  };
}

const serieActive = (s: MuscuEnCours) => {
  const ou = position(s.exercices);
  return ou ? { ou, exercice: s.exercices[ou.exercice], serie: s.exercices[ou.exercice].series[ou.serie] } : null;
};

/** Fin du repos. Un exercice au temps enchaîne tout seul si `enchainer`. */
export function finirRepos(s: MuscuEnCours, maintenant: number, enchainer: boolean): MuscuEnCours {
  const active = serieActive(s);
  const minuter = enchainer && active?.exercice.mesure === "duree";
  return {
    ...s,
    reposFin: null,
    effortFin: minuter ? maintenant + active.serie.quantite * 1000 : null,
  };
}

/** Au-delà, le téléphone dormait : on ne lance pas un effort que personne ne fait. */
const RETARD_MS = 3000;

/** Bouton « Suivant » du plein écran. */
export function suivant(s: MuscuEnCours, maintenant: number): MuscuEnCours {
  if (s.reposFin !== null) return finirRepos(s, maintenant, true);
  const active = serieActive(s);
  if (!active) return s;
  if (active.exercice.mesure === "duree" && s.effortFin === null) return finirRepos(s, maintenant, true);
  // Arrêté avant la fin : on note le temps vraiment tenu.
  const reste = s.effortFin === null ? 0 : Math.max(0, Math.round((s.effortFin - maintenant) / 1000));
  return valider(s, active.ou, maintenant, { quantite: Math.max(1, active.serie.quantite - reste) });
}

/** Fait avancer les minuteries. Rend le même objet si rien ne change. */
export function tic(s: MuscuEnCours, maintenant: number): MuscuEnCours {
  if (s.effortFin !== null && maintenant >= s.effortFin) {
    const active = serieActive(s);
    return active ? valider(s, active.ou, s.effortFin) : { ...s, effortFin: null };
  }
  if (s.reposFin !== null && maintenant >= s.reposFin) {
    return finirRepos(s, maintenant, s.pleinEcran && maintenant - s.reposFin < RETARD_MS);
  }
  return s;
}

/** Séries cochées, telles que le serveur les attend. */
export const seriesFaites = (exercices: Exercice[]): SaisieMuscu["exercices"] =>
  exercices
    .map(({ nom, mesure, series }) => ({
      nom,
      mesure,
      series: series.filter((s) => s.faite).map(({ chargeKg, quantite }) => ({ chargeKg, quantite })),
    }))
    .filter((e) => e.series.length > 0);

export const versEnvoi = (s: MuscuEnCours, maintenant: number): SaisieMuscu => ({
  cle: s.cle,
  prevue: s.prevue,
  titre: s.titre,
  debut: new Date(s.debut).toISOString(),
  dureeS: dureeSeance(s.debut, s.derniereSerie, maintenant),
  exercices: seriesFaites(s.exercices),
});
