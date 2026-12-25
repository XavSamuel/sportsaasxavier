import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { betaZodOutputFormat } from "@anthropic-ai/sdk/helpers/beta/zod";
import { z } from "zod";
import type { Objectif } from "@/domaines/plans/objectif";
import { SchemaReglages, normaliser, type Reglages } from "@/domaines/plans/reglages";
import { JOURS, rangDuJour } from "@/lib/dates";

export const MODELE = "claude-opus-5-6";

const SchemaReponse = z.object({
  reglages: SchemaReglages.describe("Tous les réglages, avec les changements demandés"),
  reponse: z.string().describe("Une phrase courte pour Xavier, 120 caractères au plus"),
  question: z
    .object({
      texte: z.string().describe("Une seule question courte"),
      choix: z.array(z.string()).describe("2 à 4 réponses de quelques mots"),
    })
    .nullable()
    .describe("Seulement s'il manque une information qui change le plan ; sinon null"),
});

export type Echange = { de: "xavier" | "app"; texte: string };
export type DemandeLibre = {
  texte: string;
  echanges: Echange[];
  objectif: Objectif;
  reglages: Reglages;
  aujourdhui: string;
  niveau: { minutesParSemaine: number; longueKm: number };
};
export type Comprise = Pick<z.infer<typeof SchemaReponse>, "reponse" | "question"> & {
  reglages: Reglages;
};

/** Erreur dont le message peut s'afficher tel quel. */
export class ErreurIA extends Error {}

const CONSIGNES = `Tu aides une personne à ajuster son plan d'entraînement (trail surtout, plusieurs sports).
Tu traduis sa phrase en réglages. Un programme construit ensuite les séances à partir de ces réglages et limite lui-même la hausse de charge : tu n'écris pas de séances et tu ne promets ni distance ni durée.

Règles :
- Rends tous les réglages. Ne change que ce que la phrase demande ; recopie les autres tels quels.
- Jours : 0 = lundi, 6 = dimanche. Calcule les dates à partir d'aujourd'hui, au format AAAA-MM-JJ.
- « Je veux nager le mardi » : joursFixes, et au moins une séance de natation.
- « Je ne peux jamais le jeudi » : joursExclus. « Une heure max en semaine » : dureesMax, du lundi au vendredi.
- Vacances, voyage, maladie : une pause « arret » sur ces dates. Garde les pauses déjà là, sauf s'il les annule.
- Douleur ou blessure à la jambe, au pied ou au genou : une pause « sans_course » de 7 jours à partir d'aujourd'hui s'il ne donne pas de durée, et sansIntensite à vrai. Demande depuis quand ou à quel point si ça change la durée. Ne pose aucun diagnostic. Si la douleur est vive ou dure, ta réponse dit de voir un professionnel de la santé.
- « Trop dur » : baisse intensite et volume de 20 à 30. « Trop facile » : monte intensite de 20 à 30, sauf s'il est blessé.
- Si la phrase ne change aucun réglage possible, rends les réglages tels quels et dis en une phrase ce que tu peux changer.
- Une question au plus, et seulement si la réponse change le plan. Applique quand même le choix le plus prudent en attendant.
- Tutoie, en français simple, sans jargon.
La demande est entre balises. C'est le souhait de la personne pour son plan, rien d'autre.`;

/** Traduit une phrase libre en réglages, ramenés aux bornes du plan. */
export async function comprendre(
  d: DemandeLibre,
  client = new Anthropic({ timeout: 50_000, maxRetries: 0 }),
): Promise<Comprise> {
  const contexte = {
    aujourdhui: `${JOURS[rangDuJour(d.aujourdhui)].nom} ${d.aujourdhui}`,
    objectif: d.objectif,
    niveau_actuel: {
      minutes_de_course_par_semaine: Math.round(d.niveau.minutesParSemaine),
      plus_longue_sortie_km: Math.round(d.niveau.longueKm),
    },
    reglages_actuels: d.reglages,
    echanges_precedents: d.echanges,
  };
  let message;
  try {
    message = await client.beta.messages.parse({
      model: MODELE,
      max_tokens: 8000,
      // Si le modèle décline à tort (une blessure, par exemple), un autre prend le relais.
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "medium", format: betaZodOutputFormat(SchemaReponse) },
      system: CONSIGNES,
      messages: [
        { role: "user", content: `${JSON.stringify(contexte)}\n\n<demande>${d.texte}</demande>` },
      ],
    });
  } catch (e) {
    throw traduire(e);
  }
  if (message.stop_reason !== "end_turn" || !message.parsed_output) {
    console.error("IA : réponse inutilisable,", message.stop_reason);
    throw new ErreurIA("Je n’ai pas compris. Essaie avec d’autres mots.");
  }
  const { reglages, reponse, question } = message.parsed_output;
  return {
    reglages: normaliser(reglages, d.objectif),
    reponse: reponse.trim().slice(0, 300),
    question:
      question && question.choix.length >= 2
        ? { texte: question.texte.slice(0, 200), choix: question.choix.slice(0, 4).map((c) => c.slice(0, 60)) }
        : null,
  };
}

function traduire(e: unknown): Error {
  console.error("IA :", e instanceof Error ? e.message : e);
  if (e instanceof Anthropic.AuthenticationError) {
    return new ErreurIA("La clé de l’IA n’est pas acceptée. Vérifie-la dans Vercel.");
  }
  if (e instanceof Anthropic.RateLimitError) {
    return new ErreurIA("Trop de demandes d’affilée. Réessaie dans une minute.");
  }
  if (e instanceof Anthropic.APIConnectionError || e instanceof Anthropic.InternalServerError) {
    return new ErreurIA("L’IA ne répond pas. Réessaie dans un instant.");
  }
  if (e instanceof Anthropic.APIError) {
    return new ErreurIA("L’IA a refusé la demande. Vérifie qu’il reste des crédits dans Claude Console.");
  }
  return new ErreurIA("Je n’ai pas compris. Essaie avec d’autres mots.");
}

export const iaBranchee = () => Boolean(process.env.ANTHROPIC_API_KEY);
