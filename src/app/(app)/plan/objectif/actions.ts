"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { z } from "zod";
import { preparerDemande } from "@/domaines/plans/demande";
import { genererPlan } from "@/domaines/plans/generer";
import { resumerNiveau } from "@/domaines/plans/niveau";
import { SchemaObjectif } from "@/domaines/plans/objectif";
import { enleverPlans, enregistrerPlan, lireContexte, lirePlanActif } from "@/domaines/plans/plans";
import { SchemaReglages, normaliser } from "@/domaines/plans/reglages";
import { verifierPlan } from "@/domaines/plans/verifier";
import { ErreurIA, comprendre, iaBranchee, type Comprise } from "@/integrations/claude/comprendre";
import { NOM_COOKIE_SESSION, sessionValide } from "@/lib/acces/session";
import { dateDuJour, lundiDe } from "@/lib/dates";
import { donneesChangees } from "@/lib/donnees";

const SESSION_FINIE = "Ta session est finie. Reconnecte-toi.";

async function connecte() {
  return sessionValide((await cookies()).get(NOM_COOKIE_SESSION)?.value);
}

const Base = z.object({ objectif: SchemaObjectif, reglages: SchemaReglages });
const Acceptation = Base.extend({ ajuste: z.boolean() });
const Phrase = Base.extend({
  texte: z.string().trim().min(1).max(500),
  echanges: z.array(z.object({ de: z.enum(["xavier", "app"]), texte: z.string().max(500) })).max(8),
});

/** Refait le plan sur le serveur, avec les données du moment, puis remplit le calendrier. */
export async function accepterPlan(entree: z.infer<typeof Acceptation>): Promise<{ erreur: string }> {
  if (!(await connecte())) return { erreur: SESSION_FINIE };
  const lu = Acceptation.safeParse(entree);
  if (!lu.success) return { erreur: "Ce plan n’est pas complet. Recommence depuis l’objectif." };
  const { objectif, reglages, ajuste } = lu.data;
  const aujourdhui = dateDuJour(new Date());
  if (objectif.date !== null && objectif.date <= aujourdhui) {
    return { erreur: "La date de la course est passée. Change ton objectif." };
  }
  let debut: string;
  try {
    const [contexte, actif] = await Promise.all([
      lireContexte(aujourdhui),
      ajuste ? lirePlanActif() : null,
    ]);
    const demande = preparerDemande(contexte, objectif, reglages, actif?.origine ?? null);
    const plan = genererPlan(demande);
    const problemes = verifierPlan(plan, demande);
    if (problemes.length > 0) {
      console.error("Plan refusé par les garde-fous :", problemes);
      return { erreur: "Ce plan monte trop vite. Baisse un réglage et réessaie." };
    }
    if (plan.semaines.every((s) => s.seances.length === 0)) {
      return { erreur: "Il ne reste aucun jour libre pour une séance." };
    }
    await enregistrerPlan(plan, demande);
    debut = lundiDe(plan.debut);
  } catch (e) {
    console.error("Plan :", e);
    return { erreur: "Le plan n’a pas pu être enregistré. Réessaie." };
  }
  donneesChangees();
  redirect(`/plan?semaine=${debut}`);
}

export async function retirerPlan(): Promise<{ erreur?: string }> {
  if (!(await connecte())) return { erreur: SESSION_FINIE };
  try {
    await enleverPlans(dateDuJour(new Date()));
  } catch (e) {
    console.error("Plan :", e);
    return { erreur: "Le plan n’a pas pu être retiré. Réessaie." };
  }
  donneesChangees();
  return {};
}

/** Traduit sa phrase en réglages. Rien n'est enregistré : il voit le plan changer d'abord. */
export async function dire(entree: z.infer<typeof Phrase>): Promise<Comprise | { erreur: string }> {
  if (!(await connecte())) return { erreur: SESSION_FINIE };
  if (!iaBranchee()) return { erreur: "L’IA n’est pas encore branchée." };
  const lu = Phrase.safeParse(entree);
  if (!lu.success) return { erreur: "Écris une phrase de 500 caractères au plus." };
  const aujourdhui = dateDuJour(new Date());
  try {
    const { niveau } = await lireContexte(aujourdhui);
    return await comprendre({
      ...lu.data,
      reglages: normaliser(lu.data.reglages, lu.data.objectif),
      aujourdhui,
      niveau: resumerNiveau(niveau),
    });
  } catch (e) {
    if (e instanceof ErreurIA) return { erreur: e.message };
    console.error("Plan :", e);
    return { erreur: "La base de données ne répond pas. Réessaie." };
  }
}
