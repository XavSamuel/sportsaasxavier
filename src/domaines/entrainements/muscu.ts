import { z } from "zod";
import { nombre } from "@/lib/formats";

/** On compte des répétitions, ou des secondes (gainage). */
export type Mesure = "reps" | "duree";
export type Charge = { chargeKg: number; quantite: number };
export type ExerciceFait = { nom: string; mesure: Mesure; series: Charge[] };
/** Une séance de muscu notée, avec ses séries. */
export type SeanceMuscu = { id: string; date: string; titre: string; exercices: ExerciceFait[] };

export type Serie = Charge & { faite: boolean };
/** Un exercice à l'écran pendant la saisie. */
export type Exercice = { nom: string; mesure: Mesure; note: string; series: Serie[] };

export const MAX_EXERCICES = 30;
export const MAX_SERIES = 20;
const MAX_CHARGE_KG = 600;
export const MAX_QUANTITE = 3600;

/** « Soulevé de terre » et « souleve  de Terre » sont le même exercice. */
export const cleExercice = (nom: string) =>
  nom.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** Une clé par exercice qui le suit quand un autre s'en va, même si un nom revient deux fois. */
export function clesExercices(noms: string[]): string[] {
  const vus = new Map<string, number>();
  return noms.map((nom) => {
    const n = vus.get(nom) ?? 0;
    vus.set(nom, n + 1);
    return `${nom}-${n}`;
  });
}

const majuscule = (texte: string) => texte.charAt(0).toUpperCase() + texte.slice(1);

/** « Squat 4 × 6 », « gainage 3 x 40 s », « Squat 4 × 6 à 82,5 kg ». */
const LIGNE =
  /^(.*?)[\s:]*\b(\d{1,2})\s*[x×*]\s*(\d{1,4})\b\s*(?:(s|sec|secondes?|min|minutes?)\b)?(?:.*?(\d+(?:[.,]\d+)?)\s*kg\b)?/i;

/** Une virgule suivie d'un chiffre est une décimale : « 82,5 kg ». */
const SEPARATEUR = /[·;\n]|,(?!\d)/;

/** Ce que `lireProgramme` n'a pas pu lire : une consigne, un échauffement. */
export const resteDuProgramme = (details: string) =>
  details
    .split(SEPARATEUR)
    .map((morceau) => morceau.trim())
    .filter((morceau) => morceau && lireProgramme(morceau).length === 0)
    .join(" · ");

/** Lit les exercices écrits dans les détails d'une séance prévue. Le reste est ignoré. */
export function lireProgramme(details: string): ExerciceFait[] {
  return details
    .split(SEPARATEUR)
    .flatMap((morceau): ExerciceFait[] => {
      const m = LIGNE.exec(morceau.trim());
      if (!m) return [];
      const nom = m[1].replace(/^[\s\-–•.]+/, "").trim().slice(0, 80);
      const nombreSeries = Math.min(MAX_SERIES, Number(m[2]));
      const enDuree = m[4] !== undefined;
      const quantite = Number(m[3]) * (enDuree && /^m/i.test(m[4]) ? 60 : 1);
      if (!nom || nombreSeries < 1 || quantite < 1 || quantite > MAX_QUANTITE) return [];
      const chargeKg = Math.min(MAX_CHARGE_KG, Number((m[5] ?? "0").replace(",", ".")));
      return [
        {
          nom: majuscule(nom),
          mesure: enDuree ? "duree" : "reps",
          series: Array.from({ length: nombreSeries }, () => ({ chargeKg, quantite })),
        },
      ];
    })
    .slice(0, MAX_EXERCICES);
}

/** « 4 × 6 à 80 kg », « 6, 6, 5 à 80 kg », « 3 × 40 s ». */
export function resumerSeries({ mesure, series }: Pick<ExerciceFait, "mesure" | "series">): string {
  if (series.length === 0) return "";
  const unite = mesure === "duree" ? " s" : "";
  const [premiere] = series;
  const memeCharge = series.every((s) => s.chargeKg === premiere.chargeKg);
  if (!memeCharge) {
    return `${series.map((s) => `${s.quantite}${unite} × ${nombre(s.chargeKg, 2)}`).join(", ")} kg`;
  }
  const quantites = series.every((s) => s.quantite === premiere.quantite)
    ? `${series.length} × ${premiere.quantite}`
    : series.map((s) => s.quantite).join(", ");
  return `${quantites}${unite}${premiere.chargeKg > 0 ? ` à ${nombre(premiere.chargeKg, 2)} kg` : ""}`;
}

