import { creve } from "@/domaines/sante/ressenti";
import { moyenne } from "@/domaines/sante/serie";
import { nombre } from "@/lib/formats";
import { alleger } from "./charge";
import type { Constat, Contexte } from "./constat";

/**
 * « Crevé », noté aujourd'hui ou hier : le signal de fatigue le plus direct.
 * `dejaAllege` : la charge propose déjà d'alléger la même séance.
 */
export function ressenti(ctx: Contexte, dejaAllege: boolean): Constat | null {
  const note = creve(ctx.ressentis, ctx.aujourdhui);
  if (!note) return null;
  const avant = ctx.ressentis.filter((m) => m.date < note.date);
  const barre = (nom: string, valeur: number) => ({ nom, valeur: `${nombre(valeur, 1)} / 4`, part: valeur * 25 });
  return {
    sujet: "ressenti",
    ton: "attention",
    poids: 95,
    etiquette: "Ta forme",
    valeur: "1",
    unite: "/ 4",
    barres: [
      barre(note.date === ctx.aujourdhui ? "Aujourd’hui" : "Hier", note.valeur),
      ...(avant.length >= 3 ? [barre("Moyenne 4 sem.", moyenne(avant))] : []),
    ],
    geste: dejaAllege ? null : alleger(ctx),
  };
}
