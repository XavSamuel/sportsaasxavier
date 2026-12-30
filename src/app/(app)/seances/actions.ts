"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { validerIntervalles } from "@/domaines/entrainements/intervalles";
import { ajouterManuelle, idFinal, supprimerManuelle } from "@/domaines/entrainements/manuelles";
import { validerMuscu } from "@/domaines/entrainements/muscu";
import { ajouterMuscu, modifierSeries } from "@/domaines/entrainements/series";
import { NOM_COOKIE_SESSION, sessionValide } from "@/lib/acces/session";
import { donneesChangees } from "@/lib/donnees";

/** `seance` : l'adresse de la séance enregistrée. */
export type Resultat = { seance: string } | { erreur: string };

const SESSION_FINIE = "Ta session est finie. Reconnecte-toi, ta séance est gardée ici.";
const ILLISIBLE = "Cette séance contient une valeur impossible. Vérifie tes chiffres.";
const PANNE = "La séance n’a pas pu être enregistrée. Elle est gardée ici, réessaie.";

async function connecte() {
  return sessionValide((await cookies()).get(NOM_COOKIE_SESSION)?.value);
}

async function essayer(enregistrer: () => Promise<string>): Promise<Resultat> {
  try {
    const seance = await enregistrer();
    donneesChangees();
    return { seance };
  } catch (e) {
    console.error("Séance :", e);
    return { erreur: PANNE };
  }
}

/** Enregistre une séance de muscu, ou les séries de la séance `id` si elle existe déjà. */
export async function enregistrerMuscu(brut: unknown, id: string | null): Promise<Resultat> {
  if (!(await connecte())) return { erreur: SESSION_FINIE };
  const saisie = validerMuscu(brut, new Date());
  if (!saisie) return { erreur: ILLISIBLE };
  return essayer(async () => {
    if (id === null) return ajouterMuscu(saisie);
    await modifierSeries(String(id), saisie);
    return String(id);
  });
}

export async function enregistrerIntervalles(brut: unknown): Promise<Resultat> {
  if (!(await connecte())) return { erreur: SESSION_FINIE };
  const saisie = validerIntervalles(brut, new Date());
  if (!saisie) return { erreur: ILLISIBLE };
  return essayer(async () => idFinal(await ajouterManuelle({ ...saisie, notes: saisie.resume })));
}

export async function supprimerSeance(_: { erreur?: string }, champs: FormData): Promise<{ erreur?: string }> {
  if (!(await connecte())) return { erreur: "Ta session est finie. Reconnecte-toi." };
  try {
    await supprimerManuelle(String(champs.get("seance") ?? ""));
  } catch (e) {
    console.error("Séance :", e);
    return { erreur: "La séance n’a pas pu être supprimée. Réessaie." };
  }
  donneesChangees();
  redirect("/seances");
}