/** Dernière fois qu'un exercice a été fait ; `historique` va du plus récent au plus ancien. */
function derniereFois(nom: string, historique: SeanceMuscu[]): ExerciceFait | null {
  const cle = cleExercice(nom);
  for (const seance of historique) {
    const trouve = seance.exercices.find((e) => cleExercice(e.nom) === cle);
    if (trouve) return trouve;
  }
  return null;
}

/**
 * Exercice prêt à remplir : le nombre de séries et de répétitions vient du
 * programme, la charge de la dernière fois si le programme n'en donne pas.
 */
export function preparerExercice(prevu: ExerciceFait, historique: SeanceMuscu[]): Exercice {
  const avant = derniereFois(prevu.nom, historique);
  return {
    // Garder l'écriture déjà utilisée évite deux noms pour le même exercice.
    nom: avant?.nom ?? prevu.nom,
    mesure: prevu.mesure,
    note: avant ? `Dernière fois : ${resumerSeries(avant)}` : "Première fois",
    series: prevu.series.map((s, i) => ({
      chargeKg: s.chargeKg || (avant?.series[i] ?? avant?.series.at(-1))?.chargeKg || 0,
      quantite: s.quantite,
      faite: false,
    })),
  };
}

/** Exercice ajouté pendant la séance : reprend ses séries de la dernière fois. */
export function nouvelExercice(nom: string, mesure: Mesure, historique: SeanceMuscu[]): Exercice {
  const avant = derniereFois(nom, historique);
  const series =
    avant && avant.mesure === mesure
      ? avant.series
      : Array.from({ length: 3 }, () => ({ chargeKg: 0, quantite: mesure === "duree" ? 30 : 10 }));
  return preparerExercice({ nom, mesure, series }, historique);
}

/** Exercices proposés tant que l'historique est court. */
const COURANTS: [string, Mesure][] = [
  ["Squat", "reps"], ["Soulevé de terre", "reps"], ["Fentes", "reps"], ["Mollets", "reps"],
  ["Tirage", "reps"], ["Développé couché", "reps"], ["Pompes", "reps"], ["Gainage", "duree"],
];

/** Noms à toucher plutôt qu'à écrire : les plus récents d'abord. */
export function suggestions(historique: SeanceMuscu[], dejaLa: string[], max = 8) {
  const vus = new Set(dejaLa.map(cleExercice));
  const connus = historique.flatMap((s) => s.exercices.map((e) => [e.nom, e.mesure] as const));
  return [...connus, ...COURANTS]
    .filter(([nom]) => !vus.has(cleExercice(nom)) && vus.add(cleExercice(nom)))
    .slice(0, max)
    .map(([nom, mesure]) => ({ nom, mesure }));
}

/** Kilos soulevés en tout. Les séries au temps ne comptent pas. */
export const tonnage = (exercices: { mesure: Mesure; series: Charge[] }[]) =>
  exercices
    .filter((e) => e.mesure === "reps")
    .flatMap((e) => e.series)
    .reduce((total, s) => total + s.chargeKg * s.quantite, 0);

export type Progression = {
  nom: string;
  unite: "kg" | "reps" | "s";
  /** Meilleure série de chaque séance, de la plus ancienne à la plus récente. */
  points: { date: string; valeur: number }[];
};

/**
 * Meilleure série par séance : la charge, ou les répétitions (ou secondes) pour
 * un exercice sans charge. Exercices les plus récents d'abord.
 */
