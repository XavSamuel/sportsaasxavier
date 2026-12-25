import { z } from "zod";
import { ajouterJours, dateValide } from "@/lib/dates";
import type { Objectif } from "./objectif";

/**
 * Ce que Xavier choisit pour son plan, par les boutons ou par une phrase que
 * l'IA traduit. Le schéma ne fixe que la forme : les bornes sont appliquées par
 * `normaliser`, pour toutes les sources. Rang d'un jour : 0 = lundi, 6 = dimanche.
 */
export const SchemaReglages = z.object({
  joursParSemaine: z.number().describe("Séances par semaine, tous sports, de 2 à 6"),
  joursExclus: z.array(z.number()).describe("Jours impossibles : 0 = lundi … 6 = dimanche"),
  jourLongue: z.number().describe("Jour de la sortie longue : 0 = lundi … 6 = dimanche"),
  joursFixes: z
    .array(z.object({ sport: z.enum(["natation", "muscu", "velo"]), rang: z.number() }))
    .describe("Sports à placer un jour précis : 0 = lundi … 6 = dimanche"),
  natation: z.number().describe("Séances de natation par semaine, de 0 à 3"),
  muscu: z.number().describe("Séances de musculation par semaine, de 0 à 3"),
  velo: z.number().describe("Séances de vélo par semaine, de 0 à 3"),
  dureesMax: z
    .array(z.object({ rang: z.number(), minutes: z.number() }))
    .describe("Temps maximal disponible certains jours, en minutes"),
  pauses: z
    .array(
      z.object({
        debut: z.string().describe("AAAA-MM-JJ"),
        fin: z.string().describe("AAAA-MM-JJ, jour compris"),
        type: z
          .enum(["arret", "sans_course"])
          .describe("arret = aucun entraînement ; sans_course = pas de course à pied, le reste continue"),
        motif: z.string().describe("Deux ou trois mots, par exemple Vacances"),
      }),
    )
    .describe("Périodes sans entraînement ou sans course"),
  semaineAllegee: z.boolean().describe("Une semaine plus légère toutes les 4 semaines"),
  sansIntensite: z.boolean().describe("Vrai pour ne garder que des sorties faciles, sans côtes ni vitesse"),
  intensite: z.number().describe("Vitesse de progression : 0 = prudent, 50 = normal, 100 = ambitieux"),
  volume: z.number().describe("Volume de départ : 0 = plus bas, 50 = normal, 100 = plus haut"),
  picLongueKm: z.number().nullable().describe("Plus longue sortie visée en km ; null = calcul automatique"),
  plusLongueKm: z.number().nullable().describe("Plus longue sortie récente déclarée, en km ; null si inconnue"),
});

export type Reglages = z.infer<typeof SchemaReglages>;
export type Pause = Reglages["pauses"][number];
export type SportCroise = Reglages["joursFixes"][number]["sport"];

export const REGLAGES_DEPART: Reglages = {
  joursParSemaine: 5,
  joursExclus: [],
  jourLongue: 5,
  joursFixes: [],
  natation: 1,
  muscu: 1,
  velo: 0,
  dureesMax: [],
  pauses: [],
  semaineAllegee: true,
  sansIntensite: false,
  intensite: 50,
  volume: 50,
  picLongueKm: null,
  plusLongueKm: null,
};

export const NOMS_PAUSE: Record<Pause["type"], string> = {
  arret: "Sans entraînement",
  sans_course: "Sans course",
};

const borner = (v: number, min: number, max: number) =>
  Math.min(max, Math.max(min, Number.isFinite(v) ? v : min));
const entier = (v: number, min: number, max: number) => Math.round(borner(v, min, max));
const jourValide = (r: number) => Number.isInteger(r) && r >= 0 && r <= 6;

/** Ramène des réglages, d'où qu'ils viennent, à des valeurs que le plan accepte. */
export function normaliser(r: Reglages, objectif: Objectif): Reglages {
  // Il faut au moins deux jours pour s'entraîner : au-delà, l'exclusion est ignorée.
  const joursExclus = [...new Set(r.joursExclus.filter(jourValide))].sort().slice(0, 5);
  const libre = (rang: number) => jourValide(rang) && !joursExclus.includes(rang);
  const jourLongue = libre(r.jourLongue)
    ? r.jourLongue
    : [5, 6, 0, 1, 2, 3, 4].find((j) => !joursExclus.includes(j))!;

  const pris = new Set<number>();
  const joursFixes = r.joursFixes.filter(({ rang }) => {
    if (!libre(rang) || pris.has(rang)) return false;
    pris.add(rang);
    return true;
  });
  // Un sport placé un jour précis compte au moins une séance.
  const nombre = (sport: SportCroise) =>
    entier(Math.max(r[sport], joursFixes.filter((f) => f.sport === sport).length), 0, 3);

  const durees = new Map(
    r.dureesMax
      .filter((d) => jourValide(d.rang))
      .map((d) => [d.rang, entier(d.minutes, 20, 600)] as const),
  );
  const pauses = r.pauses
    .filter((p) => dateValide(p.debut) && dateValide(p.fin) && p.debut <= p.fin)
    .filter((p) => p.fin <= ajouterJours(p.debut, 366))
    .sort((a, b) => a.debut.localeCompare(b.debut))
    .slice(0, 20)
    .map((p) => ({ ...p, motif: p.motif.trim().slice(0, 40) }));
  const picMax = Math.min(50, objectif.distanceKm ?? 30);

  return {
    joursParSemaine: entier(r.joursParSemaine, 2, 6),
    joursExclus,
    jourLongue,
    joursFixes,
    natation: nombre("natation"),
    muscu: nombre("muscu"),
    velo: nombre("velo"),
    dureesMax: [...durees].map(([rang, minutes]) => ({ rang, minutes })),
    pauses,
    semaineAllegee: r.semaineAllegee,
    sansIntensite: r.sansIntensite,
    intensite: entier(r.intensite, 0, 100),
    volume: entier(r.volume, 0, 100),
    picLongueKm: r.picLongueKm === null ? null : borner(r.picLongueKm, Math.min(5, picMax), picMax),
    plusLongueKm: r.plusLongueKm === null ? null : borner(r.plusLongueKm, 0, 60),
  };
}
