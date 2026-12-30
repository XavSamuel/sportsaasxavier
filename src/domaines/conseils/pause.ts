import type { Seance } from "@/domaines/entrainements/seance";
import type { CodeSport } from "@/domaines/entrainements/sports";
import type { JourCalendrier } from "@/domaines/plans/calendrier";
import type { Pause } from "@/domaines/plans/reglages";
import { ajouterJours } from "@/lib/dates";
import { aPied } from "./constat";

/** `declaree` : jour où Xavier a répondu « c'était voulu ». Absent pour une pause du plan. */
export type Periode = Pick<Pause, "debut" | "fin" | "type"> & { declaree?: string };

/** Fin d'une pause déclarée : elle dure jusqu'à la prochaine séance. */
export const SANS_FIN = "9999-12-31";

/**
 * Pauses du plan, et arrêts déclarés dans le bilan. Un arrêt déclaré couvre tout
 * le trou entre deux séances : rien à saisir au début ni à la fin.
 */
export function periodesDePause(arrets: string[], duPlan: Pause[], actifs: string[]): Periode[] {
  const jours = [...actifs].sort();
  return [
    ...duPlan.map(({ debut, fin, type }) => ({ debut, fin, type })),
    ...arrets.map((declaree): Periode => {
      const avant = jours.filter((j) => j < declaree).at(-1);
      const apres = jours.find((j) => j >= declaree);
      return {
        debut: avant ? ajouterJours(avant, 1) : declaree,
        fin: apres ? ajouterJours(apres, -1) : SANS_FIN,
        type: "arret",
        declaree,
      };
    }),
  ];
}

/** Jours avec une séance faite : notée par la montre ou l'app, ou cochée au calendrier. */
export const joursActifs = (seances: Pick<Seance, "date">[], jours: JourCalendrier[]): string[] => [
  ...seances.map((s) => s.date),
  ...jours.filter((j) => j.entrees.some((e) => e.statut === "faite")).map((j) => j.date),
];

/** La pause qui empêche ce sport ce jour-là. Sans sport : seulement un arrêt complet. */
export const pauseLe = (pauses: Periode[], date: string, sport?: CodeSport): Periode | undefined =>
  pauses.find(
    (p) =>
      p.debut <= date && date <= p.fin &&
      (p.type === "arret" || (sport !== undefined && aPied({ sport }))),
  );

/** Vrai si une pause touche les 7 derniers jours : une semaine creuse est alors normale. */
export const semaineCoupee = (pauses: Periode[], aujourdhui: string) =>
  pauses.some((p) => p.debut <= aujourdhui && p.fin >= ajouterJours(aujourdhui, -6));
