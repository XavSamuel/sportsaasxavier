import { NextResponse, type NextRequest } from "next/server";

/** Preuve que le retour de COROS répond bien à une demande de cette session. */
export const NOM_COOKIE_DEMANDE = "coros";
export const DUREE_DEMANDE_SECONDES = 15 * 60;

/** Adresse publique de l'app : derrière Vercel, celle de la requête est interne. */
export function origineDe(request: NextRequest): string {
  const hote = request.headers.get("x-forwarded-host") ?? request.headers.get("host");
  if (!hote) return request.nextUrl.origin;
  const protocole =
    request.headers.get("x-forwarded-proto") ??
    (hote.startsWith("localhost") ? "http" : "https");
  return `${protocole}://${hote}`;
}

export const adresseRetour = (request: NextRequest) => `${origineDe(request)}/api/coros/retour`;

export function versReglages(request: NextRequest, resultat: "ok" | "refus" | "erreur") {
  return NextResponse.redirect(`${origineDe(request)}/reglages?coros=${resultat}`, 303);
}
