import "server-only";
import { reunirDoublons } from "@/domaines/entrainements/manuelles";
import {
  depotEnvoi,
  depotRelecture,
  depotSante,
  depotSeances,
  garderJetons,
  libererVerrou,
  lireEtat,
  prendreVerrou,
  rendreVerrou,
} from "./depot";
import { envoyerSeances, type BilanEnvoi } from "./envoi";
import { clientMcp } from "./mcp";
import { AutorisationRefusee, renouveler, type Jetons } from "./oauth";
import { synchroniserSante, type BilanSante } from "./sante";
import { BUDGET_MS, relireFichiers, synchroniserSeances, type BilanSynchro } from "./synchro";

const JOUR_MS = 86_400_000;
/** Les jetons durent environ 30 jours : on les renouvelle avant la fin. */
const MARGE_RENOUVELLEMENT_MS = 7 * JOUR_MS;
const INTERVALLE_AUTO_MS = 60 * 60_000;

export type ResultatSynchro =
  | ({ etat: "ok"; sante: BilanSante | null } & BilanSynchro)
  | { etat: "non_connecte" | "en_cours" | "recente" }
  | { etat: "erreur"; message: string };

/** `auto` : ne refait rien si la dernière synchro a moins d'une heure. */
export async function synchroniser({ auto }: { auto: boolean }): Promise<ResultatSynchro> {
  const etat = await lireEtat();
  if (!etat) return { etat: "non_connecte" };
  const age = Date.now() - Date.parse(etat.derniereSynchro ?? "1970-01-01");
  if (auto && age < INTERVALLE_AUTO_MS) return { etat: "recente" };

  let jetons: Jetons | null;
  try {
    jetons = await prendreVerrou();
  } catch (e) {
    return { etat: "erreur", message: e instanceof Error ? e.message : String(e) };
  }
  if (!jetons) return { etat: "en_cours" };
  let erreur: string | null = "Synchro interrompue.";
  const debut = Date.now();
  try {
    const { emetteur, acces } = await rafraichir(jetons);
    const client = clientMcp(emetteur, acces);
    // En même temps, pour tenir dans la minute que Vercel accorde. La santé peut
    // échouer sans bloquer les séances.
    const [seances, sante] = await Promise.allSettled([
      synchroniserSeances(client.appeler, depotSeances()),
      // Le bouton des réglages remonte plus loin et montre les réponses de COROS.
      synchroniserSante(client, depotSante(), { jours: auto ? 7 : 28, decouvrir: !auto }),
    ]);
    if (sante.status === "rejected") console.error("Synchro santé COROS :", sante.reason);
    if (seances.status === "rejected") throw seances.reason;
    // Une séance notée dans l'app et enregistrée par la montre n'en fait qu'une.
    await reunirDoublons().catch((e) => console.error("Doublons :", e));
    // Un calcul en retard ne doit pas faire passer la synchro pour ratée.
    await relireFichiers(depotRelecture(), debut + BUDGET_MS).catch((e) =>
      console.error("Relecture des fichiers :", e),
    );
    erreur = null;
    return {
      etat: "ok",
      ...seances.value,
      sante: sante.status === "fulfilled" ? sante.value : null,
    };
  } catch (e) {
    erreur = e instanceof Error ? e.message : String(e);
    console.error("Synchro COROS :", erreur);
    return { etat: "erreur", message: erreur };
  } finally {
    await rendreVerrou(erreur);
  }
}

export type ResultatEnvoi =
  | ({ etat: "ok" } & BilanEnvoi)
  | { etat: "non_connecte" | "en_cours" }
  | { etat: "erreur"; message: string };

/** L'ouverture de l'app lance souvent une synchro : on lui laisse le temps de finir. */
const ATTENTES = 8;
const ATTENTE_MS = 2500;

/** Met des séances prévues au calendrier COROS. Demandé par Xavier, jamais automatique. */
export async function envoyerALaMontre(
  ids: string[],
  aujourdhui: string,
  forcer: boolean,
): Promise<ResultatEnvoi> {
  if (!(await lireEtat())) return { etat: "non_connecte" };
  try {
    let jetons = await prendreVerrou();
    for (let i = 0; !jetons && i < ATTENTES; i++) {
      await new Promise((suite) => setTimeout(suite, ATTENTE_MS));
      jetons = await prendreVerrou();
    }
    if (!jetons) return { etat: "en_cours" };
    try {
      const { emetteur, acces } = await rafraichir(jetons);
      const { appeler } = clientMcp(emetteur, acces);
      return { etat: "ok", ...(await envoyerSeances(appeler, depotEnvoi(), ids, aujourdhui, forcer)) };
    } finally {
      await libererVerrou();
    }
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e);
    console.error("Envoi à la montre :", message);
    return { etat: "erreur", message };
  }
}

async function rafraichir(jetons: Jetons): Promise<Jetons> {
  const reste = jetons.expireLe.getTime() - Date.now();
  if (reste > MARGE_RENOUVELLEMENT_MS) return jetons;
  try {
    const nouveaux = await renouveler(jetons);
    await garderJetons(nouveaux);
    return nouveaux;
  } catch (e) {
    // Refusé en avance, mais l'ancien jeton marche encore : on continue.
    if (e instanceof AutorisationRefusee && reste > 60_000) return jetons;
    throw e;
  }
}
