import "server-only";
import type { Seance } from "@/domaines/entrainements/seance";
import { lireTempsFc } from "@/domaines/entrainements/seances";
import { lireCalendrier } from "@/domaines/plans/prevues";
import { ajouterJours } from "@/lib/dates";
import { conseiller, type Conseil } from "./conseils";
import type { Contexte } from "./constat";
import { relectureEnCours } from "./intensite";

export async function lireConseils(
  seances: Seance[],
  aujourdhui: string,
): Promise<{ conseils: Conseil[]; relecture: boolean }> {
  const [tempsFc, jours] = await Promise.all([
    lireTempsFc(ajouterJours(aujourdhui, -90)),
    lireCalendrier(ajouterJours(aujourdhui, -28), 36, aujourdhui),
  ]);
  const ctx: Contexte = { aujourdhui, seances, tempsFc, jours };
  return { conseils: conseiller(ctx), relecture: relectureEnCours(ctx) };
}
