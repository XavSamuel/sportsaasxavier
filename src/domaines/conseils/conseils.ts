import type { JourCalendrier } from "@/domaines/plans/calendrier";
import { lienNouvelle } from "@/domaines/plans/prevue";
import { JOURS, rangDuJour } from "@/lib/dates";
import { charge } from "./charge";
import { type Constat, type Contexte, type Geste, type Lien } from "./constat";
import { equilibre } from "./equilibre";
import { intensite } from "./intensite";
import { progression } from "./progression";

export type Conseil = Omit<Constat, "geste" | "poids"> & { action: Lien | null };

/** Les constats de la semaine, du plus important au moins important. */
export function conseiller(ctx: Contexte): Conseil[] {
  // Chaque règle tient compte des précédentes : pas de côtes après un excès.
  const surcharge = charge(ctx);
  const fatigue = surcharge?.ton === "attention";
  const effort = intensite(ctx, fatigue);
  const retenus = [
    surcharge,
    effort,
    progression(ctx, fatigue || effort?.ton === "attention"),
    equilibre(ctx, fatigue),
  ]
    .filter((c) => c !== null)
    .sort((a, b) => b.poids - a.poids);

  const pris = new Set<string>();
  return retenus.map(({ sujet, ton, etiquette, valeur, unite, ecart, barres, geste }) => ({
    sujet, ton, etiquette, valeur, unite, ecart, barres, action: versAction(geste, ctx, pris),
  }));
}

function versAction(geste: Geste | null, ctx: Contexte, pris: Set<string>): Lien | null {
  if (!geste || !("ajouter" in geste)) return geste;
  const date = jourLibre(ctx.jours, ctx.aujourdhui, pris);
  if (!date) return null;
  pris.add(date);
  const { minutes, ...seance } = geste.ajouter;
  return {
    nom: `+ ${seance.titre} ${JOURS[rangDuJour(date)].nom}`,
    href: lienNouvelle({ ...seance, date, minutes }),
  };
}

/** Un jour sans rien de prévu, le plus près possible d'après-demain. */
function jourLibre(jours: JourCalendrier[], aujourdhui: string, pris: Set<string>): string | null {
  const libres = jours
    .filter((j) => j.date > aujourdhui)
    .map((j, i) => ({ ...j, ecart: Math.abs(i - 1) }))
    .filter((j) => !pris.has(j.date) && j.entrees.every((e) => !e.prevue));
  return libres.sort((a, b) => a.ecart - b.ecart || (a.date < b.date ? 1 : -1))[0]?.date ?? null;
}
