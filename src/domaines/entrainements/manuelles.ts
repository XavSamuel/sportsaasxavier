import "server-only";
import { supabaseServeur } from "@/lib/supabase/serveur";
import { trouverDoublons, type Creneau } from "./doublons";
import type { CodeSport } from "./sports";

/** Une séance de la montre peut arriver plusieurs jours après. */
const JOURS_DOUBLONS = 30;

function verifier(error: { message: string } | null, action: string): void {
  if (error) throw new Error(`${action} : ${error.message}`);
}

export async function idSport(code: CodeSport): Promise<number> {
  const { data, error } = await supabaseServeur().from("sports").select("id").eq("code", code).single();
  if (error) throw new Error(`Lecture du sport : ${error.message}`);
  return data.id as number;
}

/** Séance faite avec l'app. La même `cle` envoyée deux fois ne crée qu'une séance. */
export async function ajouterManuelle(s: {
  cle: string;
  sport: CodeSport;
  titre: string;
  debut: string;
  dureeS: number;
  notes?: string;
}): Promise<number> {
  const { data, error } = await supabaseServeur()
    .from("seances")
    .upsert(
      {
        debut: s.debut,
        sport_id: await idSport(s.sport),
        titre: s.titre || null,
        duree_s: s.dureeS,
        notes: s.notes || null,
        source: "manuel",
        source_id: s.cle,
      },
      { onConflict: "source,source_id" },
    )
    .select("id")
    .single();
  if (error) throw new Error(`Ajout de la séance : ${error.message}`);
  return data.id as number;
}

/** Supprime une séance notée dans l'app. Celles de la montre restent. */
export async function supprimerManuelle(id: string): Promise<void> {
  if (!/^\d{1,15}$/.test(id)) throw new Error("Identifiant de séance invalide.");
  const { error } = await supabaseServeur().from("seances").delete().eq("id", id).eq("source", "manuel");
  verifier(error, "Suppression de la séance");
}

/**
 * La montre a peut-être déjà envoyé la même séance : on la réunit tout de suite.
 * Sinon, la prochaine synchro s'en charge.
 */
export async function idFinal(id: number): Promise<string> {
  try {
    return String((await reunirDoublons()).get(id) ?? id);
  } catch (e) {
    console.error("Doublons :", e);
    return String(id);
  }
}

/**
 * Une même séance notée dans l'app et enregistrée par la montre n'en fait plus
 * qu'une : le nom, les notes et les séries passent dans celle de la montre, puis
 * la copie disparaît. Renvoie l'ancien id et le nouveau.
 */
export async function reunirDoublons(): Promise<Map<number, number>> {
  const base = supabaseServeur();
  const depuis = new Date(Date.now() - JOURS_DOUBLONS * 86_400_000).toISOString();
  const { data, error } = await base
    .from("seances")
    .select("id, debut, titre, notes, duree_s, source, sports!inner(code), series_muscu(id)")
    .gte("debut", depuis)
    .overrideTypes<
      {
        id: number; debut: string; titre: string | null; notes: string | null; duree_s: number | null;
        source: string; sports: { code: CodeSport }; series_muscu: { id: number }[];
      }[],
      { merge: false }
    >();
  if (error) throw new Error(`Lecture des séances : ${error.message}`);
  const creneaux = (source: string): Creneau[] =>
    data
      .filter((s) => s.source === source)
      .map((s) => ({
        id: s.id, sport: s.sports.code, debut: s.debut, dureeS: s.duree_s ?? 0, series: s.series_muscu.length,
      }));

  const reunies = new Map<number, number>();
  for (const { manuelle, montre } of trouverDoublons(creneaux("manuel"), creneaux("coros"))) {
    const deplacees = await base.from("series_muscu").update({ seance_id: montre }).eq("seance_id", manuelle);
    verifier(deplacees.error, "Déplacement des séries");
    const { titre, notes } = data.find((s) => s.id === manuelle)!;
    const garde = { ...(titre ? { titre } : {}), ...(notes ? { notes } : {}) };
    if (Object.keys(garde).length > 0) {
      verifier((await base.from("seances").update(garde).eq("id", montre)).error, "Nom de la séance");
    }
    verifier((await base.from("seances").delete().eq("id", manuelle)).error, "Retrait du doublon");
    reunies.set(manuelle, montre);
  }
  return reunies;
}
