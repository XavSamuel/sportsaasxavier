import type { CodeSport } from "@/domaines/entrainements/sports";
import { lienNouvelle } from "@/domaines/plans/prevue";
import { creve } from "@/domaines/sante/ressenti";
import { JOURS, ajouterJours, rangDuJour } from "@/lib/dates";
import { charge } from "./charge";
import {
  fenetre, sortieFacile, sportDeCourse, type Constat, type Contexte, type Geste, type Lien,
} from "./constat";
import { equilibre } from "./equilibre";
import { intensite } from "./intensite";
import { SANS_FIN, pauseLe, semaineCoupee } from "./pause";
import { progression } from "./progression";
import { ressenti } from "./ressenti";

export type Conseil = Omit<Constat, "geste" | "poids"> & { action: Lien | null };

/** Ce que le coach a à dire : ses constats, une question, ou rien pendant une pause. */
export type AvisCoach =
  | { etat: "conseils"; conseils: Conseil[] }
  | { etat: "question"; action: Lien }
  /** `fin` : dernier jour, si on le connaît. `declaree` : jour de la réponse, pour l'annuler. */
  | { etat: "pause"; fin: string | null; declaree: string | null };

export function coacher(ctx: Contexte): AvisCoach {
  const { aujourdhui, jours, pauses, seances } = ctx;
  const pause = pauseLe(pauses, aujourdhui);
  if (pause) {
    return { etat: "pause", fin: pause.fin === SANS_FIN ? null : pause.fin, declaree: pause.declaree ?? null };
  }
  const entrees = jours.flatMap((j) => (j.date <= aujourdhui ? j.entrees.map((e) => ({ ...e, date: j.date })) : []));
  const recente = ajouterJours(aujourdhui, -6);
  const actif =
    fenetre(seances, aujourdhui, 7).length > 0 ||
    entrees.some((e) => e.date >= recente && e.statut === "faite") ||
    entrees.some((e) => e.date === aujourdhui && e.statut === "prevue");
  // Sept jours sans rien : on demande avant de proposer quoi que ce soit. Une
  // pause du plan qui touche la semaine a déjà répondu à la question.
  if (!actif && seances.length > 0 && !semaineCoupee(pauses, aujourdhui)) {
    return { etat: "question", action: reprendre(ctx) };
  }
  return { etat: "conseils", conseils: conseiller(ctx) };
}

/** Si l'arrêt n'était pas voulu : la prochaine séance prévue, sinon une sortie facile. */
function reprendre(ctx: Contexte): Lien {
  const suivante = ctx.jours
    .filter((j) => j.date > ctx.aujourdhui)
    .flatMap((j) => j.entrees.flatMap((e) => (e.prevue && e.statut === "prevue" ? e.prevue : [])))[0];
  if (suivante) {
    return { nom: `Voir ${JOURS[rangDuJour(suivante.date)].nom}`, href: `/plan/seance/${suivante.id}` };
  }
  return versAction(sortieFacile(sportDeCourse(ctx)), ctx, new Set()) ?? { nom: "Voir mon plan", href: "/plan" };
}

/** Les constats de la semaine, du plus important au moins important. */
export function conseiller(ctx: Contexte): Conseil[] {
  // Chaque règle tient compte des précédentes : pas de côtes après un excès.
  const surcharge = charge(ctx);
  const forme = ressenti(ctx, surcharge?.ton === "attention");
  const fatigue = surcharge?.ton === "attention" || forme !== null;
  const effort = intensite(ctx, fatigue);
  const retenus = [
    forme,
    surcharge,
    effort,
    progression(ctx, fatigue || effort?.ton === "attention"),
    equilibre(ctx, fatigue),
  ]
    .filter((c) => c !== null)
    .sort((a, b) => b.poids - a.poids);

  const pris = new Set<string>();
  return retenus.map(({ sujet, ton, etiquette, valeur, unite, ecart, barres, geste }) => ({
    sujet, ton, etiquette, valeur, unite, ecart, barres, action: versAction(geste, ctx, pris),
  }));
}

function versAction(geste: Geste | null, ctx: Contexte, pris: Set<string>): Lien | null {
  if (!geste || !("ajouter" in geste)) return geste;
  // Crevé : on peut alléger, jamais ajouter.
  if (creve(ctx.ressentis, ctx.aujourdhui)) return null;
  const date = jourLibre(ctx, geste.ajouter.sport, pris);
  if (!date) return null;
  pris.add(date);
  const { minutes, ...seance } = geste.ajouter;
  return {
    nom: `+ ${seance.titre} ${JOURS[rangDuJour(date)].nom}`,
    href: lienNouvelle({ ...seance, date, minutes }),
  };
}

/** Un jour sans rien de prévu, le plus près possible d'après-demain. */
function jourLibre({ jours, aujourdhui, pauses }: Contexte, sport: CodeSport, pris: Set<string>): string | null {
  const libres = jours
    .filter((j) => j.date > aujourdhui)
    .map((j, i) => ({ ...j, ecart: Math.abs(i - 1) }))
    .filter((j) => !pris.has(j.date) && !pauseLe(pauses, j.date, sport) && j.entrees.every((e) => !e.prevue));
  return libres.sort((a, b) => a.ecart - b.ecart || (a.date < b.date ? 1 : -1))[0]?.date ?? null;
}
