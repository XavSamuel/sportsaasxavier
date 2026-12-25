import type { Seance } from "@/domaines/entrainements/seance";
import { NOMS_SPORT, type CodeSport } from "@/domaines/entrainements/sports";
import { ajouterJours } from "@/lib/dates";
import { minutesSecondes } from "@/lib/formats";
import {
  comparer, cotes, ecartPourcent, fenetre, mediane, sortieFacile, type Constat, type Contexte,
} from "./constat";

/** En dessous, l'écart peut venir du terrain, de la météo ou du capteur. */
const ECART_MIN = 0.04;
const ECART_FC = 8;

/** 100 m de montée coûtent à peu près autant que 1 km de plat. */
const vitesse = (s: Seance) => (s.distanceM + s.deniveleM * 10) / s.dureeS;
const pente = (s: Seance) => s.deniveleM / (s.distanceM / 1000);

const comparable = (s: Seance, sport: CodeSport) =>
  s.sport === sport && s.fcMoyenne !== null && s.distanceM >= 3000 &&
  s.dureeS >= 20 * 60 && s.dureeS <= 150 * 60;

/** Allure à fréquence cardiaque égale : 4 dernières semaines contre les 8 d'avant. */
export function progression(ctx: Contexte, sansDurete: boolean): Constat | null {
  const sports: CodeSport[] = ["trail", "course"];
  const parSport = sports
    .map((sport) => {
      const siennes = ctx.seances.filter((s) => comparable(s, sport));
      return {
        sport,
        recentes: fenetre(siennes, ctx.aujourdhui, 28),
        anciennes: fenetre(siennes, ajouterJours(ctx.aujourdhui, -28), 56),
      };
    })
    .sort((a, b) => b.recentes.length - a.recentes.length);
  for (const { sport, recentes, anciennes } of parSport) {
    const constat = juger(sport, recentes, anciennes, sansDurete);
    if (constat) return constat;
  }
  return null;
}

function juger(
  sport: CodeSport,
  toutesRecentes: Seance[],
  toutesAnciennes: Seance[],
  sansDurete: boolean,
): Constat | null {
  if (toutesRecentes.length < 3 || toutesAnciennes.length < 3) return null;
  const fc = Math.round(mediane([...toutesRecentes, ...toutesAnciennes].map((s) => s.fcMoyenne!)));
  const proches = (s: Seance) => Math.abs(s.fcMoyenne! - fc) <= ECART_FC;
  const recentes = toutesRecentes.filter(proches);
  const anciennes = toutesAnciennes.filter(proches);
  if (recentes.length < 3 || anciennes.length < 3) return null;
  // Des parcours trop différents ne se comparent pas, même corrigés du dénivelé.
  if (Math.abs(mediane(recentes.map(pente)) - mediane(anciennes.map(pente))) > 15) return null;

  const aFcEgale = (s: Seance) => (vitesse(s) * fc) / s.fcMoyenne!;
  const avant = mediane(anciennes.map(aFcEgale));
  const vitesses = recentes.map(aFcEgale);
  const ici = mediane(vitesses);
  const ecart = ici / avant - 1;
  const memeSens = vitesses.filter((v) => (ecart > 0 ? v > avant : v < avant)).length;
  const net = Math.abs(ecart) >= ECART_MIN && memeSens >= recentes.length * (2 / 3);

  const allure = (v: number) => minutesSecondes(1000 / v);
  const base = {
    sujet: "progression" as const,
    etiquette: `${NOMS_SPORT[sport]} à ${fc} bpm, montées comprises`,
    valeur: allure(ici),
    unite: "/km",
    ecart: `${ecartPourcent(ecart)} vitesse`,
    barres: comparer([
      { nom: "4 semaines", valeur: `${allure(ici)} /km`, mesure: ici },
      { nom: "8 semaines avant", valeur: `${allure(avant)} /km`, mesure: avant },
    ]),
  };
  if (!net) return { ...base, ton: "repere", poids: 20, geste: null };
  return ecart > 0
    ? { ...base, ton: "bravo", poids: 60, geste: sansDurete ? null : cotes(sport) }
    : { ...base, ton: "repere", poids: 60, geste: sansDurete ? null : sortieFacile(sport) };
}
