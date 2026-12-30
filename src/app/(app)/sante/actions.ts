"use server";

import { cookies } from "next/headers";
import { noterPoids } from "@/domaines/sante/mesures";
import { lirePoids } from "@/domaines/sante/serie";
import { NOM_COOKIE_SESSION, sessionValide } from "@/lib/acces/session";
import { dateDuJour } from "@/lib/dates";
import { donneesChangees } from "@/lib/donnees";

export type EtatPoids = { message?: string; erreur?: string };

/** Enregistre le poids du jour ; une deuxième pesée remplace la première. */
export async function enregistrerPoids(_: EtatPoids, champs: FormData): Promise<EtatPoids> {
  if (!(await sessionValide((await cookies()).get(NOM_COOKIE_SESSION)?.value))) {
    return { erreur: "Ta session est finie. Reconnecte-toi." };
  }
  const poids = lirePoids(champs.get("poids"));
  if (poids === null) return { erreur: "Entre un poids entre 30 et 250 kg." };
  try {
    await noterPoids(dateDuJour(new Date()), poids);
  } catch (e) {
    console.error("Poids :", e);
    return { erreur: "Le poids n’a pas pu être enregistré. Réessaie." };
  }
  donneesChangees();
  return { message: "Poids enregistré." };
}
