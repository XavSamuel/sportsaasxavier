"use server";

import { refresh } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { versModele } from "@/domaines/plans/modele";
import { enregistrerModele } from "@/domaines/plans/modeles";
import type { ErreursPrevue } from "@/domaines/plans/prevue";
import { programmeDe } from "@/domaines/plans/programme";
import { cocherPrevue, deplacerPrevue, enleverPrevue, enregistrerPrevue } from "@/domaines/plans/prevues";
import { lireEnvoi } from "@/integrations/coros/seance-coros";
import { NOM_COOKIE_SESSION, sessionValide } from "@/lib/acces/session";
import { dateDuJour, dateValide, lundiDe } from "@/lib/dates";
import { donneesChangees } from "@/lib/donnees";
import { lire, lireSeance } from "./saisie";

export type EtatPrevue = { erreurs?: ErreursPrevue; erreur?: string };

const SESSION_FINIE = "Ta session est finie. Reconnecte-toi.";

async function connecte() {
  return sessionValide((await cookies()).get(NOM_COOKIE_SESSION)?.value);
}

const versSemaine = (date: string) =>
  redirect(dateValide(date) ? `/plan?semaine=${lundiDe(date)}` : "/plan");

/** Ajoute la séance, ou modifie celle dont le champ `seance` est rempli. */
export async function enregistrerSeance(_: EtatPrevue, champs: FormData): Promise<EtatPrevue> {
  if (!(await connecte())) return { erreur: SESSION_FINIE };
  const resultat = lireSeance(champs);
  if ("erreurs" in resultat) return { erreurs: resultat.erreurs };
  const aujourdhui = dateDuJour(new Date());
  if (lire(champs, "garder") === "oui") {
    // D'abord la bibliothèque : elle refuse les doubles, donc réessayer est sans risque.
    try {
      await enregistrerModele(versModele(resultat.contenu), null);
    } catch (e) {
      console.error("Bibliothèque :", e);
      return { erreur: "La séance n’a pas pu être gardée dans ta bibliothèque. Réessaie." };
    }
  }
  let id: string;
  try {
    id = await enregistrerPrevue(resultat.contenu, lire(champs, "seance") || null, aujourdhui);
  } catch (e) {
    console.error("Séance prévue :", e);
    return { erreur: "La séance n’a pas pu être enregistrée. Réessaie." };
  }
  donneesChangees();
  // Bâtie pour aujourd'hui : elle s'ouvre, prête à partir. Sinon, on continue sa semaine.
  if (resultat.contenu.date === aujourdhui && programmeDe(resultat.contenu)) redirect(`/plan/seance/${id}`);
  return versSemaine(resultat.contenu.date);
}

export async function enleverSeance(_: EtatPrevue, champs: FormData): Promise<EtatPrevue> {
  if (!(await connecte())) return { erreur: SESSION_FINIE };
  try {
    await enleverPrevue(lire(champs, "seance"));
  } catch (e) {
    console.error("Séance prévue :", e);
    return { erreur: "La séance n’a pas pu être enlevée. Réessaie." };
  }
  donneesChangees();
  return versSemaine(lire(champs, "date"));
}

export async function cocherSeance(_: EtatPrevue, champs: FormData): Promise<EtatPrevue> {
  if (!(await connecte())) return { erreur: SESSION_FINIE };
  try {
    await cocherPrevue(lire(champs, "seance"), lire(champs, "faite") === "oui");
  } catch (e) {
    console.error("Séance prévue :", e);
    return { erreur: "Le changement n’a pas été enregistré. Réessaie." };
  }
  donneesChangees();
  return versSemaine(lire(champs, "date"));
}

/** `surMontre` : le jour où la montre garde encore l'ancienne copie. */
export type ResultatDeplacement = { erreur?: string; surMontre?: string };

/** Séance glissée vers un autre jour, dans la vue semaine. */
export async function deplacerSeance(id: string, date: string): Promise<ResultatDeplacement> {
  if (!(await connecte())) return { erreur: SESSION_FINIE };
  if (typeof id !== "string" || typeof date !== "string" || !dateValide(date)) {
    return { erreur: "Ce jour n’est pas valide." };
  }
  let envoi: ReturnType<typeof lireEnvoi>;
  try {
    envoi = lireEnvoi(await deplacerPrevue(id, date));
  } catch (e) {
    console.error("Séance prévue :", e);
    return { erreur: "La séance n’a pas pu être déplacée. Réessaie." };
  }
  donneesChangees();
  refresh(); // la carte « Sur ta montre » n'est jamais gardée en mémoire
  return envoi?.confirme && envoi.date !== date ? { surMontre: envoi.date } : {};
}
