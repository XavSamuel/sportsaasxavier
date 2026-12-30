"use client";

import { useLayoutEffect, useRef, type ReactNode } from "react";

/** Dernière période vue. Hors du composant : Next en crée un par adresse. */
let derniere: { vue: string; debut: string } | null = null;

/**
 * Fait glisser la semaine ou le mois du côté où on va (mouvement.css). La page
 * porte `data-sens` pour que les autres cartes, inchangées, ne bougent pas.
 */
export function Periode({ vue, debut, children }: { vue: string; debut: string; children: ReactNode }) {
  const boite = useRef<HTMLDivElement>(null);
  useLayoutEffect(() => {
    const page = boite.current?.closest<HTMLElement>(".ecran-corps");
    if (page) {
      if (derniere?.vue === vue && derniere.debut !== debut) {
        page.dataset.sens = debut > derniere.debut ? "apres" : "avant";
      } else {
        delete page.dataset.sens;
      }
    }
    derniere = { vue, debut };
  }, [vue, debut]);
  return <div ref={boite} className="pile cal-periode-contenu">{children}</div>;
}
