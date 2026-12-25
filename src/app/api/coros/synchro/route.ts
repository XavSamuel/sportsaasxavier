import type { NextRequest } from "next/server";
import { synchroniser } from "@/integrations/coros/connexion";
import { egalSur } from "@/lib/acces/jeton";
import { NOM_COOKIE_SESSION, sessionValide } from "@/lib/acces/session";

// Hors du proxy (la tâche planifiée n'a pas de session) : chaque méthode
// vérifie l'accès elle-même.

export const maxDuration = 60;

const refus = () => Response.json({ erreur: "Non autorisé" }, { status: 401 });

/** Tâche planifiée Vercel, une fois par jour (voir vercel.json). */
export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const recu = request.headers.get("authorization") ?? "";
  if (!secret || !egalSur(recu, `Bearer ${secret}`)) return refus();
  const resultat = await synchroniser({ auto: true });
  return Response.json(resultat, { status: resultat.etat === "erreur" ? 502 : 200 });
}

/** Depuis l'app : à l'ouverture (`?auto`) ou avec le bouton des réglages. */
export async function POST(request: NextRequest) {
  if (!(await sessionValide(request.cookies.get(NOM_COOKIE_SESSION)?.value))) return refus();
  return Response.json(
    await synchroniser({ auto: request.nextUrl.searchParams.has("auto") }),
  );
}
