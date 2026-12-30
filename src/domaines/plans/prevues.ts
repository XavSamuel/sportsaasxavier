import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { lireSeancesEntre } from "@/domaines/entrainements/seances";
import type { CodeSport } from "@/domaines/entrainements/sports";
import { ajouterJours } from "@/lib/dates";
import { DONNEES } from "@/lib/donnees";
import { supabaseServeur } from "@/lib/supabase/serveur";
import { MARGE_JOURS, calendrier, type JourCalendrier, type SeanceFaite } from "./calendrier";
import type { ContenuModele } from "./modele";
import type { ContenuPrevue, SeancePrevue } from "./prevue";
import { validerProgramme } from "./programme";

const COLONNES =
  "id, plan_id, date, titre, structure, duree_prevue_s, distance_prevue_m, statut, notes, sports!inner(code)";

/** Ce que partagent une séance prévue et une séance de la bibliothèque. */
export type LigneContenu = {
  id: number;
  titre: string;
  /** Objet JSON ; un tableau vide (valeur par défaut de la base) = rien. */
  structure: { denivele_m?: number; programme?: unknown } | unknown[] | null;
  duree_prevue_s: number | null;
  distance_prevue_m: number | null;
  notes: string | null;
  sports: { code: CodeSport };
};

type Ligne = LigneContenu & {
  plan_id: number | null;
  date: string;
  statut: "prevue" | "faite" | "sautee" | "deplacee";
};

export function versContenu(l: LigneContenu): ContenuModele & { id: string } {
  const structure = l.structure && !Array.isArray(l.structure) ? l.structure : {};
  return {
    id: String(l.id),
    sport: l.sports.code,
    titre: l.titre,
    dureeS: l.duree_prevue_s ?? 0,
    distanceM: Number(l.distance_prevue_m ?? 0),
    deniveleM: Number(structure.denivele_m ?? 0),
    details: l.notes ?? "",
    programme: validerProgramme(structure.programme),
  };
}

const versPrevue = (l: Ligne): SeancePrevue => ({
  ...versContenu(l),
  date: l.date,
  faite: l.statut === "faite",
  duPlan: l.plan_id !== null,
});

export const idValide = (id: string) => /^\d{1,15}$/.test(id);

/** Calendrier réel, prévu et fait, de `nombre` jours à partir de `debut`. */
export async function lireCalendrier(
  debut: string,
  nombre: number,
  aujourdhui: string,
): Promise<JourCalendrier[]> {
  "use cache: private";
  cacheLife("ecran");
  cacheTag(DONNEES);
  const avant = ajouterJours(debut, -MARGE_JOURS);
  const fin = ajouterJours(debut, nombre - 1 + MARGE_JOURS);
  const [prevues, faites] = await Promise.all([
    supabaseServeur()
      .from("seances_prevues")
      .select(COLONNES)
      .gte("date", avant)
      .lte("date", fin)
      .order("date")
      .order("id")
      .overrideTypes<Ligne[], { merge: false }>(),
    lireSeancesEntre(avant, fin),
  ]);
  if (prevues.error) throw new Error(`Lecture du calendrier : ${prevues.error.message}`);
  // Le calendrier part au navigateur : on n'envoie que ce qui s'affiche.
  const legeres = faites.map(({ id, date, sport, titre, dureeS, distanceM, deniveleM }) => ({
    id, date, sport, titre, dureeS, distanceM, deniveleM,
  }));
  return calendrier(prevues.data.map(versPrevue), legeres, debut, nombre, aujourdhui);
}

export async function lirePrevue(id: string): Promise<SeancePrevue | null> {
  "use cache: private";
  cacheLife("ecran");
  cacheTag(DONNEES);
  if (!idValide(id)) return null;
  const { data, error } = await supabaseServeur()
    .from("seances_prevues")
    .select(COLONNES)
    .eq("id", id)
    .maybeSingle()
    .overrideTypes<Ligne, { merge: false }>();
  if (error) throw new Error(`Lecture de la séance prévue : ${error.message}`);
  return data ? versPrevue(data) : null;
}

/** La vraie séance qui répond à cette séance prévue, le même jour ou un jour voisin. */
export async function lireFaite(prevue: SeancePrevue, aujourdhui: string): Promise<SeanceFaite | null> {
  const jours = await lireCalendrier(ajouterJours(prevue.date, -MARGE_JOURS), 2 * MARGE_JOURS + 1, aujourdhui);
  return jours.flatMap((j) => j.entrees).find((e) => e.prevue?.id === prevue.id)?.faite ?? null;
}

