import type { NextRequest } from "next/server";
import { creerConnexion } from "@/integrations/coros/depot";
import { echangerCode, emetteurValide } from "@/integrations/coros/oauth";
import { egalSur, lireJeton } from "@/lib/acces/jeton";
import { NOM_COOKIE_DEMANDE, adresseRetour, versReglages } from "../_commun";

/** COROS renvoie ici après l'accord (ou le refus) de l'utilisateur. */
export async function GET(request: NextRequest) {
  const resultat = await terminer(request);
  const reponse = versReglages(request, resultat);
  reponse.cookies.set(NOM_COOKIE_DEMANDE, "", { path: "/api/coros", maxAge: 0 });
  return reponse;
}

async function terminer(request: NextRequest): Promise<"ok" | "refus" | "erreur"> {
  const demande = await lireJeton(request.cookies.get(NOM_COOKIE_DEMANDE)?.value);
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  if (
    demande?.type !== "coros" ||
    !emetteurValide(demande.emetteur) ||
    !egalSur(String(demande.etat), searchParams.get("state") ?? "")
  ) {
    return "erreur";
  }
  if (!code) return searchParams.get("error") === "access_denied" ? "refus" : "erreur";
  try {
    await creerConnexion(
      await echangerCode({
        emetteur: demande.emetteur,
        clientId: String(demande.clientId),
        verificateur: String(demande.verificateur),
        retour: adresseRetour(request),
        code,
      }),
    );
    return "ok";
  } catch (e) {
    console.error("Retour de COROS :", e);
    return "erreur";
  }
}
