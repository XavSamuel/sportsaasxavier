import "server-only";
import { chiffrer, dechiffrer } from "@/lib/acces/coffre";
import { VERSION_DETAILS } from "@/domaines/entrainements/seance";
import { lireLignesPrevues } from "@/domaines/plans/prevues";
import { supabaseServeur } from "@/lib/supabase/serveur";
import type { DepotEnvoi } from "./envoi";
import type { Jetons } from "./oauth";
import type { DepotSante } from "./sante";
import { ecrireEnvoi, lireEnvoi } from "./seance-coros";
import type { DepotRelecture, DepotSeances } from "./synchro";

/** Le coach regarde environ 90 jours : inutile de relire plus loin. */
const JOURS_RELECTURE = 100;
const MAX_ESSAIS = 3;
/** Une synchro plus vieille que ça a planté : on reprend le verrou. */
const VERROU_MS = 5 * 60_000;

function verifier(error: { message: string } | null, action: string): void {
  if (error) throw new Error(`${action} : ${error.message}`);
}

export type EtatConnexion = {
  connecteLe: string;
  derniereSynchro: string | null;
  derniereErreur: string | null;
};

export async function lireEtat(): Promise<EtatConnexion | null> {
  const { data, error } = await supabaseServeur()
    .from("connexion_coros")
    .select("connecte_le, derniere_synchro, derniere_erreur")
    .maybeSingle();
  verifier(error, "Lecture de la connexion COROS");
  return data
    ? {
        connecteLe: data.connecte_le,
        derniereSynchro: data.derniere_synchro,
        derniereErreur: data.derniere_erreur,
      }
    : null;
}

const colonnesJetons = (j: Jetons) => ({
  emetteur: j.emetteur,
  client_id: j.clientId,
  jeton_acces: chiffrer(j.acces),
  jeton_renouvellement: chiffrer(j.renouvellement),
  expire_le: j.expireLe.toISOString(),
});

/** Nouvelle connexion : remplace l'ancienne et ses échecs. */
export async function creerConnexion(jetons: Jetons): Promise<void> {
  const base = supabaseServeur();
  const echecs = await base.from("echecs_coros").delete().neq("activite_id", "");
  verifier(echecs.error, "Remise à zéro des échecs COROS");
  const { error } = await base.from("connexion_coros").upsert({
    id: 1,
    ...colonnesJetons(jetons),
    connecte_le: new Date().toISOString(),
    synchro_debut: null,
    derniere_synchro: null, // sinon la synchro automatique attendrait une heure
    derniere_erreur: null,
  });
  verifier(error, "Enregistrement de la connexion COROS");
}

/**
 * Chaque connexion a son propre `client_id` : une synchro encore en cours ne peut
 * donc pas écraser les jetons d'une reconnexion faite entre-temps.
 */
export async function garderJetons(jetons: Jetons): Promise<void> {
  const { error } = await supabaseServeur()
    .from("connexion_coros")
    .update(colonnesJetons(jetons))
    .eq("id", 1)
    .eq("client_id", jetons.clientId);
  verifier(error, "Renouvellement de la connexion COROS");
}

export async function supprimerConnexion(): Promise<void> {
  const { error } = await supabaseServeur().from("connexion_coros").delete().eq("id", 1);
  verifier(error, "Suppression de la connexion COROS");
}

/**
 * Réserve la synchro et renvoie les jetons ; null si une autre est en cours.
 * Le verrou protège aussi le jeton de renouvellement, qui ne sert qu'une fois.
 */
export async function prendreVerrou(): Promise<Jetons | null> {
  const maintenant = Date.now();
  const reserver = () =>
    supabaseServeur()
      .from("connexion_coros")
      .update({ synchro_debut: new Date(maintenant).toISOString() })
      .eq("id", 1);
  const colonnes = "emetteur, client_id, jeton_acces, jeton_renouvellement, expire_le";
  // Libre, sinon abandonné depuis longtemps. Deux essais plutôt qu'un filtre `or` : avec
  // une mise à jour, il échoue sur certaines versions de PostgREST.
  const libre = await reserver().is("synchro_debut", null).select(colonnes).maybeSingle();
  verifier(libre.error, "Verrou de la synchro COROS");
  let data = libre.data;
  if (!data) {
    const abandonne = await reserver()
      .lt("synchro_debut", new Date(maintenant - VERROU_MS).toISOString())
      .select(colonnes)
      .maybeSingle();
    verifier(abandonne.error, "Verrou de la synchro COROS");
    data = abandonne.data;
  }
  if (!data) return null;
  try {
    return {
      emetteur: data.emetteur,
      clientId: data.client_id,
      acces: dechiffrer(data.jeton_acces),
      renouvellement: dechiffrer(data.jeton_renouvellement),
      expireLe: new Date(data.expire_le),
    };
  } catch {
    const message = "Jetons COROS illisibles : reconnecte la montre.";
    await rendreVerrou(message);
    throw new Error(message);
  }
}

export async function rendreVerrou(erreur: string | null): Promise<void> {
  const { error } = await supabaseServeur()
    .from("connexion_coros")
    .update({
      synchro_debut: null,
      derniere_erreur: erreur,
      ...(erreur ? {} : { derniere_synchro: new Date().toISOString() }),
    })
    .eq("id", 1);
  verifier(error, "Fin de la synchro COROS");
}

/** Libère la connexion après un envoi : ce n'était pas une synchro, sa date ne change pas. */
export async function libererVerrou(): Promise<void> {
  const { error } = await supabaseServeur()
    .from("connexion_coros")
    .update({ synchro_debut: null })
    .eq("id", 1);
  verifier(error, "Fin de l'envoi à COROS");
}

