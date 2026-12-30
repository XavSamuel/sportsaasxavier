import { unstable_rethrow } from "next/navigation";

export const SANS_RESEAU = "Pas de réseau. Rien n’est perdu : réessaie dans un instant.";

/**
 * Attend une action serveur. Si le réseau coupe, rend `secours` au lieu de
 * remplacer tout l'écran par la page de panne, ce qui viderait le formulaire.
 */
export async function siPanne<T>(action: Promise<T>, secours: T): Promise<T> {
  try {
    return await action;
  } catch (e) {
    unstable_rethrow(e); // une redirection après un envoi réussi passe aussi par ici
    console.error("Envoi :", e);
    return secours;
  }
}

/** Même protection, pour une action donnée à `useActionState`. */
export const protegerEnvoi =
  <E extends { erreur?: string }>(action: (etat: E, champs: FormData) => Promise<E>) =>
  (etat: E, champs: FormData): Promise<E> =>
    siPanne(action(etat, champs), { erreur: SANS_RESEAU } as E);
