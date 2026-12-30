import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { z } from "zod";
import { lireSeancesEntre } from "@/domaines/entrainements/seances";
import type { CodeSport } from "@/domaines/entrainements/sports";
import { ajouterJours, lundiDe } from "@/lib/dates";
import { DONNEES } from "@/lib/donnees";
import { supabaseServeur } from "@/lib/supabase/serveur";
import { joursOccupes, type Contexte } from "./demande";
import { SEMAINES_MAX, type Demande, type Plan } from "./generer";
import { JOURS_NIVEAU, mesurerNiveau } from "./niveau";
import { NOMS_OBJECTIF, SchemaObjectif, type Objectif } from "./objectif";
import { lireCalendrier, versLigne } from "./prevues";
import { SchemaReglages, type Reglages } from "./reglages";

export type PlanActif = {
  id: string;
  objectif: Objectif;
  reglages: Reglages;
  origine: string;
  fin: string;
};

/** Contenu JSON de `plans.objectif` : de quoi refaire le même plan. */
const SchemaContenu = z.object({
  objectif: SchemaObjectif,
  reglages: SchemaReglages,
  origine: z.string(),
});

/** Le plan le plus récent ; null sans plan. */
export async function lirePlanActif(): Promise<PlanActif | null> {
  "use cache: private";
  cacheLife("ecran");
  cacheTag(DONNEES);
  const { data, error } = await supabaseServeur()
    .from("plans")
    .select("id, objectif, date_fin")
    .order("id", { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) throw new Error(`Lecture du plan : ${error.message}`);
  if (!data) return null;
  const contenu = SchemaContenu.parse(JSON.parse(String(data.objectif)));
  return { id: String(data.id), fin: String(data.date_fin), ...contenu };
}

export async function lireContexte(aujourdhui: string): Promise<Contexte> {
  const lundi = lundiDe(aujourdhui);
  const [seances, jours] = await Promise.all([
    lireSeancesEntre(ajouterJours(aujourdhui, -JOURS_NIVEAU), aujourdhui),
    lireCalendrier(lundi, (SEMAINES_MAX + 2) * 7, aujourdhui),
  ]);
  return { aujourdhui, niveau: mesurerNiveau(seances, aujourdhui), occupes: joursOccupes(jours) };
}

/**
 * Met le plan au calendrier, puis enlève les plans d'avant. Le nouveau est écrit
 * en premier : si une étape échoue, rien n'est perdu et recommencer suffit.
 */
export async function enregistrerPlan(plan: Plan, d: Demande): Promise<void> {
  const base = supabaseServeur();
  const sports = await base.from("sports").select("id, code");
  if (sports.error) throw new Error(`Lecture des sports : ${sports.error.message}`);
  const ids = new Map(sports.data.map((s) => [s.code as CodeSport, s.id as number]));

  const { objectif, reglages, origine } = d;
  const ajout = await base
    .from("plans")
    .insert({
      nom: objectif.nom || NOMS_OBJECTIF[objectif.type],
      objectif: JSON.stringify({ objectif, reglages, origine }),
      date_debut: plan.debut,
      date_fin: plan.fin,
    })
    .select("id")
    .single();
  if (ajout.error) throw new Error(`Ajout du plan : ${ajout.error.message}`);
  const id = ajout.data.id as number;

  const seances = await base.from("seances_prevues").insert(
    plan.semaines
      .flatMap((s) => s.seances)
      .map((s) => ({ ...versLigne(s), plan_id: id, sport_id: ids.get(s.sport)! })),
  );
  if (seances.error) {
    await base.from("plans").delete().eq("id", id);
    throw new Error(`Ajout des séances : ${seances.error.message}`);
  }
  await enleverPlans(plan.debut, id);
}

/**
 * Enlève les plans plus anciens que `avant` (tous sans `avant`). Leurs séances
 * passées ou faites restent au calendrier ; celles à venir partent avec eux.
 */
export async function enleverPlans(aPartirDe: string, avant?: number): Promise<void> {
  const base = supabaseServeur();
  let lecture = base.from("plans").select("id");
  if (avant !== undefined) lecture = lecture.lt("id", avant);
  const { data, error } = await lecture;
  if (error) throw new Error(`Lecture des plans : ${error.message}`);
  const ids = data.map((p) => p.id as number);
  if (ids.length === 0) return;
  const garde = await base
    .from("seances_prevues")
    .update({ plan_id: null })
    .in("plan_id", ids)
    .or(`date.lt.${aPartirDe},statut.neq.prevue`);
  if (garde.error) throw new Error(`Séances à garder : ${garde.error.message}`);
  const retrait = await base.from("plans").delete().in("id", ids);
  if (retrait.error) throw new Error(`Retrait du plan : ${retrait.error.message}`);
}
