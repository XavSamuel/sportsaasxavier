import { memeFamille, type CodeSport } from "./sports";

export type Creneau = { id: number; sport: CodeSport; debut: string; dureeS: number; series: number };

/** En muscu, on démarre parfois la montre bien avant ou après le téléphone. */
const TOLERANCE_MUSCU_MS = 20 * 60_000;

/**
 * Séances notées dans l'app que la montre a aussi enregistrées : même sport, au
 * même moment. On garde celle de la montre, qui a la fréquence cardiaque.
 */
export function trouverDoublons(manuelles: Creneau[], montre: Creneau[]) {
  const bornes = (c: Creneau) => {
    const debut = Date.parse(c.debut);
    return [debut, debut + c.dureeS * 1000];
  };
  const prises = new Set<number>();
  return manuelles
    .flatMap((m) =>
      montre
        .filter((c) => memeFamille(m.sport, c.sport))
        // Des séries déjà rangées dans la séance de la montre ne sont jamais mélangées.
        .filter((c) => c.series === 0 || m.series === 0)
        .map((c) => {
          const [[d1, f1], [d2, f2]] = [bornes(m), bornes(c)];
          return { manuelle: m, montre: c, commun: Math.min(f1, f2) - Math.max(d1, d2) };
        }),
    )
    .filter((p) => p.commun > (p.manuelle.sport === "muscu" ? -TOLERANCE_MUSCU_MS : 0))
    .sort((a, b) => b.commun - a.commun)
    .filter((p) => {
      if (prises.has(p.manuelle.id) || prises.has(p.montre.id)) return false;
      prises.add(p.manuelle.id).add(p.montre.id);
      return true;
    })
    .map((p) => ({ manuelle: p.manuelle.id, montre: p.montre.id }));
}
