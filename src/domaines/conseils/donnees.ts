import "server-only";
import type { Seance } from "@/domaines/entrainements/seance";
import { lireTempsFc } from "@/domaines/entrainements/seances";
import { lirePlanActif } from "@/domaines/plans/plans";
import { lireCalendrier } from "@/domaines/plans/prevues";
import { lireJournal } from "@/domaines/sante/journal";
import { ajouterJours } from "@/lib/dates";
import { coacher, type AvisCoach } from "./conseils";
import type { Contexte } from "./constat";
import { relectureEnCours } from "./intensite";
import { joursActifs, periodesDePause } from "./pause";

export async function lireConseils(
  seances: Seance[],
  aujourdhui: string,
): Promise<{ avis: AvisCoach; relecture: boolean }> {
  const [tempsFc, jours, journal, plan] = await Promise.all([
    lireTempsFc(ajouterJours(aujourdhui, -90)),
    lireCalendrier(ajouterJours(aujourdhui, -28), 36, aujourdhui),
    lireJournal(ajouterJours(aujourdhui, -365)),
    lirePlanActif(),
  ]);
  const ctx: Contexte = {
    aujourdhui, seances, tempsFc, jours,
    pauses: periodesDePause(journal.arrets, plan?.reglages.pauses ?? [], joursActifs(seances, jours)),
    ressentis: journal.ressentis.filter((m) => m.date > ajouterJours(aujourdhui, -28)),
  };
  return { avis: coacher(ctx), relecture: relectureEnCours(ctx) };
}
