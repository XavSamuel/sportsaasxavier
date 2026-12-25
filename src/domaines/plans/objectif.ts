import { z } from "zod";
import { dateValide, semainesEntre } from "@/lib/dates";

export type TypeObjectif =
  | "trail_court"
  | "trail_long"
  | "ultra"
  | "route"
  | "forme";

export const NOMS_OBJECTIF: Record<TypeObjectif, string> = {
  trail_court: "Trail court",
  trail_long: "Trail long",
  ultra: "Ultra",
  route: "Route",
  forme: "Garder la forme",
};

export type Objectif = {
  type: TypeObjectif;
  nom: string;
  distanceKm: number | null;
  deniveleM: number | null;
  date: string | null;
};

/** Contrôle un objectif reçu du navigateur ou relu de la base. */
export const SchemaObjectif: z.ZodType<Objectif> = z
  .object({
    type: z.enum(["trail_court", "trail_long", "ultra", "route", "forme"]),
    nom: z.string().max(80),
    distanceKm: z.number().positive().max(500).nullable(),
    deniveleM: z.number().min(0).max(30_000).nullable(),
    date: z.string().refine(dateValide).nullable(),
  })
  .refine((o) => (o.type === "forme") === (o.date === null) && (o.date === null) === (o.distanceKm === null));

export type SaisieObjectif = {
  type: Exclude<TypeObjectif, "forme">;
  nom: string;
  distance: string;
  denivele: string;
  date: string;
};

export type ErreursObjectif = Partial<
  Record<"distance" | "denivele" | "date", string>
>;

/** Accepte la virgule décimale et les espaces : « 1 800 », « 42,2 ». */
export function lireNombre(texte: string): number | null {
  const propre = texte.replace(/[\s\u00a0\u202f]/g, "").replace(",", ".");
  if (!/^\d+(\.\d+)?$/.test(propre)) return null;
  return Number(propre);
}

export function validerObjectif(
  saisie: SaisieObjectif,
  aujourdhui: string,
): { objectif: Objectif } | { erreurs: ErreursObjectif } {
  const erreurs: ErreursObjectif = {};
  const distanceKm = lireNombre(saisie.distance);
  if (!distanceKm || distanceKm > 500) erreurs.distance = "Écris la distance en km, par exemple 42.";

  const deniveleM = saisie.denivele.trim() ? lireNombre(saisie.denivele) : null;
  if (saisie.denivele.trim() && (deniveleM === null || deniveleM > 30_000)) {
    erreurs.denivele = "Écris le dénivelé en mètres, par exemple 1800.";
  }

  if (!/^\d{4}-\d{2}-\d{2}$/.test(saisie.date)) {
    erreurs.date = "Choisis la date de la course.";
  } else if (saisie.date <= aujourdhui) {
    erreurs.date = "Choisis une date à venir.";
  } else if (semainesEntre(aujourdhui, saisie.date) >= 51) {
    erreurs.date = "Choisis une date d’ici un an.";
  }

  if (Object.keys(erreurs).length > 0) return { erreurs };
  return {
    objectif: {
      type: saisie.type,
      nom: saisie.nom.trim().slice(0, 80),
      distanceKm,
      deniveleM,
      date: saisie.date,
    },
  };
}

/** Semaines avant la course, ou null si la date manque ou est passée. */
export function semainesDePreparation(
  aujourdhui: string,
  date: string,
): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date <= aujourdhui) return null;
  return semainesEntre(aujourdhui, date);
}
