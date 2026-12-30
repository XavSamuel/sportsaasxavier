import type { Seance, TempsFc } from "@/domaines/entrainements/seance";
import type { CodeSport } from "@/domaines/entrainements/sports";
import type { JourCalendrier } from "@/domaines/plans/calendrier";
import type { Mesure } from "@/domaines/sante/serie";
import { ajouterJours } from "@/lib/dates";
import { ecart } from "@/lib/formats";
import type { Periode } from "./pause";

/** Tout ce que les règles regardent, déjà lu dans la base. */
export type Contexte = {
  aujourdhui: string;
  /** Séances faites, environ 90 jours. */
  seances: Seance[];
  /** Temps par fréquence cardiaque, par id de séance. Absent = pas encore relu. */
  tempsFc: Map<string, TempsFc>;
  /** Calendrier : les 4 dernières semaines et les 7 jours qui viennent. */
  jours: JourCalendrier[];
  /** Pauses du plan et arrêts déclarés. */
  pauses: Periode[];
  /** « Comment tu te sens ? », de 1 à 4, du plus ancien au plus récent. */
  ressentis: Mesure[];
};

export type SeanceProposee = {
  sport: CodeSport;
  titre: string;
  minutes: number;
  details: string;
};

/** Ce qu'une règle propose ; le jour est choisi plus tard. */
export type Geste = { ajouter: SeanceProposee } | Lien;
export type Lien = { nom: string; href: string };

export type Constat = {
  sujet: "ressenti" | "charge" | "intensite" | "progression" | "equilibre";
  /** À corriger, bonne nouvelle, ou simple repère. */
  ton: "attention" | "bravo" | "repere";
  /** Le plus grand passe en premier. */
  poids: number;
  /** Ce que mesure le grand chiffre, en quelques mots. */
  etiquette: string;
  valeur: string;
  unite?: string;
  /** Écart avec d'habitude, ou repère à viser : « +40 % ». */
  ecart?: string;
  /** Les chiffres comparés, tracés l'un sous l'autre. */
  barres: Barre[];
  /** Rien à proposer : pas de bouton. */
  geste: Geste | null;
};

/** `part` : longueur de la barre, de 0 à 100. `sport` : la barre compare des sports. */
export type Barre = { nom: string; valeur: string; part: number; sport?: CodeSport };

/** Barres à la même échelle, la plus grande au bout. */
export function comparer(barres: (Omit<Barre, "part"> & { mesure: number })[]): Barre[] {
  const max = Math.max(...barres.map((b) => b.mesure));
  return barres.map(({ mesure, ...barre }) => ({
    ...barre, part: max > 0 ? Math.round((mesure / max) * 100) : 0,
  }));
}

/** Écart relatif signé : 0,4 → « +40 % ». */
export const ecartPourcent = (rapport: number) => `${ecart(Math.round(rapport * 100))}\u00a0%`;

/** Séances des `jours` jours qui finissent à `fin`, compris. */
export const fenetre = (seances: Seance[], fin: string, jours: number) => {
  const debut = ajouterJours(fin, 1 - jours);
  return seances.filter((s) => s.date >= debut && s.date <= fin);
};

export const somme = (valeurs: number[]) => valeurs.reduce((a, b) => a + b, 0);

export function mediane(valeurs: number[]): number {
  const triees = [...valeurs].sort((a, b) => a - b);
  const milieu = Math.floor(triees.length / 2);
  return triees.length % 2 ? triees[milieu] : (triees[milieu - 1] + triees[milieu]) / 2;
}

const A_PIED: readonly CodeSport[] = ["trail", "course", "randonnee"];
export const aPied = (s: { sport: CodeSport }) => A_PIED.includes(s.sport);
export const enCourant = (s: { sport: CodeSport }) => s.sport === "trail" || s.sport === "course";

/** Trail ou course, selon ce qui est le plus fréquent ces 4 dernières semaines. */
export function sportDeCourse({ seances, aujourdhui }: Contexte): CodeSport {
  const recentes = fenetre(seances, aujourdhui, 28).filter(enCourant);
  const trails = recentes.filter((s) => s.sport === "trail").length;
  return trails * 2 >= recentes.length ? "trail" : "course";
}

export const sortieFacile = (sport: CodeSport, plafondFc?: number): Geste => ({
  ajouter: {
    sport,
    titre: "Sortie facile",
    minutes: 40,
    details: plafondFc
      ? `Reste sous ${plafondFc} bpm, même si ça veut dire marcher dans les côtes.`
      : "Allure où tu peux parler en phrases complètes. Marche dans les côtes au besoin.",
  },
});

export const cotes = (sport: CodeSport): Geste => ({
  ajouter: {
    sport,
    titre: "Côtes courtes",
    minutes: 45,
    details: "15 min facile, 6 × 1 min en côte à bon rythme avec retour en marchant, 10 min facile.",
  },
});
