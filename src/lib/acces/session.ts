/**
 * Session d'accès à l'app.
 *
 * Un seul utilisateur, pas de comptes : on entre avec le code d'accès
 * (APP_ACCESS_CODE) ou avec Face ID / Touch ID (clé d'accès enregistrée).
 * La session est un cookie signé valable 180 jours.
 */
import { creerJeton, egalSur, lireJeton } from "./jeton";

export const NOM_COOKIE_SESSION = "acces";
export const DUREE_SESSION_SECONDES = 60 * 60 * 24 * 180; // 180 jours

export function creerJetonSession(): Promise<string> {
  return creerJeton({ type: "session" }, DUREE_SESSION_SECONDES);
}

export async function sessionValide(jeton: string | undefined): Promise<boolean> {
  const contenu = await lireJeton(jeton);
  return contenu?.type === "session";
}

/** Vérifie le code d'accès saisi contre APP_ACCESS_CODE. */
export function codeCorrect(saisi: string): boolean {
  const attendu = process.env.APP_ACCESS_CODE;
  if (!attendu) {
    throw new Error("APP_ACCESS_CODE manquant. Voir le README.");
  }
  return egalSur(saisi.trim(), attendu);
}

export const OPTIONS_COOKIE_SESSION = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
  maxAge: DUREE_SESSION_SECONDES,
};
