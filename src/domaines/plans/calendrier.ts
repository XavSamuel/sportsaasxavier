import type { Seance } from "@/domaines/entrainements/seance";
import { memeFamille, type CodeSport } from "@/domaines/entrainements/sports";
import { ajouterJours, joursEntre } from "@/lib/dates";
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

function entreesDuJour(
  prevues: SeancePrevue[],
  faites: SeanceFaite[],
  passe: boolean,
): Entree[] {
  const paires = new Map<SeancePrevue, SeanceFaite>();
  const libres = [...faites];
  // Deux séances du même sport ce jour-là : celle notée faite prend la vraie séance.
  const ordre = [...prevues].sort((a, b) => Number(b.faite) - Number(a.faite));
  // Le sport exact d'abord, pour ne pas donner un trail à une course prévue.
  for (const convient of [(a: CodeSport, b: CodeSport) => a === b, memeFamille]) {
    for (const prevue of ordre) {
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

/** Une séance faite répond à une séance prévue jusqu'à deux jours avant ou après. */
const ECART_MAX = 2;
/** Jours à lire de chaque côté de la période, pour que le lien ne dépende pas de la vue. */
export const MARGE_JOURS = 7;

/**
 * Relie une séance passée et pas faite à une séance libre des jours voisins : la
 * sortie du vendredi faite le samedi. La paire va au jour où elle a été faite.
 * Une séance encore à venir n'est jamais touchée : elle peut toujours se faire.
 */
function relierJoursVoisins(jours: Map<string, Entree[]>): void {
  const entrees = [...jours.values()].flat();
  const manquees = entrees.filter((e) => e.statut === "manquee");
  const libres = entrees.filter((e) => !e.prevue);
  const pistes = manquees
    .flatMap((manquee) => libres.map((libre) => ({ manquee, libre, p: manquee.prevue!, f: libre.faite! })))
    .filter(({ p, f }) => memeFamille(p.sport, f.sport))
    .map((x) => ({ ...x, autreSport: Number(x.p.sport !== x.f.sport), ecart: joursEntre(x.p.date, x.f.date) }))
    .filter(({ ecart }) => Math.abs(ecart) <= ECART_MAX)
    // Le sport exact d'abord, puis le jour le plus proche, puis « plus tard » avant « plus tôt ».
    .sort(
      (a, b) =>
        a.autreSport - b.autreSport || Math.abs(a.ecart) - Math.abs(b.ecart) || b.ecart - a.ecart ||
        a.p.date.localeCompare(b.p.date),
    );
  const pris = new Set<Entree>();
  for (const { manquee, libre, p, f } of pistes) {
    if (pris.has(manquee) || pris.has(libre)) continue;
    pris.add(manquee).add(libre);
    jours.set(p.date, jours.get(p.date)!.filter((e) => e !== manquee));
    jours.set(f.date, jours.get(f.date)!.map((e) => (e === libre ? { prevue: p, faite: f, statut: "faite" } : e)));
  }
}

/**
 * Les `nombre` jours à partir de `debut`. Une séance de la montre répond à une
 * séance prévue dans le même sport, le même jour d'abord, sinon un ou deux jours
 * plus tôt ou plus tard. Ce lien est recalculé à chaque affichage, donc il suit
 * tout seul un changement du plan. `prevues` et `faites` débordent de la période
 * de `MARGE_JOURS` de chaque côté.
 */
export function calendrier(
  prevues: SeancePrevue[],
  faites: SeanceFaite[],
  debut: string,
  nombre: number,
  aujourdhui: string,
): JourCalendrier[] {
  const dates = new Set([...prevues, ...faites].map((s) => s.date));
  const parJour = new Map(
    [...dates].map((date) => [
      date,
      entreesDuJour(
        prevues.filter((p) => p.date === date),
        faites.filter((f) => f.date === date),
        date < aujourdhui,
      ),
    ]),
  );
  relierJoursVoisins(parJour);
  return Array.from({ length: nombre }, (_, i) => {
    const date = ajouterJours(debut, i);
    return { date, entrees: parJour.get(date) ?? [] };
  });
}

/** Seule une séance pas encore faite change de jour. */
export const deplacable = (e: Entree) => e.prevue !== null && e.statut !== "faite";

/** Le calendrier une fois la séance prévue `id` passée au jour `date`, sans attendre la base. */
export function deplacerEntree(
  jours: JourCalendrier[],
  id: string,
  date: string,
  aujourdhui: string,
): JourCalendrier[] {
  const entrees = jours.flatMap((j) => j.entrees);
  const prevues = entrees
    .flatMap(({ prevue }) => (prevue ? [prevue.id === id ? { ...prevue, date } : prevue] : []))
    // L'ordre de la base : sinon la séance sauterait de place à la réponse.
    .sort((a, b) => a.date.localeCompare(b.date) || Number(a.id) - Number(b.id));
  const faites = entrees.flatMap(({ faite }) => (faite ? [faite] : []));
  return calendrier(prevues, faites, jours[0].date, jours.length, aujourdhui);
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
