"use client";

import { useSyncExternalStore } from "react";
import type { Objectif } from "@/domaines/plans/objectif";
import { REGLAGES_DEPART, type Reglages } from "@/domaines/plans/reglages";

/**
 * Brouillon du parcours « nouvel objectif », gardé sur l'appareil seulement
 * (localStorage). Le plan accepté, lui, est dans la base (voir domaines/plans/plans.ts).
 */
export type Brouillon = {
  objectif: Objectif;
  /** Début du plan en cours quand on l'ajuste ; null pour un nouveau plan. */
  origine: string | null;
  /** Réglages avant l'ajustement, pour montrer ce qui change. */
  depart?: Reglages;
};

export type Parcours = {
  brouillon: Brouillon | null;
  reglages: Reglages;
};

const DEPART: Parcours = { brouillon: null, reglages: REGLAGES_DEPART };

const CLE = "sport.parcours-objectif.v2";
const abonnes = new Set<() => void>();
let memoire: Parcours | undefined;

/** Complète un contenu enregistré par une version plus ancienne de l'app. */
export function completer(enregistre: Partial<Parcours> | null): Parcours {
  return {
    ...DEPART,
    ...enregistre,
    reglages: { ...DEPART.reglages, ...enregistre?.reglages },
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

export const modifierReglages = (changement: Partial<Reglages>) =>
  modifierParcours({ reglages: { ...lire().reglages, ...changement } });

function sAbonner(prevenir: () => void) {
  abonnes.add(prevenir);
  return () => abonnes.delete(prevenir);
}

/** null tant que la page n'est pas active dans le navigateur. */
export function useParcours(): Parcours | null {
  return useSyncExternalStore(sAbonner, lire, () => null);
}
