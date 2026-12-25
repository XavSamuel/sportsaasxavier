import type { Seance } from "@/domaines/entrainements/seance";
import type { CodeSport } from "@/domaines/entrainements/sports";
import { ajouterJours } from "@/lib/dates";
import type { SeancePrevue } from "./prevue";

/** Ce que le calendrier affiche d'une séance faite (sans tours ni profil). */
export type SeanceFaite = Pick<
  Seance,
  "id" | "date" | "sport" | "titre" | "dureeS" | "distanceM" | "deniveleM"
>;

/** Une ligne du calendrier : prévue, faite, ou les deux quand elles vont ensemble. */
export type Entree = {
  prevue: SeancePrevue | null;
  faite: SeanceFaite | null;
  statut: "faite" | "prevue" | "manquee";
};

export type JourCalendrier = { date: string; entrees: Entree[] };

/** La montre peut noter une sortie en trail comme course ou randonnée. */
const A_PIED: readonly CodeSport[] = ["trail", "course", "randonnee"];

const memeFamille = (a: CodeSport, b: CodeSport) =>
  a === b || (A_PIED.includes(a) && A_PIED.includes(b));

function entreesDuJour(
  prevues: SeancePrevue[],
  faites: SeanceFaite[],
  passe: boolean,
): Entree[] {
  const paires = new Map<SeancePrevue, SeanceFaite>();
  const libres = [...faites];
  // Le sport exact d'abord, pour ne pas donner un trail à une course prévue.
  for (const convient of [(a: CodeSport, b: CodeSport) => a === b, memeFamille]) {
    for (const prevue of prevues) {
      if (paires.has(prevue)) continue;
      const i = libres.findIndex((f) => convient(prevue.sport, f.sport));
      if (i >= 0) paires.set(prevue, libres.splice(i, 1)[0]);
    }
  }
  return [
    ...prevues.map((prevue): Entree => {
      const faite = paires.get(prevue) ?? null;
      const statut = faite || prevue.faite ? "faite" : passe ? "manquee" : "prevue";
      return { prevue, faite, statut };
    }),
    ...libres.map((faite): Entree => ({ prevue: null, faite, statut: "faite" })),
  ];
}

/**
 * Les `nombre` jours à partir de `debut`. Une séance de la montre répond à une
 * séance prévue le même jour dans le même sport ; ce lien est recalculé à
 * chaque affichage, donc il suit tout seul un changement du plan.
 */
export function calendrier(
  prevues: SeancePrevue[],
  faites: SeanceFaite[],
  debut: string,
  nombre: number,
  aujourdhui: string,
): JourCalendrier[] {
  return Array.from({ length: nombre }, (_, i) => {
    const date = ajouterJours(debut, i);
    return {
      date,
      entrees: entreesDuJour(
        prevues.filter((p) => p.date === date),
        faites.filter((f) => f.date === date),
        date < aujourdhui,
      ),
    };
  });
}

/** Prévu contre réalisé. Une séance cochée à la main compte pour sa durée prévue. */
export function totauxCalendrier(jours: JourCalendrier[]) {
  const entrees = jours.flatMap((j) => j.entrees);
  const prevues = entrees.filter((e) => e.prevue);
  const faites = entrees.filter((e) => e.statut === "faite");
  return {
    prevues: prevues.length,
    prevuesFaites: prevues.filter((e) => e.statut === "faite").length,
    faites: faites.length,
    dureePrevueS: prevues.reduce((t, e) => t + (e.prevue?.dureeS ?? 0), 0),
    dureeFaiteS: faites.reduce((t, e) => t + (e.faite ?? e.prevue)!.dureeS, 0),
  };
}
