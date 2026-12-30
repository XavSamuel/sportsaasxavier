import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { ajouterJours, dateDuJour } from "@/lib/dates";
import { DONNEES } from "@/lib/donnees";
import { supabaseServeur } from "@/lib/supabase/serveur";
import type { DetailsSeance, Seance, SeanceDetaillee, TempsFc } from "./seance";
import { NOMS_SPORT, type CodeSport } from "./sports";

const MAX_LISTE = 200;
const COLONNES =
  "id, debut, titre, source, duree_s, distance_m, denivele_positif_m, fc_moyenne, sports!inner(code)";

type Ligne = {
  id: number;
  debut: string;
  titre: string | null;
  source: Seance["source"];
  duree_s: number | null;
  distance_m: number | null;
  denivele_positif_m: number | null;
  fc_moyenne: number | null;
  sports: { code: CodeSport };
  fichiers_fit?: { donnees: Partial<DetailsSeance> | null } | null;
};

type LigneDetaillee = Ligne & {
  fc_max: number | null;
  calories_kcal: number | null;
  denivele_negatif_m: number | null;
  notes: string | null;
};

function versSeance(ligne: Ligne): Seance {
  const sport = ligne.sports.code;
  const details = ligne.fichiers_fit?.donnees;
  return {
    id: String(ligne.id),
    date: dateDuJour(new Date(ligne.debut)),
    sport,
    titre: ligne.titre ?? NOMS_SPORT[sport],
    source: ligne.source,
    dureeS: ligne.duree_s ?? 0,
    distanceM: ligne.distance_m ?? 0,
    deniveleM: ligne.denivele_positif_m ?? 0,
    fcMoyenne: ligne.fc_moyenne,
    profil: details?.profil ?? [],
    tours: details?.tours ?? [],
    ...(details?.tempsFc ? { tempsFc: details.tempsFc } : {}),
    ...(details?.courbeFc ? { courbeFc: details.courbeFc } : {}),
    ...(details?.cadence ? { cadence: details.cadence } : {}),
  };
}

/** Séances faites, de la plus récente à la plus ancienne. */
export async function lireSeances(): Promise<Seance[]> {
  "use cache: private";
  cacheLife("ecran");
  cacheTag(DONNEES);
  const { data, error } = await supabaseServeur()
    .from("seances")
    .select(COLONNES)
    .order("debut", { ascending: false })
    .limit(MAX_LISTE)
    .overrideTypes<Ligne[], { merge: false }>();
  if (error) throw new Error(`Lecture des séances : ${error.message}`);
  return data.map(versSeance);
}

/** Séances faites entre deux jours, les deux compris, dans l'ordre. */
export async function lireSeancesEntre(debut: string, fin: string): Promise<Seance[]> {
  "use cache: private";
  cacheLife("ecran");
  cacheTag(DONNEES);
  // La base est en UTC : on lit un jour de plus de chaque côté, puis on trie.
  const { data, error } = await supabaseServeur()
    .from("seances")
    .select(COLONNES)
    .gte("debut", `${ajouterJours(debut, -1)}T00:00:00Z`)
    .lt("debut", `${ajouterJours(fin, 2)}T00:00:00Z`)
    .order("debut")
    .overrideTypes<Ligne[], { merge: false }>();
  if (error) throw new Error(`Lecture des séances : ${error.message}`);
  return data.map(versSeance).filter((s) => s.date >= debut && s.date <= fin);
}

/** Temps par fréquence cardiaque des séances depuis `debut`, par id de séance. */
export async function lireTempsFc(debut: string): Promise<Map<string, TempsFc>> {
  "use cache: private";
  cacheLife("ecran");
  cacheTag(DONNEES);
  const { data, error } = await supabaseServeur()
    .from("seances")
    // Seulement ce champ : les courbes et les tours pèsent plusieurs fois plus lourd.
    .select("id, fichiers_fit(tempsFc:donnees->tempsFc)")
    .gte("debut", `${debut}T00:00:00Z`)
    .overrideTypes<{ id: number; fichiers_fit: { tempsFc: TempsFc | null } | null }[], { merge: false }>();
  if (error) throw new Error(`Lecture des fréquences cardiaques : ${error.message}`);
  return new Map(
    data.flatMap((l): [string, TempsFc][] => {
      const temps = l.fichiers_fit?.tempsFc;
      return temps ? [[String(l.id), temps]] : [];
    }),
  );
}

export async function lireSeance(id: string): Promise<SeanceDetaillee | null> {
  "use cache: private";
  cacheLife("ecran");
  cacheTag(DONNEES);
  if (!/^\d{1,15}$/.test(id)) return null;
  const { data, error } = await supabaseServeur()
    .from("seances")
    .select(`${COLONNES}, fc_max, calories_kcal, denivele_negatif_m, notes, fichiers_fit(donnees)`)
    .eq("id", id)
    .maybeSingle()
    .overrideTypes<LigneDetaillee, { merge: false }>();
  if (error) throw new Error(`Lecture de la séance : ${error.message}`);
  if (!data) return null;
  return {
    ...versSeance(data),
    fcMax: data.fc_max,
    caloriesKcal: data.calories_kcal,
    deniveleNegatifM: data.denivele_negatif_m ?? 0,
    notes: data.notes ?? "",
  };
}
