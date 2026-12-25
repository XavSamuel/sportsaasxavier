import "server-only";
import { ajouterJours } from "@/lib/dates";
import { supabaseServeur } from "@/lib/supabase/serveur";
import type { EtatSante, Mesure } from "./serie";

type Ligne = {
  date: string;
  vfc_ms: number | null;
  fc_repos: number | null;
  sommeil_min: number | null;
  score_recuperation: number | null;
};

/** Mesures COROS des 7 derniers jours, aujourd'hui compris. */
export async function lireSante(aujourdhui: string): Promise<EtatSante> {
  const { data, error } = await supabaseServeur()
    .from("mesures_sante")
    .select("date, vfc_ms, fc_repos, sommeil_min, score_recuperation")
    .eq("source", "coros")
    .gte("date", ajouterJours(aujourdhui, -6))
    .lte("date", aujourdhui)
    .order("date")
    .overrideTypes<Ligne[], { merge: false }>();
  if (error) throw new Error(`Lecture de la santé : ${error.message}`);
  const serie = (cle: Exclude<keyof Ligne, "date">): Mesure[] =>
    data.flatMap((l) => {
      const valeur = l[cle];
      return valeur === null ? [] : [{ date: l.date, valeur: Number(valeur) }];
    });
  return {
    vfcMs: serie("vfc_ms"),
    fcRepos: serie("fc_repos"),
    sommeilMin: serie("sommeil_min"),
    recuperation: serie("score_recuperation"),
  };
}
