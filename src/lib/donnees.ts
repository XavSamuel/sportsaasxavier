import "server-only";
import { connection } from "next/server";
import { updateTag } from "next/cache";

/**
 * Étiquette de toutes les lectures de la base. Elles sont gardées en mémoire dans
 * le téléphone (« use cache: private »), jamais sur le serveur : voir
 * docs/decisions/0013-chargement-instantane.md.
 */
export const DONNEES = "donnees";

/**
 * À appeler dans toute action serveur qui écrit dans la base, avant de rediriger :
 * les écrans gardés en mémoire sont jetés, sinon ils montreraient l'ancienne version.
 */
export function donneesChangees(): void {
  updateTag(DONNEES);
}

/**
 * À appeler avant d'afficher un message de panne. Sans la vraie visite attendue
 * ici, une panne pendant le préchargement resterait affichée plusieurs minutes.
 */
export async function noterPanne(ecran: string, e: unknown): Promise<void> {
  await connection();
  console.error(`${ecran} :`, e);
}
