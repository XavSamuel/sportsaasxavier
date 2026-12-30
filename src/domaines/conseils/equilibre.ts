import { NOMS_SPORT, type CodeSport } from "@/domaines/entrainements/sports";
import { JOURS, ajouterJours, rangDuJour } from "@/lib/dates";
import { heuresMinutes } from "@/lib/formats";
import { aPied, comparer, fenetre, somme, type Constat, type Contexte, type Geste } from "./constat";
import { pauseLe, semaineCoupee } from "./pause";

/** Trail, course et randonnée comptent comme un seul sport : à pied. */
const FAMILLES: readonly CodeSport[] = ["trail", "muscu", "natation", "velo"];
const famille = (sport: CodeSport): CodeSport => (aPied({ sport }) ? "trail" : sport);
const NOMS: Partial<Record<CodeSport, string>> = {
  trail: "À pied",
};
const nomFamille = (sport: CodeSport) => NOMS[famille(sport)] ?? NOMS_SPORT[sport];

const versionCourte = (sport: CodeSport): Geste => ({
  ajouter: {
    sport,
    titre: `${NOMS_SPORT[sport]}, version courte`,
    minutes: 30,
    details: "Une séance courte et facile à caser vaut mieux qu’une longue qu’on saute.",
  },
});

/** Séances prévues mais sautées, puis sport habituel absent de la semaine. */
export function equilibre(ctx: Contexte, fatigue: boolean): Constat | null {
  return sautees(ctx) ?? (fatigue ? null : absent(ctx)) ?? varie(ctx);
}

/** La séance de cette famille déjà prévue dans les 7 jours, s'il y en a une. */
const dejaPrevue = ({ jours, aujourdhui }: Contexte, sport: CodeSport) =>
  jours
    .filter((j) => j.date > aujourdhui)
    .flatMap((j) => j.entrees)
    .find((e) => e.prevue && famille(e.prevue.sport) === famille(sport))?.prevue;

function geste(ctx: Contexte, sport: CodeSport): Geste {
  const prevue = dejaPrevue(ctx, sport);
  return prevue
    ? { nom: `Voir ${JOURS[rangDuJour(prevue.date)].nom}`, href: `/plan/seance/${prevue.id}` }
    : versionCourte(sport);
}

function sautees(ctx: Contexte): Constat | null {
  const debut = ajouterJours(ctx.aujourdhui, -28);
  const passees = ctx.jours
    .filter((j) => j.date >= debut && j.date < ctx.aujourdhui)
    .flatMap((j) => j.entrees)
    .filter((e) => e.prevue)
    // Une séance manquée pendant une pause n'est pas une séance sautée.
    .filter((e) => e.statut !== "manquee" || !pauseLe(ctx.pauses, e.prevue!.date, e.prevue!.sport));
  if (passees.length < 4) return null;
  const pire = [...new Set(passees.map((e) => e.prevue!.sport))]
    .map((sport) => {
      const siennes = passees.filter((e) => e.prevue!.sport === sport);
      return {
        sport,
        prevues: siennes.length,
        manquees: siennes.filter((e) => e.statut === "manquee").length,
      };
    })
    .filter((s) => s.manquees >= 2 && s.manquees * 2 >= s.prevues)
    .sort((a, b) => b.manquees - a.manquees)[0];
  if (!pire) return null;
  return {
    sujet: "equilibre",
    ton: "attention",
    poids: 80,
    etiquette: `${NOMS_SPORT[pire.sport]}, 4 semaines`,
    valeur: `${pire.prevues - pire.manquees}/${pire.prevues}`,
    unite: "faites",
    barres: comparer([
      { nom: "Prévues", valeur: String(pire.prevues), mesure: pire.prevues },
      { nom: "Faites", valeur: String(pire.prevues - pire.manquees), mesure: pire.prevues - pire.manquees },
    ]),
    geste: geste(ctx, pire.sport),
  };
}

function absent(ctx: Contexte): Constat | null {
  const { seances, aujourdhui } = ctx;
  const semaine = fenetre(seances, aujourdhui, 7);
  if (semaineCoupee(ctx.pauses, aujourdhui)) return null;
  if (semaine.length === 0) return null; // une semaine de repos n'est pas un déséquilibre
  const semainesAvec = (sport: CodeSport) =>
    [1, 2, 3, 4].filter((n) =>
      fenetre(seances, ajouterJours(aujourdhui, -7 * n), 7).some((s) => famille(s.sport) === sport),
    ).length;
  const encorePrevu = (sport: CodeSport) =>
    ctx.jours
      .find((j) => j.date === aujourdhui)
      ?.entrees.some((e) => e.statut === "prevue" && famille(e.prevue!.sport) === sport);
  const oublie = FAMILLES.map((sport) => ({ sport, semaines: semainesAvec(sport) }))
    .filter(
      ({ sport, semaines }) =>
        semaines >= 3 && !semaine.some((s) => famille(s.sport) === sport) && !encorePrevu(sport),
    )
    .sort((a, b) => b.semaines - a.semaines)[0];
  if (!oublie) return null;
  return {
    sujet: "equilibre",
    ton: "repere",
    poids: 50,
    etiquette: `${nomFamille(oublie.sport)}, 7 jours`,
    valeur: "0",
    unite: "séance",
    barres: [
      { nom: "Semaines avec, sur 4 avant", valeur: `${oublie.semaines}/4`, part: oublie.semaines * 25 },
    ],
    geste: geste(ctx, oublie.sport),
  };
}

function varie(ctx: Contexte): Constat | null {
  const semaine = fenetre(ctx.seances, ctx.aujourdhui, 7);
  const familles = [...new Set(semaine.map((s) => famille(s.sport)))].filter((s) => FAMILLES.includes(s));
  if (familles.length < 2) return null;
  return {
    sujet: "equilibre",
    ton: "bravo",
    poids: 10,
    etiquette: "Sports en 7 jours",
    valeur: String(familles.length),
    barres: comparer(
      familles
        .map((f) => {
          const dureeS = somme(semaine.filter((s) => famille(s.sport) === f).map((s) => s.dureeS));
          return { nom: nomFamille(f), sport: f, valeur: heuresMinutes(dureeS), mesure: dureeS };
        })
        .sort((a, b) => b.mesure - a.mesure),
    ),
    geste: null,
  };
}
