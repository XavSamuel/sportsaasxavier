import { ajouterJours } from "@/lib/dates";
import type { Mesure } from "./serie";

/** « Comment tu te sens ? », de 1 (crevé) à 4 (en feu). */
export const RESSENTIS = [
  { valeur: "1", nom: "Crevé" },
  { valeur: "2", nom: "Correct" },
  { valeur: "3", nom: "Bien" },
  { valeur: "4", nom: "En feu" },
] as const;
export type Ressenti = (typeof RESSENTIS)[number]["valeur"];

export const estRessenti = (v: unknown): v is Ressenti => RESSENTIS.some((r) => r.valeur === v);

/** Le « crevé » noté aujourd'hui ou hier. Plus vieux, il ne dit plus rien ; un nouveau l'efface. */
export function creve(ressentis: Mesure[], aujourdhui: string): Mesure | null {
  const dernier = ressentis.filter((m) => m.date <= aujourdhui).at(-1);
  return dernier && dernier.valeur === 1 && dernier.date >= ajouterJours(aujourdhui, -1) ? dernier : null;
}
