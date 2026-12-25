"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { Attente } from "@/composants/base";
import type { Objectif } from "@/domaines/plans/objectif";
import { useParcours, type Parcours } from "../parcours";

/** Affiche l'étape seulement si un objectif est commencé (lien direct, rechargement). */
export function AvecBrouillon({
  children,
}: {
  children: (parcours: Parcours, objectif: Objectif) => ReactNode;
}) {
  const parcours = useParcours();
  if (!parcours) return <Attente />;
  if (!parcours.brouillon) {
    return (
      <div className="ecran-corps ecran-corps--etroit">
        <p>Commence par choisir ton objectif.</p>
        <div className="actions">
          <Link href="/plan/objectif" className="bouton">
            Choisir un objectif
          </Link>
        </div>
      </div>
    );
  }
  return children(parcours, parcours.brouillon);
}
