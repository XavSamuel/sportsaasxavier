"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { avecProgramme } from "@/app/(app)/plan/seance/depart";
import { historiqueOuRien } from "@/app/(app)/plan/seance/historique";
import { lire, lireSeance } from "@/app/(app)/plan/seance/saisie";
import { versModele } from "@/domaines/plans/modele";
import { enleverModele, enregistrerModele, lireModele } from "@/domaines/plans/modeles";
import type { ErreursPrevue } from "@/domaines/plans/prevue";
import { enregistrerPrevue, lirePrevue } from "@/domaines/plans/prevues";
import { programmeDe } from "@/domaines/plans/programme";
import { NOM_COOKIE_SESSION, sessionValide } from "@/lib/acces/session";
import { dateDuJour, dateValide, lundiDe } from "@/lib/dates";
import { donneesChangees } from "@/lib/donnees";

export type EtatBibliotheque = { erreurs?: ErreursPrevue; erreur?: string };

const SESSION_FINIE = "Ta session est finie. Reconnecte-toi.";

async function connecte() {
  return sessionValide((await cookies()).get(NOM_COOKIE_SESSION)?.value);
}

/** Ajoute la séance à la bibliothèque, ou modifie celle dont le champ `seance` est rempli. */
export async function enregistrerDansBibliotheque(_: EtatBibliotheque, champs: FormData): Promise<EtatBibliotheque> {
  if (!(await connecte())) return { erreur: SESSION_FINIE };
  // Pas de jour ici : celui d'aujourd'hui sert seulement au contrôle.
  const resultat = lireSeance(champs, dateDuJour(new Date()));
  if ("erreurs" in resultat) return { erreurs: resultat.erreurs };
  let id: string;
  try {
    id = await enregistrerModele(versModele(resultat.contenu), lire(champs, "seance") || null);
  } catch (e) {
    console.error("Bibliothèque :", e);
    return { erreur: "La séance n’a pas pu être enregistrée. Réessaie." };
  }
  donneesChangees();
  redirect(`/seances/bibliotheque/${id}`);
}

/** Garde une séance du calendrier. L'écran se met à jour sans changer de page. */
export async function garderSeance(_: EtatBibliotheque, champs: FormData): Promise<EtatBibliotheque> {
  if (!(await connecte())) return { erreur: SESSION_FINIE };
  try {
    const [prevue, historique] = await Promise.all([lirePrevue(lire(champs, "seance")), historiqueOuRien()]);
    if (!prevue) return { erreur: "Cette séance n’existe plus." };
    await enregistrerModele(versModele(avecProgramme(prevue, historique)), null);
  } catch (e) {
    console.error("Bibliothèque :", e);
    return { erreur: "La séance n’a pas pu être gardée. Réessaie." };
  }
  donneesChangees();
  return {};
}

/** Met une séance de la bibliothèque au calendrier, le jour touché. */
export async function planifierModele(_: EtatBibliotheque, champs: FormData): Promise<EtatBibliotheque> {
  if (!(await connecte())) return { erreur: SESSION_FINIE };
  const date = lire(champs, "date");
  if (!dateValide(date)) return { erreur: "Choisis un jour." };
  const aujourdhui = dateDuJour(new Date());
  let ouvrir = `/plan?semaine=${lundiDe(date)}`;
  try {
    const modele = await lireModele(lire(champs, "seance"));
    if (!modele) return { erreur: "Cette séance n’est plus dans ta bibliothèque." };
    const id = await enregistrerPrevue({ ...versModele(modele), date }, null, aujourdhui);
    // Prévue pour aujourd'hui et bâtie : elle s'ouvre, prête à partir.
    if (date === aujourdhui && programmeDe(modele)) ouvrir = `/plan/seance/${id}`;
  } catch (e) {
    console.error("Bibliothèque :", e);
    return { erreur: "La séance n’a pas pu être ajoutée. Réessaie." };
  }
  donneesChangees();
  redirect(ouvrir);
}

export async function enleverDeBibliotheque(_: EtatBibliotheque, champs: FormData): Promise<EtatBibliotheque> {
  if (!(await connecte())) return { erreur: SESSION_FINIE };
  try {
    await enleverModele(lire(champs, "seance"));
  } catch (e) {
    console.error("Bibliothèque :", e);
    return { erreur: "La séance n’a pas pu être enlevée. Réessaie." };
  }
  donneesChangees();
  redirect("/seances/bibliotheque");
}