export function progressions(historique: SeanceMuscu[], max = 8): Progression[] {
  const parExercice = new Map<string, { date: string; exercice: ExerciceFait }[]>();
  for (const seance of historique) {
    for (const exercice of seance.exercices) {
      const cle = cleExercice(exercice.nom);
      parExercice.set(cle, [...(parExercice.get(cle) ?? []), { date: seance.date, exercice }]);
    }
  }
  return [...parExercice.values()].map((fois) => {
    const [{ exercice: dernier }] = fois;
    const comparables = fois.filter((f) => f.exercice.mesure === dernier.mesure);
    const avecCharge = comparables.some((f) => f.exercice.series.some((s) => s.chargeKg > 0));
    return {
      nom: dernier.nom,
      unite: avecCharge ? "kg" : dernier.mesure === "duree" ? "s" : "reps",
      points: comparables
        .slice(0, max)
        .reverse()
        .map(({ date, exercice }) => ({
          date,
          valeur: Math.max(...exercice.series.map((s) => (avecCharge ? s.chargeKg : s.quantite))),
        })),
    };
  });
}

/** Rassemble les lignes de `series_muscu` par exercice, dans l'ordre. */
export function grouper(
  lignes: { ordre: number; exercice: string; repetitions: number | null; charge_kg: number | null; duree_s: number | null }[],
): ExerciceFait[] {
  const exercices = new Map<string, ExerciceFait>();
  for (const l of [...lignes].sort((a, b) => a.ordre - b.ordre)) {
    const mesure: Mesure = l.duree_s === null ? "reps" : "duree";
    const cle = `${cleExercice(l.exercice)}|${mesure}`;
    const exercice = exercices.get(cle) ?? { nom: l.exercice, mesure, series: [] };
    exercice.series.push({
      chargeKg: Number(l.charge_kg ?? 0),
      quantite: l.duree_s ?? l.repetitions ?? 0,
    });
    exercices.set(cle, exercice);
  }
  return [...exercices.values()];
}

export const EXERCICE = z.object({
  nom: z.string().trim().min(1).max(80),
  mesure: z.enum(["reps", "duree"]),
  series: z
    .array(
      z.object({
        chargeKg: z.number().min(0).max(MAX_CHARGE_KG),
        quantite: z.number().int().min(1).max(MAX_QUANTITE),
      }),
    )
    .min(1)
    .max(MAX_SERIES),
});
/** Séance du calendrier d'où l'on est parti. */
export const ID_PREVUE = z.string().regex(/^\d{1,15}$/).nullish();

/** Ce que l'écran envoie au serveur. Tout est revérifié ici. */
const SAISIE = z.object({
  /** Fabriquée sur l'appareil : envoyer deux fois la même séance n'en crée qu'une. */
  cle: z.uuid(),
  titre: z.string().trim().max(120),
  debut: z.iso.datetime(),
  dureeS: z.number().int().min(0).max(6 * 3600),
  prevue: ID_PREVUE,
  exercices: z.array(EXERCICE).min(1).max(MAX_EXERCICES),
});
export type SaisieMuscu = z.infer<typeof SAISIE>;

export function validerMuscu(brut: unknown, maintenant: Date): SaisieMuscu | null {
  const lu = SAISIE.safeParse(brut);
  if (!lu.success) return null;
  // Cinq minutes d'avance : l'horloge du téléphone n'est pas celle du serveur.
  const debut = Date.parse(lu.data.debut);
  return debut <= maintenant.getTime() + 5 * 60_000 ? lu.data : null;
}

/** Lit une charge ou un nombre tapé ; null si c'est illisible ou trop grand. */
export function lireCharge(texte: string): number | null {
  if (!/^\d{1,3}([.,]\d{1,2})?$/.test(texte.trim())) return null;
  const valeur = Number(texte.trim().replace(",", "."));
  return valeur <= MAX_CHARGE_KG ? valeur : null;
}
export function lireQuantite(texte: string): number | null {
  if (!/^\d{1,4}$/.test(texte.trim())) return null;
  const valeur = Number(texte.trim());
  return valeur >= 1 && valeur <= MAX_QUANTITE ? valeur : null;
}

/** Au-delà, une séance oubliée ouverte s'arrête à sa dernière série. */
const OUBLI_MS = 15 * 60_000;

/** Durée d'une séance notée en direct, en secondes. */
export function dureeSeance(debut: number, derniereSerie: number, maintenant: number): number {
  const fin = maintenant - derniereSerie > OUBLI_MS ? derniereSerie : maintenant;
  return Math.min(6 * 3600, Math.max(0, Math.round((fin - debut) / 1000)));
}
