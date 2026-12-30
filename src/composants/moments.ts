import type { Etape } from "@/domaines/entrainements/intervalles";

/**
 * La couleur dit dans quel moment on est (voir systeme-retro.md). Le bleu est
 * réservé à la récup. Les classes `moment--*` sont dans globals.css.
 */
export type Moment = "echauffement" | "effort" | "effort-2" | "recup" | "fin";

/** Deux tons chauds en alternance : le fond change quand l'exercice change. */
export const momentExercice = (i: number): Moment => (i % 2 === 0 ? "effort" : "effort-2");

/** Une couleur par sorte d'étape : elle change donc à chaque passage. */
export const MOMENTS: Record<Etape["genre"], Moment> = {
  echauffement: "echauffement", effort: "effort", recup: "recup", retour: "fin",
};
