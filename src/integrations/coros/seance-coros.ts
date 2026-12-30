/**
 * Traduit une séance prévue dans le format de `createScheduledWorkout` (MCP COROS).
 * Codes relevés dans le schéma du MCP : voir docs/decisions/0014-envoi-montre.md.
 */
import { createHash } from "node:crypto";
import type { CodeSport } from "@/domaines/entrainements/sports";
import { resumer, type SeancePrevue } from "@/domaines/plans/prevue";
import { programmeDe, resumerProgramme } from "@/domaines/plans/programme";
import { ajouterJours } from "@/lib/dates";

/** Seuls sports que COROS laisse créer. */
const SPORTS: Partial<Record<CodeSport, number>> = { course: 1, velo: 2, trail: 5 };
const ETAPE = { echauffement: 1, effort: 2, recup: 3, retour: 4 } as const;
const CIBLE = { distance: 1, temps: 2, libre: 4 } as const;
/** COROS répète un bloc 20 fois au plus. */
const REPETITIONS_MAX = 20;
/** COROS accepte d'aujourd'hui à dans 90 jours. */
const JOURS_MAX = 90;

type Etape = { sectionType: number; targetType: number; targetValue?: number };
type Bloc = { intervalGroup: true; repeats: number; sets: Etape[] };
export type SeanceCoros = {
  courseName: string;
  courseDescription: string;
  sportType: number;
  sections: (Etape | Bloc)[];
};

type Decrite = Omit<SeancePrevue, "id" | "date" | "faite">;

function etape(sport: CodeSport, type: keyof typeof ETAPE, but: { s?: number; m?: number }): Etape {
  if (but.m) return { sectionType: ETAPE[type], targetType: CIBLE.distance, targetValue: Math.round(but.m) };
  // En trail, COROS refuse une durée, et n'accepte qu'une distance à l'échauffement
  // et au retour au calme : l'étape devient libre, la durée est dans la description.
  if (sport === "trail" || !but.s) {
    const neutre = sport === "trail" && type !== "recup" ? "effort" : type;
    return { sectionType: ETAPE[neutre], targetType: CIBLE.libre };
  }
  return { sectionType: ETAPE[type], targetType: CIBLE.temps, targetValue: Math.round(but.s) };
}

/** « 400 m » ou « 1,5 km » en mètres ; 0 si c'est illisible. */
function enMetres(texte: string): number {
  const lu = /^(\d+(?:[.,]\d+)?)\s*(km|m)$/i.exec(texte.trim());
  return lu ? Number(lu[1].replace(",", ".")) * (lu[2].toLowerCase() === "km" ? 1000 : 1) : 0;
}

function sections(p: Decrite): SeanceCoros["sections"] {
  const programme = programmeDe(p);
  if (programme?.genre !== "intervalles") {
    return [etape(p.sport, "effort", p.distanceM > 0 ? { m: p.distanceM } : { s: p.dureeS })];
  }
  const r = programme.reglages;
  const sets = [etape(p.sport, "effort", r.effortS > 0 ? { s: r.effortS } : { m: enMetres(r.effortDistance) })];
  if (r.recupS > 0) sets.push(etape(p.sport, "recup", { s: r.recupS }));
  const blocs: Bloc[] = [];
  for (let reste = r.fois; reste > 0; reste -= REPETITIONS_MAX) {
    blocs.push({ intervalGroup: true, repeats: Math.min(REPETITIONS_MAX, reste), sets });
  }
  return [
    ...(r.echauffementS > 0 ? [etape(p.sport, "echauffement", { s: r.echauffementS })] : []),
    ...blocs,
    ...(r.retourS > 0 ? [etape(p.sport, "retour", { s: r.retourS })] : []),
  ];
}

/** Null si COROS ne sait pas créer ce sport (natation, muscu…). */
export function versCoros(p: Decrite): SeanceCoros | null {
  const sportType = SPORTS[p.sport];
  if (!sportType) return null;
  const programme = programmeDe(p);
  const description = [
    resumer(p),
    programme ? resumerProgramme(programme) : "",
    // Le texte d'où vient le programme le répète déjà.
    programme && !p.programme ? "" : p.details,
  ].filter(Boolean);
  return {
    courseName: p.titre,
    courseDescription: description.join("\n") || p.titre,
    sportType,
    sections: sections(p),
  };
}

/** Vrai si une étape se termine à la main, avec le bouton de la montre. */
export const aEtapeLibre = (seance: SeanceCoros) =>
  seance.sections
    .flatMap((s) => ("sets" in s ? s.sets : [s]))
    .some((e) => e.targetType === CIBLE.libre);

/** Change dès que la séance n'est plus celle que la montre a reçue. */
export const empreinte = (seance: SeanceCoros) =>
  createHash("sha256").update(JSON.stringify(seance)).digest("hex").slice(0, 12);

/** Ce que COROS a reçu, gardé dans `seances_prevues.coros_id`. */
export type Envoi = {
  date: string;
  /** Numéro de la séance ce jour-là chez COROS ; vide s'il n'a pas été donné. */
  numero: string;
  empreinte: string;
  /** Faux : COROS n'a pas confirmé, la séance est peut-être déjà sur la montre. */
  confirme: boolean;
};

export const ecrireEnvoi = (e: Envoi) =>
  [e.date, e.numero, e.empreinte, e.confirme ? "oui" : "non"].join("|");

export function lireEnvoi(texte: string | null): Envoi | null {
  const lu = /^(\d{4}-\d{2}-\d{2})\|(\d*)\|([0-9a-f]{12})\|(oui|non)$/.exec(texte ?? "");
  return lu ? { date: lu[1], numero: lu[2], empreinte: lu[3], confirme: lu[4] === "oui" } : null;
}

export type EtatEnvoi =
  | "impossible" // sport que COROS ne prend pas, ou date trop loin
  | "a_envoyer"
  | "envoyee"
  | "changee" // modifiée ici depuis l'envoi : la montre peut être mise à jour
  | "deplacee" // autre jour : COROS ne déplace pas, il faut une copie
  | "a_corriger" // modifiée, mais COROS n'a pas donné de quoi la retrouver
  | "a_verifier"; // COROS n'a pas confirmé

export function etatEnvoi(
  p: Decrite & { date: string },
  envoi: Envoi | null,
  aujourdhui: string,
): EtatEnvoi {
  const seance = versCoros(p);
  if (!seance || p.date < aujourdhui || p.date > ajouterJours(aujourdhui, JOURS_MAX)) return "impossible";
  if (!envoi) return "a_envoyer";
  if (!envoi.confirme) return "a_verifier";
  if (envoi.date !== p.date) return "deplacee";
  if (envoi.empreinte === empreinte(seance)) return "envoyee";
  return envoi.numero ? "changee" : "a_corriger";
}

/** Envoyées d'un seul toucher. Les autres demandent une vérification chez COROS. */
export const aEnvoyer = (etat: EtatEnvoi) => ["a_envoyer", "changee", "deplacee"].includes(etat);
