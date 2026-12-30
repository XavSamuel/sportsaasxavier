"use server";

import { refresh, updateTag } from "next/cache";
import { cookies } from "next/headers";
import { depotEnvoi } from "@/integrations/coros/depot";
import { envoyerALaMontre, type ResultatEnvoi } from "@/integrations/coros/connexion";
import { NOM_COOKIE_SESSION, sessionValide } from "@/lib/acces/session";
import { dateDuJour } from "@/lib/dates";

/** Xavier a vu dans l'app COROS que ces séances y sont. */
async function confirmer(ids: string[]): Promise<ResultatEnvoi> {
  try {
    const depot = depotEnvoi();
    for (const { prevue, envoi } of await depot.lire(ids)) {
      if (envoi) await depot.noter(prevue.id, { ...envoi, confirme: true });
    }
    return { etat: "ok", envoyees: 0, aEnlever: [], problemes: [] };
  } catch (e) {
    console.error("Confirmation d'un envoi :", e);
    return { etat: "erreur", message: "Le changement n’a pas été enregistré. Réessaie." };
  }
}

/** Le bouton touché donne `geste` : envoyer, renvoyer ou confirmer. */
export async function envoyerSemaine(_: ResultatEnvoi | null, champs: FormData): Promise<ResultatEnvoi> {
  if (!(await sessionValide((await cookies()).get(NOM_COOKIE_SESSION)?.value))) {
    return { etat: "erreur", message: "Ta session est finie. Reconnecte-toi." };
  }
  const ids = champs.getAll("seance").filter((v) => typeof v === "string").slice(0, 30);
  const geste = champs.get("geste");
  const resultat =
    geste === "confirmer"
      ? await confirmer(ids)
      : await envoyerALaMontre(ids, dateDuJour(new Date()), geste === "renvoyer");
  // Étiquette des lectures gardées en mémoire (décision 0013, chargement instantané).
  updateTag("donnees");
  refresh();
  return resultat;
}
