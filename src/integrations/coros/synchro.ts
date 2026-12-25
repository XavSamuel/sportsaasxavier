/**
 * Synchro des séances : liste les activités COROS récentes, puis importe le
 * fichier FIT de celles que l'app n'a pas encore. Le stockage est passé en
 * paramètre (voir depot.ts) pour pouvoir tester sans base.
 */
import { lireFit, type ActiviteFit } from "@/integrations/fit/lire";
import { ajouterJours, dateDuJour } from "@/lib/dates";
import { ErreurOutil, type AppelerOutil } from "./mcp";
import { lireActivites, lireAdresseFichier, type ActiviteCoros } from "./reponses";

const JOURS_HISTORIQUE = 90;
const MAX_ACTIVITES = 200;
/** COROS permet 50 fichiers par 24 h : on étale le rattrapage de l'historique. */
const MAX_IMPORTS = 15;
/** Au-delà, on s'arrête : la suite viendra à la prochaine synchro. */
export const BUDGET_MS = 40_000;
const DELAI_FICHIER_MS = 20_000;
const TOUS_LES_SPORTS = 65535;

export type DepotSeances = {
  /** Activités à ne pas télécharger : déjà importées, ou trop d'échecs. */
  idsAIgnorer(): Promise<Set<string>>;
  enregistrer(activite: ActiviteCoros, fit: ActiviteFit, octets: Uint8Array): Promise<void>;
  noterEchec(id: string, message: string): Promise<void>;
};

/** Fichiers déjà importés, à relire pour y ajouter un nouveau calcul. */
export type DepotRelecture = {
  aRelire(): Promise<{ id: number; chemin: string }[]>;
  lireFichier(chemin: string): Promise<Uint8Array>;
  completer(id: number, details: ActiviteFit["details"]): Promise<void>;
};

export type BilanSynchro = { ajoutees: number; restantes: number; echecs: number };

export async function synchroniserSeances(
  appeler: AppelerOutil,
  depot: DepotSeances,
  maintenant = () => Date.now(),
): Promise<BilanSynchro> {
  const debut = maintenant();
  const aujourdhui = dateDuJour(new Date(debut));
  const liste = await appeler("querySportRecords", {
    startDate: ajouterJours(aujourdhui, -JOURS_HISTORIQUE).replaceAll("-", ""),
    endDate: "", // aujourd'hui, dans le fuseau du compte COROS
    sportTypeCodes: [TOUS_LES_SPORTS],
    minDistanceKm: 0,
    maxDistanceKm: 0,
    minDurationMinutes: 0,
    maxDurationMinutes: 0,
    maxAveragePace: "",
    locationKeyword: "",
    limit: MAX_ACTIVITES,
  });

  const ignorees = await depot.idsAIgnorer();
  const nouvelles = lireActivites(liste).filter((a) => !ignorees.has(a.id));
  const bilan: BilanSynchro = { ajoutees: 0, restantes: nouvelles.length, echecs: 0 };

  for (const activite of nouvelles.slice(0, MAX_IMPORTS)) {
    if (maintenant() - debut > BUDGET_MS) break;
    // Un refus peut venir du quota : ce n'est pas la faute de l'activité.
    // On arrête là sans compter d'échec contre elle.
    let adresse: string | null;
    try {
      const reponse = await appeler("queryActivityFitFileDownloadUrls", {
        labelId: activite.id,
        sportType: activite.codeSport,
      });
      adresse = lireAdresseFichier(reponse);
      if (!adresse && parleDeQuota(reponse)) break;
    } catch (e) {
      if (!(e instanceof ErreurOutil)) throw e;
      if (parleDeQuota(e.message)) break;
      await depot.noterEchec(activite.id, e.message);
      bilan.echecs++;
      bilan.restantes--;
      continue;
    }

    try {
      if (!adresse) throw new Error("Pas de fichier FIT pour cette activité.");
      const octets = await telecharger(adresse);
      await depot.enregistrer(activite, lireFit(octets), octets);
      bilan.ajoutees++;
    } catch (e) {
      // Si c'est la base qui est en panne, noterEchec échoue aussi et tout s'arrête.
      await depot.noterEchec(activite.id, e instanceof Error ? e.message : String(e));
      bilan.echecs++;
    }
    bilan.restantes--;
  }
  return bilan;
}

/**
 * Relit les fichiers gardés dans l'app, sans rien redemander à COROS. S'arrête à
 * `fin` : la suite viendra à la prochaine synchro.
 */
export async function relireFichiers(
  depot: DepotRelecture,
  fin: number,
  maintenant = () => Date.now(),
): Promise<void> {
  for (const { id, chemin } of await depot.aRelire()) {
    if (maintenant() > fin) return;
    try {
      await depot.completer(id, lireFit(await depot.lireFichier(chemin)).details);
    } catch (e) {
      console.error(`Relecture du fichier ${id} :`, e);
    }
  }
}

const parleDeQuota = (texte: string) =>
  /quota|rate.?limit|too many|(?:daily|request|download) limit|limit (?:has been |was )?(?:reached|exceeded)/i.test(texte);

async function telecharger(adresse: string): Promise<Uint8Array> {
  const reponse = await fetch(adresse, { signal: AbortSignal.timeout(DELAI_FICHIER_MS) });
  if (!reponse.ok) throw new Error(`Téléchargement du FIT refusé (${reponse.status}).`);
  return new Uint8Array(await reponse.arrayBuffer());
}
