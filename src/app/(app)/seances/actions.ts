"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { validerIntervalles } from "@/domaines/entrainements/intervalles";
import { ajouterManuelle, idFinal, supprimerManuelle } from "@/domaines/entrainements/manuelles";
import { validerMuscu } from "@/domaines/entrainements/muscu";
import { ajouterMuscu, modifierSeries } from "@/domaines/entrainements/series";
import { rapprocherPrevue } from "@/domaines/plans/prevues";
import { NOM_COOKIE_SESSION, sessionValide } from "@/lib/acces/session";
import { dateDuJour } from "@/lib/dates";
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

/** Relie la séance faite à celle du calendrier. Un raté ici ne perd pas la séance. */
async function relier({ prevue, debut }: { prevue?: string | null; debut: string }): Promise<void> {
  if (!prevue) return;
  await rapprocherPrevue(prevue, dateDuJour(new Date(debut))).catch((e) => console.error("Calendrier :", e));
}

/** Enregistre une séance de muscu, ou les séries de la séance `id` si elle existe déjà. */
export async function enregistrerMuscu(brut: unknown, id: string | null): Promise<Resultat> {
  if (!(await connecte())) return { erreur: SESSION_FINIE };
  const saisie = validerMuscu(brut, new Date());
  if (!saisie) return { erreur: ILLISIBLE };
  return essayer(async () => {
    if (id === null) {
      const seance = await ajouterMuscu(saisie);
      await relier(saisie);
      return seance;
    }
    await modifierSeries(String(id), saisie);
    return String(id);
  });
}

export async function enregistrerIntervalles(brut: unknown): Promise<Resultat> {
  if (!(await connecte())) return { erreur: SESSION_FINIE };
  const saisie = validerIntervalles(brut, new Date());
  if (!saisie) return { erreur: ILLISIBLE };
  return essayer(async () => {
    const seance = await idFinal(await ajouterManuelle({ ...saisie, notes: saisie.resume }));
    await relier(saisie);
    return seance;
  });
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
