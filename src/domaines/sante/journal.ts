import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { DONNEES } from "@/lib/donnees";
import { supabaseServeur } from "@/lib/supabase/serveur";
import type { Ressenti } from "./ressenti";
import type { Mesure } from "./serie";

/**
 * Ce que Xavier dit de lui-même, dans `mesures_sante`, une ligne par jour et par
 * source : « ressenti » (score sur 100, par quarts) et « pause » (jour où il a
 * répondu que son arrêt était voulu). Voir docs/decisions/0014-six-reparations.md.
 */
export type Journal = { ressentis: Mesure[]; arrets: string[] };

const PAR_NIVEAU = 25;

/** Du plus ancien au plus récent. */
export async function lireJournal(depuis: string): Promise<Journal> {
  "use cache: private";
  cacheLife("ecran");
  cacheTag(DONNEES);
  const { data, error } = await supabaseServeur()
    .from("mesures_sante")
    .select("date, source, score_recuperation")
    .in("source", ["ressenti", "pause"])
    .gte("date", depuis)
    .order("date")
    .overrideTypes<{ date: string; source: string; score_recuperation: number | null }[], { merge: false }>();
  if (error) throw new Error(`Lecture du journal : ${error.message}`);
  return {
    ressentis: data.flatMap((l) =>
      l.source === "ressenti" && l.score_recuperation !== null
        ? [{ date: l.date, valeur: l.score_recuperation / PAR_NIVEAU }]
        : [],
    ),
    arrets: data.filter((l) => l.source === "pause").map((l) => l.date),
  };
}

/** Une deuxième réponse le même jour remplace la première. */
export async function noterRessenti(date: string, ressenti: Ressenti): Promise<void> {
  const { error } = await supabaseServeur()
    .from("mesures_sante")
    .upsert(
      { date, source: "ressenti", score_recuperation: Number(ressenti) * PAR_NIVEAU },
      { onConflict: "date,source" },
    );
  if (error) throw new Error(`Ajout du ressenti : ${error.message}`);
}

export async function noterArret(date: string): Promise<void> {
  const { error } = await supabaseServeur()
    .from("mesures_sante")
    .upsert({ date, source: "pause" }, { onConflict: "date,source" });
  if (error) throw new Error(`Ajout de la pause : ${error.message}`);
}

/** Annule la pause déclarée ce jour-là. */
export async function enleverArret(date: string): Promise<void> {
  const { error } = await supabaseServeur()
    .from("mesures_sante").delete().eq("source", "pause").eq("date", date);
  if (error) throw new Error(`Retrait de la pause : ${error.message}`);
}
