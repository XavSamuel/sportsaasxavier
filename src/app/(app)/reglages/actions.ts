"use server";

import { cookies } from "next/headers";
import { supprimerConnexion } from "@/integrations/coros/depot";
import { NOM_COOKIE_SESSION, sessionValide } from "@/lib/acces/session";
import { donneesChangees } from "@/lib/donnees";

/** Oublie les jetons COROS. Les séances déjà importées restent. */
export async function debrancherCoros(): Promise<void> {
  if (!(await sessionValide((await cookies()).get(NOM_COOKIE_SESSION)?.value))) {
    throw new Error("Non autorisé");
  }
  await supprimerConnexion();
  donneesChangees();
}
