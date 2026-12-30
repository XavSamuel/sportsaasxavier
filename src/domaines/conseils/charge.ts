import type { Seance } from "@/domaines/entrainements/seance";
import { JOURS, ajouterJours, rangDuJour } from "@/lib/dates";
import { heuresMinutes, nombre } from "@/lib/formats";
import {
  aPied, comparer, ecartPourcent, enCourant, fenetre, somme, sortieFacile, sportDeCourse,
  type Constat, type Contexte, type Geste,
} from "./constat";
import { semaineCoupee } from "./pause";

const km = (s: Seance) => s.distanceM / 1000;

/** Les 7 derniers jours comparés aux 4 semaines d'avant. */
export function charge(ctx: Contexte): Constat | null {
  return sautDeDistance(ctx) ?? volume(ctx);
}

/** Alléger la plus grosse séance déjà prévue, sinon prévoir une sortie facile. */
export function alleger(ctx: Contexte): Geste {
  const prevues = ctx.jours
    .filter((j) => j.date > ctx.aujourdhui)
    .flatMap((j) => j.entrees.flatMap((e) => (e.prevue && e.statut === "prevue" ? e.prevue : [])))
    .filter(aPied)
    .sort((a, b) => b.dureeS - a.dureeS || b.distanceM - a.distanceM);
  if (prevues.length === 0) return sortieFacile(sportDeCourse(ctx));
  const { id, date } = prevues[0];
  return { nom: `Alléger ${JOURS[rangDuJour(date)].nom}`, href: `/plan/seance/${id}/modifier` };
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
  return {
    sujet: "charge",
    ton: "attention",
    poids: 100,
    etiquette: "Plus longue sortie",
    valeur: nombre(km(longue), 1),
    unite: "km",
    ecart: ecartPourcent(km(longue) / record - 1),
    barres: comparer([
      { nom: "Cette semaine", valeur: `${nombre(km(longue), 1)} km`, mesure: km(longue) },
      { nom: "Max 30 jours avant", valeur: `${nombre(record, 1)} km`, mesure: record },
    ]),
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

  const mesurer = (mesure: (s: Seance[]) => number) => {
    const valeurs = avant.map(mesure);
    return { ici: mesure(semaine), moyenne: somme(valeurs) / 4, max: Math.max(...valeurs) };
  };
  const temps = mesurer((s) => somme(s.map((x) => x.dureeS)));
  const denivele = mesurer((s) => somme(s.filter(aPied).map((x) => x.deniveleM)));

  const depasse = (c: typeof temps, ratio: number, ecart: number) =>
    c.moyenne > 0 && c.ici >= c.moyenne * ratio && c.ici - c.moyenne >= ecart && c.ici > c.max;
  const montre = (c: typeof temps, ecrire: (v: number) => string) => ({
    sujet: "charge" as const,
    ecart: ecartPourcent(c.ici / c.moyenne - 1),
    barres: comparer([
      { nom: "7 jours", valeur: ecrire(c.ici), mesure: c.ici },
      { nom: "Moyenne 4 sem.", valeur: ecrire(c.moyenne), mesure: c.moyenne },
    ]),
  });
  const enTemps = {
    ...montre(temps, heuresMinutes),
    etiquette: "Temps en 7 jours",
    valeur: heuresMinutes(temps.ici),
  };

  if (depasse(denivele, 1.4, 300)) {
    return {
      ...montre(denivele, (v) => `${nombre(v)} m`),
      ton: "attention",
      poids: 90,
      etiquette: "Dénivelé en 7 jours",
      valeur: nombre(denivele.ici),
      unite: "m",
      geste: alleger(ctx),
    };
  }
  if (depasse(temps, 1.3, 3600)) {
    return { ...enTemps, ton: "attention", poids: 90, geste: alleger(ctx) };
  }
  // Après une pause, une semaine creuse est normale : rien à signaler.
  if (temps.ici < temps.moyenne && semaineCoupee(ctx.pauses, aujourdhui)) return null;
  if (temps.ici <= temps.moyenne * 0.5 && temps.moyenne >= 2 * 3600) {
    // La journée n'est pas finie : une séance prévue peut encore tout changer.
    const jour = ctx.jours.find((j) => j.date === aujourdhui);
    if (jour?.entrees.some((e) => e.statut === "prevue")) return null;
    return { ...enTemps, ton: "repere", poids: 40, geste: sortieFacile(sportDeCourse(ctx)) };
  }
  return { ...enTemps, ton: "repere", poids: 15, geste: null };
}
