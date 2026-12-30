"use server";

import { cookies } from "next/headers";
import { enleverArret, noterArret, noterRessenti } from "@/domaines/sante/journal";
import { estRessenti } from "@/domaines/sante/ressenti";
import { NOM_COOKIE_SESSION, sessionValide } from "@/lib/acces/session";
import { dateDuJour, dateValide } from "@/lib/dates";
import { donneesChangees } from "@/lib/donnees";

export type Reponse = { erreur?: string };

async function noter(quoi: string, ecrire: () => Promise<void>): Promise<Reponse> {
  if (!(await sessionValide((await cookies()).get(NOM_COOKIE_SESSION)?.value))) {
    return { erreur: "Ta session est finie. Reconnecte-toi." };
  }
  try {
    await ecrire();
  } catch (e) {
    console.error(`${quoi} :`, e);
    return { erreur: "Ta réponse n’a pas pu être enregistrée. Réessaie." };
  }
  donneesChangees();
  return {};
}

export async function enregistrerRessenti(ressenti: string): Promise<Reponse> {
  if (!estRessenti(ressenti)) return { erreur: "Choisis une des quatre réponses." };
  return noter("Ressenti", () => noterRessenti(dateDuJour(new Date()), ressenti));
}

/** « Oui, c'était voulu » : le coach se tait jusqu'à la prochaine séance. */
export async function declarerPause(): Promise<Reponse> {
  return noter("Pause", () => noterArret(dateDuJour(new Date())));
}

export async function annulerPause(declaree: string): Promise<Reponse> {
  if (!dateValide(declaree)) return { erreur: "Cette pause n’existe plus." };
  return noter("Pause", () => enleverArret(declaree));
}
