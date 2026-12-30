import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { DONNEES } from "@/lib/donnees";
import { supabaseServeur } from "@/lib/supabase/serveur";
import { trouverPareille, type ContenuModele, type SeanceModele } from "./modele";
import { idValide, lireIdSport, versContenu, versLigneContenu, type LigneContenu } from "./prevues";

const TABLE = "seances_modeles";
const COLONNES = "id, titre, structure, duree_prevue_s, distance_prevue_m, notes, sports!inner(code)";

/** La table arrive avec une migration : tant qu'elle n'est pas passée, l'app marche sans bibliothèque. */
const tableAbsente = (code: string) => code === "PGRST205" || code === "42P01";

async function lireBase(): Promise<SeanceModele[] | null> {
  const { data, error } = await supabaseServeur()
    .from(TABLE)
    .select(COLONNES)
    .order("modifie_le", { ascending: false })
    .overrideTypes<LigneContenu[], { merge: false }>();
  if (error && tableAbsente(error.code)) return null;
  if (error) throw new Error(`Lecture de la bibliothèque : ${error.message}`);
  return data.map(versContenu);
}

/** Bibliothèque, la dernière touchée d'abord ; null si la base n'est pas prête. */
export async function lireModeles(): Promise<SeanceModele[] | null> {
  "use cache: private";
  cacheLife("ecran");
  cacheTag(DONNEES);
  return lireBase();
}

export async function lireModele(id: string): Promise<SeanceModele | null> {
  return (await lireModeles())?.find((m) => m.id === id) ?? null;
}

/** Garde une séance, ou remplace le contenu de la séance `id`. Renvoie son id. */
export async function enregistrerModele(contenu: ContenuModele, id: string | null): Promise<string> {
  if (id === null) {
    // Un deuxième envoi (réseau coupé, double toucher) ne crée pas de double.
    const pareille = trouverPareille((await lireBase()) ?? [], contenu);
    if (pareille) return pareille.id;
  } else if (!idValide(id)) {
    throw new Error("Identifiant de séance invalide.");
  }
  const table = supabaseServeur().from(TABLE);
  const ligne = { ...versLigneContenu(contenu), sport_id: await lireIdSport(contenu.sport) };
  const { data, error } = await (id === null ? table.insert(ligne) : table.update(ligne).eq("id", id)).select("id");
  if (error) throw new Error(`Enregistrement dans la bibliothèque : ${error.message}`);
  if (data.length === 0) throw new Error("Cette séance n'est plus dans la bibliothèque.");
  return String(data[0].id);
}

export async function enleverModele(id: string): Promise<void> {
  if (!idValide(id)) throw new Error("Identifiant de séance invalide.");
  const { error } = await supabaseServeur().from(TABLE).delete().eq("id", id);
  if (error) throw new Error(`Retrait de la bibliothèque : ${error.message}`);
}
