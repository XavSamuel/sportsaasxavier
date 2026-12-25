import type { TempsFc } from "@/domaines/entrainements/seance";
import {
  cotes, enCourant, fenetre, mediane, somme, sortieFacile, sportDeCourse,
  type Constat, type Contexte,
} from "./constat";

/** Basse intensité sous 80 % de la FC max, haute à partir de 88 %. */
const BASSE = 0.8;
const HAUTE = 0.88;
/** Part facile visée en endurance, en %. */
const CIBLE = 80;

const entrees = (temps: TempsFc) =>
  Object.entries(temps).map(([fc, secondes]) => ({ fc: Number(fc), secondes }));

/** Fréquence tenue ou dépassée au moins 30 s : écarte les pics d'un instant. */
function sommet(temps: TempsFc): number {
  let total = 0;
  for (const { fc, secondes } of entrees(temps).sort((a, b) => b.fc - a.fc)) {
    total += secondes;
    if (total >= 30) return fc;
  }
  return 0;
}

/**
 * FC max vue par la montre, ou null si elle n'est pas crédible. On prend la
 * deuxième plus haute séance, car une montre au poignet peut se tromper sur une.
 */
export function fcMaxVue({ seances, tempsFc }: Pick<Contexte, "seances" | "tempsFc">): number | null {
  const courses = seances.filter(enCourant);
  const sommets = courses
    .map((s) => sommet(tempsFc.get(s.id) ?? {}))
    .filter((fc) => fc > 0)
    .sort((a, b) => b - a);
  const moyennes = courses.flatMap((s) => s.fcMoyenne ?? []);
  if (sommets.length < 6 || moyennes.length === 0) return null;
  // Sans aucune séance dure, le maximum vu serait trop bas et tout semblerait intense.
  return sommets[1] >= 170 && sommets[1] >= mediane(moyennes) * 1.12 ? sommets[1] : null;
}

/** Vrai s'il reste des séances récentes dont le fichier n'a pas été relu. */
export const relectureEnCours = ({ seances, tempsFc, aujourdhui }: Contexte) =>
  fenetre(seances, aujourdhui, 28).some(
    (s) => enCourant(s) && s.source === "coros" && !tempsFc.has(s.id),
  );

/** Part du temps de course à basse et à haute intensité, sur 4 semaines. */
export function intensite(ctx: Contexte, fatigue: boolean): Constat | null {
  const courses = fenetre(ctx.seances, ctx.aujourdhui, 28).filter(enCourant);
  const temps = courses.flatMap((s) => {
    const t = ctx.tempsFc.get(s.id);
    return t && Object.keys(t).length > 0 ? [entrees(t)] : [];
  });
  const total = somme(temps.flat().map((e) => e.secondes));
  if (temps.length < 4 || temps.length < courses.length * 0.8 || total < 2 * 3600) return null;
  const max = fcMaxVue(ctx);
  if (max === null) return null;

  const plafond = Math.round(max * BASSE);
  const part = (garder: (fc: number) => boolean) =>
    (somme(temps.flat().filter((e) => garder(e.fc)).map((e) => e.secondes)) / total) * 100;
  const facile = part((fc) => fc < plafond);
  const dure = part((fc) => fc >= max * HAUTE);
  const [f, d] = [Math.round(facile), Math.round(dure)];
  const base = {
    sujet: "intensite" as const,
    etiquette: "Course facile, 4 semaines",
    valeur: String(f),
    unite: "%",
    ecart: `Cible ${CIBLE}\u00a0%`,
    barres: [
      { nom: `Facile, sous ${plafond} bpm`, valeur: `${f} %`, part: f },
      { nom: "Moyen", valeur: `${100 - f - d} %`, part: 100 - f - d },
      { nom: `Dur, dès ${Math.ceil(max * HAUTE)} bpm (max ${max})`, valeur: `${d} %`, part: d },
    ],
  };

  if (facile < 70) {
    return {
      ...base,
      ton: "attention",
      poids: 75,
      geste: fatigue ? null : sortieFacile(sportDeCourse(ctx), plafond),
    };
  }
  if (facile >= 95 && dure < 1 && total >= 4 * 3600 && !fatigue) {
    return { ...base, ton: "repere", poids: 35, geste: cotes(sportDeCourse(ctx)) };
  }
  return { ...base, ton: "bravo", poids: 18, geste: null };
}