export function depotEnvoi(): DepotEnvoi {
  return {
    async lire(ids) {
      const lignes = await lireLignesPrevues(ids);
      return lignes.map(({ prevue, corosId }) => ({ prevue, envoi: lireEnvoi(corosId) }));
    },
    async noter(id, envoi) {
      const { error } = await supabaseServeur()
        .from("seances_prevues")
        .update({ coros_id: envoi && ecrireEnvoi(envoi), envoyee_coros: envoi?.confirme ?? false })
        .eq("id", id);
      verifier(error, "Suivi de l'envoi à COROS");
    },
  };
}

export function depotSante(): DepotSante {
  const base = supabaseServeur();
  return {
    async enregistrer(jours) {
      const { data, error } = await base
        .from("mesures_sante")
        .select("date, vfc_ms, fc_repos, sommeil_min, score_recuperation")
        .eq("source", "coros")
        .in("date", jours.map((j) => j.date));
      verifier(error, "Lecture des mesures de santé");
      const connus = new Map((data ?? []).map((l) => [l.date, l]));
      const lignes = jours.map((j) => {
        const connu = connus.get(j.date);
        return {
          date: j.date,
          source: "coros",
          vfc_ms: j.vfcMs ?? connu?.vfc_ms ?? null,
          fc_repos: j.fcRepos ?? connu?.fc_repos ?? null,
          sommeil_min: j.sommeilMin ?? connu?.sommeil_min ?? null,
          score_recuperation: j.recuperation ?? connu?.score_recuperation ?? null,
        };
      });
      const ajout = await base.from("mesures_sante").upsert(lignes, { onConflict: "date,source" });
      verifier(ajout.error, "Ajout des mesures de santé");
    },
  };
}

export function depotSeances(): DepotSeances {
  const base = supabaseServeur();
  return {
    async idsAIgnorer() {
      const [seances, echecs] = await Promise.all([
        base
          .from("seances")
          // Une séance sans son fichier (import interrompu) sera reprise.
          .select("source_id, fichiers_fit!inner(id)")
          .eq("source", "coros")
          .order("debut", { ascending: false })
          .limit(1000),
        base.from("echecs_coros").select("activite_id").gte("essais", MAX_ESSAIS),
      ]);
      verifier(seances.error, "Lecture des séances");
      verifier(echecs.error, "Lecture des échecs COROS");
      return new Set([
        ...(seances.data ?? []).map((s) => String(s.source_id)),
        ...(echecs.data ?? []).map((e) => String(e.activite_id)),
      ]);
    },

    async enregistrer(activite, fit, octets) {
      const sport = await base.from("sports").select("id").eq("code", fit.sport).single();
      verifier(sport.error, "Lecture du sport");

      const [annee, mois] = fit.debut.toISOString().split("-");
      const chemin = `${annee}/${mois}/${fit.sha256}.fit`;
      const stockage = await base.storage
        .from("fichiers-fit")
        .upload(chemin, octets, { contentType: "application/octet-stream", upsert: true });
      verifier(stockage.error, "Rangement du fichier FIT");

      const seance = await base
        .from("seances")
        .upsert(
          {
            debut: fit.debut.toISOString(),
            sport_id: sport.data?.id,
            titre: activite.nom,
            duree_s: fit.dureeS,
            distance_m: fit.distanceM,
            denivele_positif_m: fit.denivelePositifM,
            denivele_negatif_m: fit.deniveleNegatifM,
            fc_moyenne: fit.fcMoyenne,
            fc_max: fit.fcMax,
            calories_kcal: fit.caloriesKcal,
            source: "coros",
            source_id: activite.id,
          },
          { onConflict: "source,source_id" },
        )
        .select("id")
        .single();
      verifier(seance.error, "Ajout de la séance");

      const fichier = await base.from("fichiers_fit").insert({
        seance_id: seance.data?.id,
        chemin_stockage: chemin,
        taille_octets: octets.byteLength,
        sha256: fit.sha256,
        donnees: fit.details,
      });
      verifier(fichier.error, "Ajout du fichier FIT");
    },

    async noterEchec(id, message) {
      const ancien = await base
        .from("echecs_coros")
        .select("essais")
        .eq("activite_id", id)
        .maybeSingle();
      verifier(ancien.error, "Lecture des échecs COROS");
      const { error } = await base.from("echecs_coros").upsert({
        activite_id: id,
        essais: (ancien.data?.essais ?? 0) + 1,
        message: message.slice(0, 500),
        dernier_essai: new Date().toISOString(),
      });
      verifier(error, "Suivi des échecs COROS");
    },
  };
}

export function depotRelecture(): DepotRelecture {
  const base = supabaseServeur();
  return {
    async aRelire() {
      const depuis = new Date(Date.now() - JOURS_RELECTURE * 86_400_000).toISOString();
      const { data, error } = await base
        .from("fichiers_fit")
        .select("id, chemin_stockage, donnees, seances!inner(debut)")
        .gte("seances.debut", depuis)
        .order("id", { ascending: false }); // les plus récentes d'abord
      verifier(error, "Lecture des fichiers FIT");
      return (data ?? [])
        .filter((f) => f.donnees?.version !== VERSION_DETAILS)
        .map((f) => ({ id: f.id as number, chemin: f.chemin_stockage as string }));
    },
    async lireFichier(chemin) {
      const { data, error } = await base.storage.from("fichiers-fit").download(chemin);
      verifier(error, "Lecture d'un fichier FIT");
      return new Uint8Array(await data!.arrayBuffer());
    },
    async completer(id, details) {
      const { error } = await base.from("fichiers_fit").update({ donnees: details }).eq("id", id);
      verifier(error, "Mise à jour d'un fichier FIT");
    },
  };
}
