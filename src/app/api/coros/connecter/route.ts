import { NextResponse, type NextRequest } from "next/server";
import {
  adresseAutorisation,
  chaineAleatoire,
  enregistrerApp,
  trouverEmetteur,
} from "@/integrations/coros/oauth";
import { creerJeton } from "@/lib/acces/jeton";
import {
  DUREE_DEMANDE_SECONDES,
  NOM_COOKIE_DEMANDE,
  adresseRetour,
  versReglages,
} from "../_commun";

/** Envoie l'utilisateur chez COROS pour donner son accord. */
export async function POST(request: NextRequest) {
  const retour = adresseRetour(request);
  try {
    const emetteur = await trouverEmetteur();
    const clientId = await enregistrerApp(emetteur, retour);
    const etat = chaineAleatoire();
    const verificateur = chaineAleatoire();
    const reponse = NextResponse.redirect(
      await adresseAutorisation({ emetteur, clientId, retour, etat, verificateur }),
      303,
    );
    reponse.cookies.set(
      NOM_COOKIE_DEMANDE,
      await creerJeton(
        { type: "coros", emetteur, clientId, etat, verificateur },
        DUREE_DEMANDE_SECONDES,
      ),
      {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
        path: "/api/coros",
        maxAge: DUREE_DEMANDE_SECONDES,
      },
    );
    return reponse;
  } catch (e) {
    console.error("Connexion COROS :", e);
    return versReglages(request, "erreur");
  }
}
