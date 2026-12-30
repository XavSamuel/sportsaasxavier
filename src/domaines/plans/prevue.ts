import { NOMS_SPORT, type CodeSport } from "@/domaines/entrainements/sports";
import { dateValide } from "@/lib/dates";
import { heuresMinutes, mesures, nombre } from "@/lib/formats";
import { lireNombre } from "./objectif";
import { convient, dureeProgramme, type Programme } from "./programme";

/** Séance planifiée, à la main ou par un plan. 0 = non précisé. */
export type SeancePrevue = {
  id: string;
  date: string;
  sport: CodeSport;
  titre: string;
  dureeS: number;
  distanceM: number;
  deniveleM: number;
  details: string;
  /** Exercices ou intervalles bâtis d'avance. */
  programme?: Programme | null;
  /** Cochée à la main (la montre, elle, est lue dans les séances faites). */
  faite: boolean;
  /** Vient d'un plan et n'a pas été modifiée à la main. */
  duPlan?: boolean;
};

export type ContenuPrevue = Omit<SeancePrevue, "id" | "faite" | "duPlan">;

export type SaisiePrevue = {
  sport: string;
  titre: string;
  date: string;
  heures: string;
  minutes: string;
  /** En mètres pour la natation, en km sinon. */
  distance: string;
  denivele: string;
  details: string;
  programme?: Programme | null;
};

export type ErreursPrevue = Partial<
  Record<"sport" | "date" | "duree" | "distance" | "denivele" | "programme", string>
>;

const estSport = (code: string): code is CodeSport =>
  code !== "repos" && Object.hasOwn(NOMS_SPORT, code);

export const avecDistance = (sport: string) => sport !== "muscu";
export const avecDenivele = (sport: string) =>
  ["trail", "course", "randonnee", "velo"].includes(sport);

/** Champ facultatif : 0 s'il est vide, null s'il est illisible ou trop grand. */
function lireFacultatif(texte: string, max: number): number | null {
  if (!texte.trim()) return 0;
  const valeur = lireNombre(texte);
  return valeur !== null && valeur <= max ? valeur : null;
}

export function validerPrevue(
  saisie: SaisiePrevue,
): { contenu: ContenuPrevue } | { erreurs: ErreursPrevue } {
  const erreurs: ErreursPrevue = {};
  const { sport } = saisie;
  if (!estSport(sport)) return { erreurs: { sport: "Choisis un sport." } };
  if (!dateValide(saisie.date)) erreurs.date = "Choisis une date.";

  const heures = lireFacultatif(saisie.heures, 48);
  const minutes = lireFacultatif(saisie.minutes, 600);
  if (heures === null || minutes === null) {
    erreurs.duree = "Écris la durée en chiffres, par exemple 1 h 30.";
  }

  const enMetres = sport === "natation";
  const distance = avecDistance(sport)
    ? lireFacultatif(saisie.distance, enMetres ? 50_000 : 1000)
    : 0;
  if (distance === null) {
    erreurs.distance = enMetres
      ? "Écris la distance en mètres, par exemple 1500."
      : "Écris la distance en km, par exemple 12,5.";
  }

  const denivele = avecDenivele(sport) ? lireFacultatif(saisie.denivele, 30_000) : 0;
  if (denivele === null) erreurs.denivele = "Écris le dénivelé en mètres, par exemple 650.";

  if (
    heures === null || minutes === null || distance === null || denivele === null ||
    Object.keys(erreurs).length > 0
  ) {
    return { erreurs };
  }
  const programme = saisie.programme && convient(saisie.programme, sport) ? saisie.programme : null;
  const estimee = programme ? dureeProgramme(programme) : 0;
  const ecrite = Math.round((heures * 60 + minutes) * 60);
  return {
    contenu: {
      date: saisie.date,
      sport,
      titre: saisie.titre.trim().slice(0, 120) || NOMS_SPORT[sport],
      // Les intervalles donnent leur durée exacte ; la muscu, une estimation si rien n'est écrit.
      dureeS: programme?.genre === "intervalles" ? estimee || ecrite : ecrite || estimee,
      distanceM: Math.round(enMetres ? distance : distance * 1000),
      deniveleM: Math.round(denivele),
      details: saisie.details.trim().slice(0, 2000),
      ...(programme ? { programme } : {}),
    },
  };
}

const texte = (valeur: number) => (valeur > 0 ? String(valeur).replace(".", ",") : "");

/** Remet une séance dans les champs du formulaire. */
export function versSaisie(p: ContenuPrevue): SaisiePrevue {
  const minutes = Math.round(p.dureeS / 60);
  return {
    sport: p.sport,
    titre: p.titre === NOMS_SPORT[p.sport] ? "" : p.titre,
    date: p.date,
    heures: texte(Math.floor(minutes / 60)),
    minutes: texte(minutes % 60),
    distance: texte(p.sport === "natation" ? p.distanceM : p.distanceM / 1000),
    denivele: texte(p.deniveleM),
    details: p.details,
    ...(p.programme ? { programme: p.programme } : {}),
  };
}

/** Adresse du formulaire d'ajout, déjà rempli. Rien n'est enregistré avant la validation. */
export function lienNouvelle(
  p: Pick<ContenuPrevue, "date" | "sport" | "titre" | "details"> & { minutes: number },
): string {
  const { minutes, ...reste } = p;
  return `/plan/seance/nouvelle?${new URLSearchParams({ ...reste, minutes: String(minutes) })}`;
}

/** Lit l'adresse ci-dessus ; null si elle ne propose pas de séance. */
export function lireProposition(
  parametres: Record<string, string | string[] | undefined>,
  date: string,
): SaisiePrevue | null {
  const lire = (nom: string) => {
    const valeur = parametres[nom];
    return typeof valeur === "string" ? valeur : "";
  };
  const sport = lire("sport");
  if (!estSport(sport)) return null;
  const minutes = lireFacultatif(lire("minutes"), 600) ?? 0;
  return versSaisie({
    date,
    sport,
    titre: lire("titre").slice(0, 120),
    dureeS: Math.round(minutes) * 60,
    distanceM: 0,
    deniveleM: 0,
    details: lire("details").slice(0, 2000),
  });
}

/** « 18 km · 2:15 · 650 m D+ » ; vide si rien n'est précisé. */
export function resumer(
  s: Pick<SeancePrevue, "sport" | "dureeS" | "distanceM" | "deniveleM">,
): string {
  const { distance, unite } = mesures(s.sport, s.dureeS, s.distanceM);
  return [
    s.distanceM > 0 ? `${distance} ${unite}` : null,
    s.dureeS > 0 ? heuresMinutes(s.dureeS) : null,
    s.deniveleM > 0 ? `${nombre(s.deniveleM)} m D+` : null,
  ]
    .filter(Boolean)
    .join(" · ");
}
