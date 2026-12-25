"use client";

import { useSyncExternalStore } from "react";

/**
 * Une valeur gardée sur l'appareil (localStorage) : une séance commencée survit à
 * un téléphone verrouillé, à l'app fermée et à un gym sans réseau.
 */
export function creerMemoire<T>(cle: string) {
  const abonnes = new Set<() => void>();
  let memoire: T | null | undefined;

  function lire(): T | null {
    if (memoire !== undefined) return memoire;
    try {
      memoire = JSON.parse(localStorage.getItem(cle) ?? "null") as T | null;
    } catch {
      memoire = null; // stockage bloqué ou contenu illisible
    }
    return memoire;
  }

  function ecrire(valeur: T | null): void {
    if (valeur === lire()) return;
    memoire = valeur;
    try {
      if (valeur === null) localStorage.removeItem(cle);
      else localStorage.setItem(cle, JSON.stringify(valeur));
    } catch {
      // Stockage bloqué : la valeur reste valable jusqu'à la fermeture de l'app.
    }
    abonnes.forEach((prevenir) => prevenir());
  }

  return {
    lire,
    ecrire,
    /** Change la valeur seulement s'il y en a une. */
    modifier(changer: (valeur: T) => T): void {
      const valeur = lire();
      if (valeur !== null) ecrire(changer(valeur));
    },
    /** undefined tant que la page n'est pas active dans le navigateur. */
    useValeur(): T | null | undefined {
      return useSyncExternalStore(
        (prevenir) => {
          abonnes.add(prevenir);
          return () => abonnes.delete(prevenir);
        },
        lire,
        () => undefined,
      );
    },
  };
}
