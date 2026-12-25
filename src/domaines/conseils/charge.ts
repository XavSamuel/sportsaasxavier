import type { Seance } from "@/domaines/entrainements/seance";
import { JOURS, ajouterJours, rangDuJour } from "@/lib/dates";
import { heuresLongues, nombre } from "@/lib/formats";
import {
  aPied, enCourant, fenetre, somme, sortieFacile, sportDeCourse, VOIR_SEMAINE,
  type Constat, type Contexte, type Geste,
} from "./constat";

const km = (s: Seance) => s.distanceM / 1000;

/** Les 7 derniers jours comparés aux 4 semaines d'avant. */
export function charge(ctx: Contexte): Constat | null {
  return sautDeDistance(ctx) ?? volume(ctx);
}

/** Alléger la plus grosse séance déjà prévue, sinon prévoir une sortie facile. */
function alleger(ctx: Contexte): Geste {
  const prevues = ctx.jours
    .filter((j) => j.date > ctx.aujourdhui)
    .flatMap((j) => j.entrees.flatMap((e) => (e.prevue && e.statut === "prevue" ? e.prevue : [])))
    .filter(aPied)
    .sort((a, b) => b.dureeS - a.dureeS || b.distanceM - a.distanceM);
  if (prevues.length === 0) return sortieFacile(sportDeCourse(ctx));
  const { id, date } = prevues[0];
  return { nom: `Alléger ma séance de ${JOURS[rangDuJour(date)].nom}`, href: `/plan/seance/${id}` };
}

/**
 * Une sortie bien plus longue que la plus longue des 30 jours d'avant : c'est ce
 * saut, plus que le volume de la semaine, qui va avec les blessures.
 */
function sautDeDistance(ctx: Contexte): Constat | null {
  const longue = fenetre(ctx.seances, ctx.aujourdhui, 7)
    .filter(enCourant)
    .sort((a, b) => b.distanceM - a.distanceM)[0];
  if (!longue) return null;
  const avant = fenetre(ctx.seances, ajouterJours(longue.date, -1), 30).filter(enCourant);
  if (avant.length < 4) return null;
  const record = Math.max(...avant.map(km));
  if (record <= 0 || km(longue) <= record * 1.1 || km(longue) - record < 2) return null;
  const jour = JOURS[rangDuJour(longue.date)].nom;
  return {
    sujet: "charge",
    ton: "attention",
    poids: 100,
    titre: "Un gros saut en distance",
    texte:
      `Ta sortie de ${jour} est ${nombre((km(longue) / record - 1) * 100)} % plus longue que ta plus longue ` +
      "du mois d’avant. Au-delà de 10 % d’un coup, les blessures d’usure sont plus fréquentes chez les coureurs. " +
      "Garde les prochains jours faciles.",
    preuve: `${nombre(km(longue), 1)} km, contre ${nombre(record, 1)} km au maximum les 30 jours d’avant.`,
    geste: alleger(ctx),
  };
}

function volume(ctx: Contexte): Constat | null {
  const { seances, aujourdhui } = ctx;
  const semaine = fenetre(seances, aujourdhui, 7);
  const avant = [1, 2, 3, 4].map((n) => fenetre(seances, ajouterJours(aujourdhui, -7 * n), 7));
  // Avec un trou dans l'historique, la moyenne ne voudrait rien dire.
  const debutConnu = seances.some((s) => s.date <= ajouterJours(aujourdhui, -28));
  if (!debutConnu || avant.filter((s) => s.length > 0).length < 3) return null;

  const comparer = (mesure: (s: Seance[]) => number) => {
    const valeurs = avant.map(mesure);
    return { ici: mesure(semaine), moyenne: somme(valeurs) / 4, max: Math.max(...valeurs) };
  };
  const temps = comparer((s) => somme(s.map((x) => x.dureeS)));
  const denivele = comparer((s) => somme(s.filter(aPied).map((x) => x.deniveleM)));
  const h = (secondes: number) => heuresLongues(secondes / 60);
  const hausse = (c: typeof temps) => `${nombre((c.ici / c.moyenne - 1) * 100)} %`;
  const preuveTemps = `${h(temps.ici)} ces 7 derniers jours, contre ${h(temps.moyenne)} par semaine avant.`;

  const depasse = (c: typeof temps, ratio: number, ecart: number) =>
    c.moyenne > 0 && c.ici >= c.moyenne * ratio && c.ici - c.moyenne >= ecart && c.ici > c.max;
  const trop = depasse(denivele, 1.4, 300)
    ? {
        quoi: `Ton dénivelé a monté de ${hausse(denivele)}`,
        preuve: `${nombre(denivele.ici)} m D+ ces 7 derniers jours, contre ${nombre(denivele.moyenne)} m par semaine avant.`,
      }
    : depasse(temps, 1.3, 3600)
      ? { quoi: `Ton temps d’entraînement a monté de ${hausse(temps)}`, preuve: preuveTemps }
      : null;
  if (trop) {
    return {
      sujet: "charge",
      ton: "attention",
      poids: 90,
      titre: "Grosse semaine",
      texte: `${trop.quoi} par rapport à tes 4 semaines d’avant. Une semaine plus légère t’aidera à l’encaisser.`,
      preuve: trop.preuve,
      geste: alleger(ctx),
    };
  }

  if (temps.ici <= temps.moyenne * 0.5 && temps.moyenne >= 2 * 3600) {
    // La journée n'est pas finie : une séance prévue peut encore tout changer.
    const jour = ctx.jours.find((j) => j.date === aujourdhui);
    if (jour?.entrees.some((e) => e.statut === "prevue")) return null;
    return {
      sujet: "charge",
      ton: "repere",
      poids: 40,
      titre: "Semaine légère",
      texte: "Tu as fait au plus la moitié de ton temps habituel. Si c’était voulu, parfait. Sinon, une sortie facile suffit pour repartir.",
      preuve: preuveTemps,
      geste: sortieFacile(sportDeCourse(ctx)),
    };
  }
  return {
    sujet: "charge",
    ton: "repere",
    poids: 15,
    titre: "Une charge dans tes habitudes",
    texte: "Ta semaine ressemble aux précédentes. Tu peux planifier la prochaine sur la même base.",
    preuve: preuveTemps,
    geste: VOIR_SEMAINE,
  };
}
