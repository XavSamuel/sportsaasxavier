"use server";

import { cookies } from "next/headers";
import { refresh } from "next/cache";
import { supprimerConnexion } from "@/integrations/coros/depot";
import { NOM_COOKIE_SESSION, sessionValide } from "@/lib/acces/session";

/** Oublie les jetons COROS. Les séances déjà importées restent. */
export async function debrancherCoros(): Promise<void> {
  if (!(await sessionValide((await cookies()).get(NOM_COOKIE_SESSION)?.value))) {
    throw new Error("Non autorisé");
  }
  await supprimerConnexion();
  refresh();
}