/** Colonnes d'une séance, sans son sport ni son jour. */
export const versLigneContenu = (c: ContenuModele) => ({
  titre: c.titre,
  duree_prevue_s: c.dureeS || null,
  distance_prevue_m: c.distanceM || null,
  structure:
    c.deniveleM || c.programme
      ? { ...(c.deniveleM ? { denivele_m: c.deniveleM } : {}), ...(c.programme ? { programme: c.programme } : {}) }
      : [],
  notes: c.details || null,
});

/** Colonnes d'une séance prévue, sans son sport. */
export const versLigne = (c: ContenuPrevue) => ({ date: c.date, ...versLigneContenu(c) });

export async function lireIdSport(code: CodeSport): Promise<number> {
  const { data, error } = await supabaseServeur().from("sports").select("id").eq("code", code).single();
  if (error) throw new Error(`Lecture du sport : ${error.message}`);
  return data.id as number;
}

/** Ajoute une séance, ou remplace le contenu de la séance `id`. Renvoie son id. */
export async function enregistrerPrevue(
  contenu: ContenuPrevue,
  id: string | null,
  aujourdhui: string,
): Promise<string> {
  const base = supabaseServeur();
  const ligne = {
    ...versLigne(contenu),
    sport_id: await lireIdSport(contenu.sport),
    // Une séance repoussée à plus tard n'est plus faite.
    ...(contenu.date > aujourdhui ? { statut: "prevue" } : {}),
  };
  if (id === null) {
    const { data, error } = await base.from("seances_prevues").insert(ligne).select("id").single();
    if (error) throw new Error(`Ajout de la séance : ${error.message}`);
    return String(data.id);
  }
  if (!idValide(id)) throw new Error("Identifiant de séance invalide.");
  const { data, error } = await base
    .from("seances_prevues")
    // Modifiée à la main, elle n'appartient plus au plan : il ne la remplacera pas.
    .update({ ...ligne, plan_id: null })
    .eq("id", id)
    .select("id");
  if (error) throw new Error(`Modification de la séance : ${error.message}`);
  if (data.length === 0) throw new Error("Cette séance n'existe plus.");
  return id;
}

/** Note faite la séance d'où l'on est parti, au jour où elle a eu lieu : le calendrier les relie. */
export async function rapprocherPrevue(id: string, date: string): Promise<void> {
  if (!idValide(id)) return;
  const { error } = await supabaseServeur()
    .from("seances_prevues")
    .update({ date, statut: "faite" })
    .eq("id", id)
    .eq("statut", "prevue");
  if (error) throw new Error(`Séance prévue faite : ${error.message}`);
}

/**
 * Change le jour d'une séance pas encore faite. Comme toute modification à la main,
 * elle quitte son plan. Renvoie la trace de son envoi à COROS.
 */
export async function deplacerPrevue(id: string, date: string): Promise<string | null> {
  if (!idValide(id)) throw new Error("Identifiant de séance invalide.");
  const { data, error } = await supabaseServeur()
    .from("seances_prevues")
    .update({ date, plan_id: null })
    .eq("id", id)
    .neq("statut", "faite")
    .select("coros_id");
  if (error) throw new Error(`Déplacement de la séance : ${error.message}`);
  if (data.length === 0) throw new Error("Cette séance n'existe plus, ou elle est déjà faite.");
  return data[0].coros_id as string | null;
}

export async function enleverPrevue(id: string): Promise<void> {
  if (!idValide(id)) throw new Error("Identifiant de séance invalide.");
  const { error } = await supabaseServeur().from("seances_prevues").delete().eq("id", id);
  if (error) throw new Error(`Suppression de la séance : ${error.message}`);
}

export async function cocherPrevue(id: string, faite: boolean): Promise<void> {
  if (!idValide(id)) throw new Error("Identifiant de séance invalide.");
  const { error } = await supabaseServeur()
    .from("seances_prevues")
    .update({ statut: faite ? "faite" : "prevue" })
    .eq("id", id);
  if (error) throw new Error(`Statut de la séance : ${error.message}`);
}

/** Séances pas encore faites, avec la trace de leur envoi à COROS. Jamais gardées en mémoire. */
export async function lireLignesPrevues(
  ids: string[],
): Promise<{ prevue: SeancePrevue; corosId: string | null }[]> {
  const { data, error } = await supabaseServeur()
    .from("seances_prevues")
    .select(`${COLONNES}, coros_id`)
    .in("id", ids.filter(idValide))
    .eq("statut", "prevue")
    .order("date")
    .order("id")
    .overrideTypes<(Ligne & { coros_id: string | null })[], { merge: false }>();
  if (error) throw new Error(`Lecture des séances prévues : ${error.message}`);
  return data.map((l) => ({ prevue: versPrevue(l), corosId: l.coros_id }));
}
