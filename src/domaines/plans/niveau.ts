import type { Seance } from "@/domaines/entrainements/seance";
import type { CodeSport } from "@/domaines/entrainements/sports";
import { ajouterJours, lundiDe } from "@/lib/dates";

/** Point de départ du plan, mesuré sur les vraies séances. */
export type Niveau = {
  /** Faux sans aucune sortie de course récente : on se fie alors à sa réponse. */
  mesure: boolean;
  /** Lundi de la semaine où la mesure a été prise. */
  lundi: string;
  /** Les 4 dernières semaines complètes, puis celle en cours : course seulement. */
  semaines: { minutes: number; deniveleM: number }[];
  enCours: { minutes: number; deniveleM: number };
  /** Sorties de course des 30 derniers jours. */
  sorties: { date: string; km: number }[];
  /** Secondes par km, 100 m de montée comptés comme 1 km. */
  allureS: number;
  /** Mètres de montée par km. */
  pente: number;
  sport: "trail" | "course";
  natationM: number | null;
  veloMin: number | null;
};

export const JOURS_NIVEAU = 56;
const ALLURE_DEFAUT_S = 420;

export const estCourse = (sport: CodeSport) => sport === "trail" || sport === "course";

type SeanceLue = Pick<Seance, "date" | "sport" | "dureeS" | "distanceM" | "deniveleM">;

const somme = (valeurs: number[]) => valeurs.reduce((t, v) => t + v, 0);
const moyenne = (valeurs: number[]) => (valeurs.length > 0 ? somme(valeurs) / valeurs.length : null);

/** `seances` : au moins les 8 dernières semaines. La randonnée ne compte pas comme course. */
export function mesurerNiveau(seances: SeanceLue[], aujourdhui: string): Niveau {
  const debut = ajouterJours(aujourdhui, -JOURS_NIVEAU);
  const recentes = seances.filter((s) => s.date >= debut && s.date <= aujourdhui);
  const courses = recentes.filter((s) => estCourse(s.sport));
  const lundi = lundiDe(aujourdhui);
  const semaine = (depuis: string) => {
    const siennes = courses.filter((s) => s.date >= depuis && s.date < ajouterJours(depuis, 7));
    return {
      minutes: somme(siennes.map((s) => s.dureeS)) / 60,
      deniveleM: somme(siennes.map((s) => s.deniveleM)),
    };
  };
  const sorties = courses
    .filter((s) => s.date >= ajouterJours(aujourdhui, -30))
    .map((s) => ({ date: s.date, km: s.distanceM / 1000 }));

  // Sans distance (tapis, montre sans signal), l'allure ne voudrait rien dire.
  const avecDistance = courses.filter((s) => s.distanceM >= 1000 && s.dureeS > 0);
  const kmEffort = somme(avecDistance.map((s) => s.distanceM / 1000 + s.deniveleM / 100));
  const km = somme(avecDistance.map((s) => s.distanceM / 1000));
  const allureS = kmEffort > 0 ? somme(avecDistance.map((s) => s.dureeS)) / kmEffort : ALLURE_DEFAUT_S;
  const trails = courses.filter((s) => s.sport === "trail").length;
  const de = (sport: CodeSport) => recentes.filter((s) => s.sport === sport);

  return {
    mesure: sorties.some((s) => s.km >= 1),
    lundi,
    semaines: [4, 3, 2, 1].map((n) => semaine(ajouterJours(lundi, -7 * n))),
    enCours: semaine(lundi),
    sorties,
    allureS: Math.min(720, Math.max(210, allureS)),
    pente: km > 0 ? somme(avecDistance.map((s) => s.deniveleM)) / km : 0,
    sport: courses.length > 0 && trails < courses.length / 2 ? "course" : "trail",
    natationM: moyenne(de("natation").map((s) => s.distanceM).filter((m) => m > 0)),
    veloMin: moyenne(de("velo").map((s) => s.dureeS / 60).filter((m) => m > 0)),
  };
}

/** Chiffres montrés à l'écran : moyenne par semaine et plus longue sortie. */
export function resumerNiveau(n: Niveau) {
  return {
    minutesParSemaine: somme(n.semaines.map((s) => s.minutes)) / Math.max(1, n.semaines.length),
    deniveleParSemaine: somme(n.semaines.map((s) => s.deniveleM)) / Math.max(1, n.semaines.length),
    longueKm: Math.max(0, ...n.sorties.map((s) => s.km)),
  };
}
