import type { TempsFc } from "@/domaines/entrainements/seance";
import { heuresLongues, nombre } from "@/lib/formats";
import {
  cotes, enCourant, fenetre, mediane, somme, sortieFacile, sportDeCourse, VOIR_SEMAINE,
  type Constat, type Contexte,
} from "./constat";

/** Basse intensité sous 80 % de la FC max, haute à partir de 88 %. */
const BASSE = 0.8;
const HAUTE = 0.88;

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
function fcMaxVue({ seances, tempsFc }: Contexte): number | null {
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
  const preuve =
    `${nombre(facile)} % facile, ${100 - Math.round(facile) - Math.round(dure)} % moyen, ${nombre(dure)} % dur, ` +
    `sur ${heuresLongues(total / 60)} de course en 4 semaines. Calculé avec la FC max vue par ta montre : ${max} bpm.`;

  if (facile < 70) {
    return {
      sujet: "intensite",
      ton: "attention",
      poids: 75,
      titre: "Tes sorties faciles ne le sont pas assez",
      texte:
        `Tu cours ${nombre(facile)} % du temps à basse intensité, sous ${plafond} bpm. ` +
        "Le repère en endurance est d’environ 80 %. Ralentir les jours faciles te laisse des jambes pour les jours durs.",
      preuve,
      geste: fatigue ? VOIR_SEMAINE : sortieFacile(sportDeCourse(ctx), plafond),
    };
  }
  if (facile >= 95 && dure < 1 && total >= 4 * 3600 && !fatigue) {
    return {
      sujet: "intensite",
      ton: "repere",
      poids: 35,
      titre: "Presque tout est facile",
      texte: "Ta base est solide. Une seule séance plus vive par semaine peut t’aider à progresser.",
      preuve,
      geste: cotes(sportDeCourse(ctx)),
    };
  }
  return {
    sujet: "intensite",
    ton: "bravo",
    poids: 18,
    titre: "Tes sorties faciles sont bien faciles",
    texte: `Tu passes ${nombre(facile)} % de ton temps de course à basse intensité. Continue comme ça.`,
    preuve,
    geste: VOIR_SEMAINE,
  };
}
