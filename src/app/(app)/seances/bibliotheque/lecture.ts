import "server-only";
import type { SeanceModele } from "@/domaines/plans/modele";
import { lireModeles } from "@/domaines/plans/modeles";
import { noterPanne } from "@/lib/donnees";

/** Pour les écrans où la bibliothèque est un plus : null si elle ne répond pas ou n'existe pas encore. */
export async function modelesOuRien(): Promise<SeanceModele[] | null> {
  try {
    return await lireModeles();
  } catch (e) {
    await noterPanne("Bibliothèque", e);
    return null;
  }
}
