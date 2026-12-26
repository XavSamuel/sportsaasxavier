import { z } from "zod";
import {
  etapes, lireIntervalles, resumerIntervalles, type SportIntervalles,
} from "@/domaines/entrainements/intervalles";
import {
  EXERCICE, MAX_EXERCICES, lireProgramme, preparerExercice, resumerSeries, type Exercice, type SeanceMuscu,
} from "@/domaines/entrainements/muscu";
import { minutesSecondes } from "@/lib/formats";
import type { SeancePrevue } from "./prevue";

const secondes = (max: number) => z.number().int().min(0).max(max);

const PROGRAMME = z.discriminatedUnion("genre", [
  z.object({
    genre: z.literal("muscu"),
    reposS: secondes(600),
    exercices: z.array(EXERCICE).min(1).max(MAX_EXERCICES),
  }),
  z.object({
    genre: z.literal("intervalles"),
    reglages: z
      .object({
        echauffementS: secondes(7200),
        fois: z.number().int().min(1).max(40),
        effortS: secondes(7200),
        effortDistance: z.string().trim().max(20),
        recupS: secondes(3600),
        retourS: secondes(7200),
        nomEffort: z.string().trim().min(1).max(30),
      })
      .refine((r) => r.effortS > 0 || r.effortDistance !== ""),
  }),
]);

/** Contenu bâti d'avance, que l'app peut guider le jour venu. */
export type Programme = z.infer<typeof PROGRAMME>;

export const REPOS_DEPART = 90;

/** Relit un programme venu du formulaire ou de la base ; null s'il est illisible. */
export function validerProgramme(brut: unknown): Programme | null {
  const lu = PROGRAMME.safeParse(brut);
  return lu.success ? lu.data : null;
}

export const sportIntervalles = (sport: string): sport is SportIntervalles =>
  ["trail", "course", "velo", "natation"].includes(sport);

/** Un programme de muscu ne va pas sur une course, et l'inverse. */
export const convient = (programme: Programme, sport: string) =>
  programme.genre === "muscu" ? sport === "muscu" : sportIntervalles(sport);

/** Programme d'une séance : celui bâti par Xavier, sinon celui lisible dans le texte du plan. */
export function programmeDe(s: Pick<SeancePrevue, "sport" | "details" | "programme">): Programme | null {
  if (s.programme) return s.programme;
  if (s.sport === "muscu") {
    const exercices = lireProgramme(s.details);
    return exercices.length > 0 ? { genre: "muscu", reposS: REPOS_DEPART, exercices } : null;
  }
  const reglages = sportIntervalles(s.sport) ? lireIntervalles(s.details) : null;
  return reglages ? { genre: "intervalles", reglages } : null;
}

/** « Squat 4 × 6 à 80 kg · Fentes 3 × 10 » ou « 10:00 facile · 6 × 1:00 · récup 1:00 · 5:00 facile ». */
export function resumerProgramme(p: Programme): string {
  if (p.genre === "muscu") return p.exercices.map((e) => `${e.nom} ${resumerSeries(e)}`).join(" · ");
  const { echauffementS, retourS } = p.reglages;
  const facile = (s: number) => (s > 0 ? [`${minutesSecondes(s)} facile`] : []);
  return [...facile(echauffementS), resumerIntervalles(p.reglages), ...facile(retourS)].join(" · ");
}

/** Une série dure environ 45 secondes. */
const SERIE_S = 45;

/** Durée estimée, en secondes. Un effort en distance n'a pas de durée connue : 0. */
export function dureeProgramme(p: Programme): number {
  if (p.genre === "muscu") {
    return p.exercices.reduce((t, e) => t + e.series.length * (SERIE_S + p.reposS), 0);
  }
  const liste = etapes(p.reglages);
  return liste.some((e) => e.dureeS === null) ? 0 : liste.reduce((t, e) => t + e.dureeS!, 0);
}

/** Tout ce qu'il faut au bouton « Partir » : rien à choisir ni à charger ensuite. */
export type SeancePrete = {
  /** Séance du calendrier. */
  prevue: string;
  titre: string;
  programme:
    | { genre: "muscu"; reposS: number; exercices: Exercice[] }
    | { genre: "intervalles"; sport: SportIntervalles; reglages: Extract<Programme, { genre: "intervalles" }>["reglages"] };
};

/** Null si l'app ne peut pas guider la séance (une sortie facile, par exemple). */
export function preparerDepart(s: SeancePrevue, historique: SeanceMuscu[]): SeancePrete | null {
  const base = { prevue: s.id, titre: s.titre };
  const programme = programmeDe(s);
  if (s.sport === "muscu") {
    const { reposS, exercices } =
      programme?.genre === "muscu" ? programme : { reposS: REPOS_DEPART, exercices: [] };
    return {
      ...base,
      programme: { genre: "muscu", reposS, exercices: exercices.map((e) => preparerExercice(e, historique)) },
    };
  }
  return programme?.genre === "intervalles" && sportIntervalles(s.sport)
    ? { ...base, programme: { ...programme, sport: s.sport } }
    : null;
}
