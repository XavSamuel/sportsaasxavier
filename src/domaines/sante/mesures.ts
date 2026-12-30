import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { ajouterJours } from "@/lib/dates";
import { DONNEES } from "@/lib/donnees";
import { supabaseServeur } from "@/lib/supabase/serveur";
import type { EtatSante, Mesure } from "./serie";

type Ligne = {
  date: string;
  vfc_ms: number | null;
  fc_repos: number | null;
  sommeil_min: number | null;
  score_recuperation: number | null;
};

/** Mesures COROS des derniers jours, aujourd'hui compris. */
export async function lireSante(aujourdhui: string, jours: number): Promise<EtatSante> {
  "use cache: private";
  cacheLife("ecran");
  cacheTag(DONNEES);
  const { data, error } = await supabaseServeur()
    .from("mesures_sante")
    .select("date, vfc_ms, fc_repos, sommeil_min, score_recuperation")
    .eq("source", "coros")
    .gte("date", ajouterJours(aujourdhui, 1 - jours))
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

/** Pesées saisies dans l'app, les 30 dernières. */
export async function lirePesees(): Promise<Mesure[]> {
  "use cache: private";
  cacheLife("ecran");
  cacheTag(DONNEES);
  const { data, error } = await supabaseServeur()
    .from("mesures_sante")
    .select("date, poids_kg")
    .eq("source", "manuel")
    .not("poids_kg", "is", null)
    .order("date", { ascending: false })
    .limit(30)
    .overrideTypes<{ date: string; poids_kg: number }[], { merge: false }>();
  if (error) throw new Error(`Lecture du poids : ${error.message}`);
  return data.map((l) => ({ date: l.date, valeur: Number(l.poids_kg) })).reverse();
}

export async function noterPoids(date: string, poidsKg: number): Promise<void> {
  const { error } = await supabaseServeur()
    .from("mesures_sante")
    .upsert({ date, source: "manuel", poids_kg: poidsKg }, { onConflict: "date,source" });
  if (error) throw new Error(`Ajout du poids : ${error.message}`);
}
