"use client";

import { useSyncExternalStore } from "react";
import type { Objectif } from "@/domaines/plans/objectif";

/**
 * Mémoire du parcours « nouvel objectif », gardée sur l'appareil seulement
 * (localStorage). Provisoire : les tables `plans` et `seances_prevues`
 * prendront le relais à l'étape Plans.
 */
export type Preferences = {
  joursParSemaine: "3" | "4" | "5" | "6";
  /** Rangs des jours impossibles : 0 = lundi. */
  joursExclus: readonly number[];
  plusLongue: "moins_10" | "10_20" | "20_30" | "30_plus" | null;
  jourLongue: "samedi" | "dimanche";
  natation: boolean;
  muscu: boolean;
  semaineAllegee: boolean;
};

export type Ajustements = {
  intensite: number;
  volume: number;
  picLongueKm: "28" | "32" | "35";
  contraintes: readonly string[];
};

export type Parcours = {
  /** Objectif en cours de création. */
  brouillon: Objectif | null;
  preferences: Preferences;
  ajustements: Ajustements;
  /** Objectif accepté, affiché dans l'onglet Plan. */
  accepte: { objectif: Objectif; debut: string } | null;
};

export const AJUSTEMENTS_DEPART: Ajustements = {
  intensite: 50,
  volume: 50,
  picLongueKm: "32",
  contraintes: [],
};

const DEPART: Parcours = {
  brouillon: null,
  preferences: {
    joursParSemaine: "5",
    joursExclus: [],
    plusLongue: null,
    jourLongue: "samedi",
    natation: true,
    muscu: true,
    semaineAllegee: true,
  },
  ajustements: AJUSTEMENTS_DEPART,
  accepte: null,
};

const CLE = "sport.parcours-objectif.v1";
const abonnes = new Set<() => void>();
let memoire: Parcours | undefined;

/** Complète un contenu enregistré par une version plus ancienne de l'app. */
export function completer(enregistre: Partial<Parcours> | null): Parcours {
  return {
    ...DEPART,
    ...enregistre,
    preferences: { ...DEPART.preferences, ...enregistre?.preferences },
    ajustements: { ...DEPART.ajustements, ...enregistre?.ajustements },
  };
}

function lire(): Parcours {
  if (memoire) return memoire;
  try {
    memoire = completer(JSON.parse(localStorage.getItem(CLE) ?? "{}"));
  } catch {
    memoire = DEPART; // stockage bloqué ou contenu illisible : on repart à neuf
  }
  return memoire;
}

export function modifierParcours(changement: Partial<Parcours>): void {
  memoire = { ...lire(), ...changement };
  try {
    localStorage.setItem(CLE, JSON.stringify(memoire));
  } catch {
    // Stockage bloqué : le parcours reste valable jusqu'à la fermeture de l'app.
  }
  abonnes.forEach((prevenir) => prevenir());
}

function sAbonner(prevenir: () => void) {
  abonnes.add(prevenir);
  return () => abonnes.delete(prevenir);
}

/** null tant que la page n'est pas active dans le navigateur. */
export function useParcours(): Parcours | null {
  return useSyncExternalStore(sAbonner, lire, () => null);
}
