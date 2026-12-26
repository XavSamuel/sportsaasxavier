"use client";

import type { Avancement, ReglagesIntervalles, SportIntervalles } from "@/domaines/entrainements/intervalles";
import type { MuscuEnCours } from "@/domaines/entrainements/muscu-en-cours";
import { creerMemoire } from "@/lib/memoire-locale";

export type IntervallesEnCours = {
  cle: string;
  /** Séance du calendrier d'où l'on est parti. */
  prevue?: string;
  sport: SportIntervalles;
  titre: string;
  debut: number;
  reglages: ReglagesIntervalles;
  avancement: Avancement;
  pleinEcran: boolean;
};

export const muscuEnCours = creerMemoire<MuscuEnCours>("sport.muscu-en-cours.v1");
export const intervallesEnCours = creerMemoire<IntervallesEnCours>("sport.intervalles-en-cours.v1");
