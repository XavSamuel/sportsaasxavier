import type { ReactNode } from "react";

/**
 * Identité d'une section de l'app : couleur, motif, écusson, boutons.
 * Les valeurs sont dans src/app/sections.css.
 */
export type NomSection = "seances" | "plan" | "nutrition" | "sante";

/** Même couleur que l'en-tête, pour le haut de l'écran sur iPhone. */
export const COULEURS_SECTION: Record<NomSection, string> = {
  seances: "#E8642C",
  plan: "#182643",
  nutrition: "#F2B33D",
  sante: "#2C6FB7",
};

export function Section({ nom, children }: { nom: NomSection; children: ReactNode }) {
  return <div className={`section section--${nom}`}>{children}</div>;
}
