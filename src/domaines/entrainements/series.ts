import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { dateDuJour } from "@/lib/dates";
import { DONNEES } from "@/lib/donnees";
import { supabaseServeur } from "@/lib/supabase/serveur";
import { ajouterManuelle, idFinal, idSport } from "./manuelles";
import { grouper, type SaisieMuscu, type SeanceMuscu } from "./muscu";
import { NOMS_SPORT } from "./sports";

/** Environ un an de muscu à une ou deux séances par semaine. */
const MAX_HISTORIQUE = 80;

function verifier(error: { message: string } | null, action: string): void {
  if (error) throw new Error(`${action} : ${error.message}`);
}

const idValide = (id: string) => /^\d{1,15}$/.test(id);

type Ligne = {
  id: number;
  debut: string;
  titre: string | null;
  series_muscu: Parameters<typeof grouper>[0];
};

/** Séances de muscu avec leurs séries, de la plus récente à la plus ancienne. */
export async function lireHistorique(): Promise<SeanceMuscu[]> {
  "use cache: private";
  cacheLife("ecran");
  cacheTag(DONNEES);
  const { data, error } = await supabaseServeur()
    .from("seances")
    .select("id, debut, titre, series_muscu!inner(ordre, exercice, repetitions, charge_kg, duree_s)")
    .order("debut", { ascending: false })
    .limit(MAX_HISTORIQUE)
    .overrideTypes<Ligne[], { merge: false }>();
  if (error) throw new Error(`Lecture des séries : ${error.message}`);
  return data.map((l) => ({
    id: String(l.id),
    date: dateDuJour(new Date(l.debut)),
    titre: l.titre ?? NOMS_SPORT.muscu,
    exercices: grouper(l.series_muscu),
  }));
}

/** Remplace les séries d'une séance. Les nouvelles d'abord : une panne ne perd rien. */
async function remplacerSeries(seance: number, exercices: SaisieMuscu["exercices"]): Promise<void> {
  const base = supabaseServeur();
  const anciennes = await base.from("series_muscu").select("id").eq("seance_id", seance);
  verifier(anciennes.error, "Lecture des séries");
  const lignes = exercices
    .flatMap((e) => e.series.map((s) => ({ e, s })))
    .map(({ e, s }, ordre) => ({
      seance_id: seance,
      ordre,
      exercice: e.nom,
      charge_kg: s.chargeKg,
      repetitions: e.mesure === "reps" ? s.quantite : null,
      duree_s: e.mesure === "duree" ? s.quantite : null,
    }));
  verifier((await base.from("series_muscu").insert(lignes)).error, "Ajout des séries");
  const ids = (anciennes.data ?? []).map((l) => l.id as number);
  if (ids.length > 0) {
    verifier((await base.from("series_muscu").delete().in("id", ids)).error, "Remplacement des séries");
  }
}

/** Enregistre une séance faite dans l'app et renvoie son id. */
export async function ajouterMuscu(saisie: SaisieMuscu): Promise<string> {
  const id = await ajouterManuelle({ ...saisie, sport: "muscu" });
  await remplacerSeries(id, saisie.exercices);
  return idFinal(id);
}

/** Ajoute ou corrige les séries d'une séance de muscu qui existe déjà. */
export async function modifierSeries(id: string, saisie: SaisieMuscu): Promise<void> {
  if (!idValide(id)) throw new Error("Identifiant de séance invalide.");
  const { data, error } = await supabaseServeur()
    .from("seances")
    .update({ titre: saisie.titre || null })
    .eq("id", id)
    .eq("sport_id", await idSport("muscu"))
    .select("id");
  verifier(error, "Modification de la séance");
  if (!data?.length) throw new Error("Cette séance de muscu n'existe plus.");
  await remplacerSeries(Number(id), saisie.exercices);
}
