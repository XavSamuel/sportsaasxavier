import { ajouterJours, lundiDe } from "@/lib/dates";
import type { Entree, JourCalendrier } from "./calendrier";
import type { Demande, Occupe } from "./generer";
import type { Niveau } from "./niveau";
import type { Objectif } from "./objectif";
import { normaliser, type Reglages } from "./reglages";

/** Ce que l'app sait de Xavier aujourd'hui, lu dans la base. */
export type Contexte = { aujourdhui: string; niveau: Niveau; occupes: Occupe[] };

/** Une séance manquée, ou prévue par un plan, laisse sa place. */
function garder({ faite, prevue, statut }: Entree): Occupe | null {
  const s = faite ?? (statut === "faite" || (statut === "prevue" && !prevue?.duPlan) ? prevue : null);
  if (!s) return null;
  const { date, sport, dureeS, distanceM, deniveleM } = s;
  return { date, sport, dureeS, distanceM, deniveleM };
}

export const joursOccupes = (jours: JourCalendrier[]): Occupe[] =>
  jours.flatMap((j) => j.entrees.map(garder)).filter((o) => o !== null);

/**
 * Un nouveau plan commence lundi. Un plan ajusté, ou une course très proche,
 * commence aujourd'hui.
 */
export function preparerDemande(
  { aujourdhui, niveau, occupes }: Contexte,
  objectif: Objectif,
  reglages: Reglages,
  /** Début du plan en cours, si on l'ajuste. */
  origine: string | null,
): Demande {
  const lundi = lundiDe(aujourdhui) === aujourdhui ? aujourdhui : ajouterJours(lundiDe(aujourdhui), 7);
  const presse = objectif.date !== null && objectif.date < ajouterJours(lundi, 7);
  const aPartirDe = origine !== null || presse ? aujourdhui : lundi;
  // Un plan pas encore commencé garde sa date de départ.
  const debut = origine !== null && origine > aPartirDe ? origine : aPartirDe;
  return {
    objectif, niveau, occupes,
    reglages: normaliser(reglages, objectif),
    origine: origine ?? debut,
    aPartirDe: debut,
  };
}
