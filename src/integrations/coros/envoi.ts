/** Envoi des séances prévues au calendrier COROS, qui les donne à la montre. */
import type { SeancePrevue } from "@/domaines/plans/prevue";
import { ErreurOutil, type AppelerOutil } from "./mcp";
import { AutorisationRefusee } from "./oauth";
import { decoder } from "./reponses";
import { aEnvoyer, empreinte, etatEnvoi, versCoros, type Envoi } from "./seance-coros";

export type AEnvoyer = { prevue: SeancePrevue; envoi: Envoi | null };

export type DepotEnvoi = {
  /** Séances encore prévues parmi ces identifiants, lues à l'instant dans la base. */
  lire(ids: string[]): Promise<AEnvoyer[]>;
  noter(id: string, envoi: Envoi | null): Promise<void>;
};

export type BilanEnvoi = {
  envoyees: number;
  /** Séances déplacées : l'ancienne copie reste chez COROS, à ce jour-là. */
  aEnlever: { titre: string; date: string }[];
  problemes: { titre: string; message: string }[];
};

/** Numéro de la séance dans la réponse, en JSON ou en texte. */
export function lireNumero(brut: string): string {
  return /\bid[\s_-]?in[\s_-]?plan\W{1,6}(\d+)/i.exec(decoder(brut))?.[1] ?? "";
}

/** `forcer` : renvoie aussi les séances que COROS n'avait pas confirmées. */
export async function envoyerSeances(
  appeler: AppelerOutil,
  depot: DepotEnvoi,
  ids: string[],
  aujourdhui: string,
  forcer = false,
): Promise<BilanEnvoi> {
  const bilan: BilanEnvoi = { envoyees: 0, aEnlever: [], problemes: [] };
  for (const { prevue, envoi } of await depot.lire(ids)) {
    const seance = versCoros(prevue);
    const etat = etatEnvoi(prevue, envoi, aujourdhui);
    if (!seance || !(aEnvoyer(etat) || (forcer && etat === "a_verifier"))) continue;

    const { date, titre } = prevue;
    const jour = date.replaceAll("-", "");
    const maj = etat === "changee" ? envoi!.numero : "";
    const nouveau: Envoi = { date, numero: maj, empreinte: empreinte(seance), confirme: false };
    // Noté avant l'appel : si tout s'arrête ici, on saura que COROS l'a peut-être.
    await depot.noter(prevue.id, nouveau);
    try {
      const reponse = maj
        ? await appeler("updateScheduledWorkout", { date: jour, idInPlan: maj, course: seance })
        : await appeler("createScheduledWorkout", { date: jour, course: seance });
      await depot.noter(prevue.id, { ...nouveau, numero: maj || lireNumero(reponse), confirme: true });
      bilan.envoyees++;
      if (etat === "deplacee") bilan.aEnlever.push({ titre, date: envoi!.date });
    } catch (e) {
      const refus = e instanceof ErreurOutil || e instanceof AutorisationRefusee;
      // Un refus est clair : rien n'a changé chez COROS.
      if (refus) await depot.noter(prevue.id, envoi);
      if (e instanceof AutorisationRefusee) throw e;
      console.error("Envoi à la montre :", e);
      bilan.problemes.push({
        titre,
        message: refus
          ? `COROS a refusé : ${decoder((e as Error).message).slice(0, 200)}`
          : "COROS n’a pas confirmé. Regarde dans l’app COROS si la séance y est.",
      });
    }
  }
  return bilan;
}
